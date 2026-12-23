const express = require('express');
const { getDb } = require('../../db');
const { requireAuth } = require('../middleware/auth');
const { checkAndSave } = require('../../checkers/checkAndSave');
const { loadCheckers } = require('../../checkers');

const router = express.Router();

// GET /api/dashboard — tablice + poslednji status po tablici
router.get('/', requireAuth, (req, res) => {
  const db = getDb();

  const vehicles = db.prepare(`
    SELECT v.id, v.plate, v.active, v.created_at,
           COUNT(kd.id) as total_debts,
           MAX(kd.date_found) as last_debt_found
    FROM vehicles v
    LEFT JOIN known_debts kd ON kd.vehicle_id = v.id
    WHERE v.user_id = ?
    GROUP BY v.id
    ORDER BY v.created_at DESC
  `).all(req.user.userId);

  res.json({ vehicles });
});

// GET /api/dashboard/vehicles/:id/debts — istorija dugova za jednu tablicu
router.get('/vehicles/:id/debts', requireAuth, (req, res) => {
  const db = getDb();

  const vehicle = db.prepare('SELECT * FROM vehicles WHERE id = ? AND user_id = ?').get(req.params.id, req.user.userId);
  if (!vehicle) return res.status(404).json({ error: 'Tablica nije pronađena.' });

  const debts = db.prepare(`
    SELECT source_id, debt_key, description, date_found, notified
    FROM known_debts
    WHERE vehicle_id = ?
    ORDER BY date_found DESC
  `).all(vehicle.id);

  // Dodaj ime i URL checkera uz svaki dug
  const checkerMap = Object.fromEntries(loadCheckers().map((c) => [c.id, { name: c.name, officialUrl: c.officialUrl }]));
  const enriched = debts.map((d) => ({
    ...d,
    source_name: checkerMap[d.source_id]?.name || d.source_id,
    source_url: checkerMap[d.source_id]?.officialUrl || null,
  }));

  res.json({ vehicle, debts: enriched });
});

// POST /api/dashboard/vehicles — dodaj novu tablicu postojećem nalogu
router.post('/vehicles', requireAuth, (req, res) => {
  const db = getDb();
  const plate = (req.body.plate || '').toUpperCase().replace(/\s+|-/g, '');

  if (!/^[A-ZŠĐČĆŽ0-9]{3,10}$/.test(plate)) {
    return res.status(400).json({ error: 'Nevažeća registarska tablica.' });
  }

  const existing = db.prepare('SELECT id FROM vehicles WHERE user_id = ? AND plate = ?').get(req.user.userId, plate);
  if (existing) return res.status(400).json({ error: 'Ova tablica je već dodana na vaš nalog.' });

  const count = db.prepare('SELECT COUNT(*) as cnt FROM vehicles WHERE user_id = ?').get(req.user.userId);
  if (count.cnt >= 10) return res.status(400).json({ error: 'Maksimalno 10 tablica po nalogu.' });

  const { lastInsertRowid } = db.prepare('INSERT INTO vehicles (user_id, plate) VALUES (?, ?)').run(req.user.userId, plate);
  res.json({ success: true, vehicleId: lastInsertRowid });
});

// DELETE /api/dashboard/vehicles/:id — briše tablicu sa naloga
router.delete('/vehicles/:id', requireAuth, (req, res) => {
  const db = getDb();
  const vehicle = db.prepare('SELECT * FROM vehicles WHERE id = ? AND user_id = ?').get(req.params.id, req.user.userId);
  if (!vehicle) return res.status(404).json({ error: 'Tablica nije pronađena.' });

  db.prepare('DELETE FROM vehicles WHERE id = ?').run(vehicle.id);
  res.json({ success: true });
});

function getUser(db, userId) {
  return db.prepare('SELECT email, phone, notify_sms, notify_viber, notify_email, unsubscribe_token FROM users WHERE id = ?').get(userId);
}

// POST /api/dashboard/vehicles/:id/check — provera jedne tablice
router.post('/vehicles/:id/check', requireAuth, async (req, res) => {
  const db = getDb();
  const vehicle = db.prepare('SELECT * FROM vehicles WHERE id = ? AND user_id = ?').get(req.params.id, req.user.userId);
  if (!vehicle) return res.status(404).json({ error: 'Tablica nije pronađena.' });

  const user = getUser(db, req.user.userId);
  const result = await checkAndSave(vehicle, user, { sendNotifications: true });
  res.json({ success: true, ...result });
});

// POST /api/dashboard/check-all — provera svih tablica korisnika
router.post('/check-all', requireAuth, async (req, res) => {
  const db = getDb();
  const vehicles = db.prepare('SELECT * FROM vehicles WHERE user_id = ? AND active = 1').all(req.user.userId);
  const user = getUser(db, req.user.userId);

  let totalNew = 0;
  for (const vehicle of vehicles) {
    const { newDebts } = await checkAndSave(vehicle, user, { sendNotifications: true });
    totalNew += newDebts;
  }

  res.json({ success: true, newDebts: totalNew, vehiclesChecked: vehicles.length });
});

module.exports = router;