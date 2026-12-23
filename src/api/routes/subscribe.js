const express = require('express');
const crypto = require('crypto');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { getDb } = require('../../db');
const config = require('../../config');
const { checkAndSave } = require('../../checkers/checkAndSave');

const router = express.Router();

const COOKIE_OPTS = {
  httpOnly: true,
  sameSite: 'strict',
  maxAge: 30 * 24 * 60 * 60 * 1000,
  secure: process.env.NODE_ENV === 'production',
};

function normalizePlate(plate) {
  return plate.toUpperCase().replace(/\s+/g, '').replace(/-/g, '');
}

function validatePlate(plate) {
  return /^[A-ZŠĐČĆŽ0-9]{3,10}$/.test(normalizePlate(plate));
}

function validatePhone(phone) {
  return /^\+?[0-9]{8,15}$/.test(phone.replace(/\s/g, ''));
}

function validateEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

// POST /api/subscribe
router.post('/', (req, res) => {
  const { plates, phone, email, password, notifySms, notifyViber, notifyEmail, consent } = req.body;

  if (!consent) return res.status(400).json({ error: 'Saglasnost za obradu podataka je obavezna.' });

  if (!email || !validateEmail(email)) {
    return res.status(400).json({ error: 'Email adresa je obavezna za kreiranje naloga.' });
  }

  if (!password || password.length < 8) {
    return res.status(400).json({ error: 'Lozinka mora imati najmanje 8 karaktera.' });
  }

  if (!Array.isArray(plates) || plates.length === 0) {
    return res.status(400).json({ error: 'Unesite bar jednu registarsku tablicu.' });
  }

  if (plates.length > 10) return res.status(400).json({ error: 'Maksimalno 10 tablica po nalogu.' });

  const normalizedPlates = plates.map(normalizePlate);
  for (const plate of normalizedPlates) {
    if (!validatePlate(plate)) return res.status(400).json({ error: `Nevažeća registarska tablica: ${plate}` });
  }

  const wantsSms = Boolean(notifySms);
  const wantsViber = Boolean(notifyViber);
  const wantsEmail = Boolean(notifyEmail);

  if (!wantsSms && !wantsViber && !wantsEmail) {
    return res.status(400).json({ error: 'Izaberite bar jedan način obaveštavanja.' });
  }

  if ((wantsSms || wantsViber) && (!phone || !validatePhone(phone))) {
    return res.status(400).json({ error: 'Unesite ispravan broj telefona za SMS/Viber.' });
  }

  const db = getDb();

  const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(email.toLowerCase().trim());
  if (existing) return res.status(400).json({ error: 'Nalog sa ovim emailom već postoji. Prijavite se.' });

  const passwordHash = bcrypt.hashSync(password, 10);
  const token = crypto.randomBytes(32).toString('hex');

  const doInsert = db.transaction(() => {
    const { lastInsertRowid: userId } = db.prepare(`
      INSERT INTO users (email, password_hash, phone, notify_sms, notify_viber, notify_email, unsubscribe_token)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `).run(email.toLowerCase().trim(), passwordHash, phone || null, wantsSms ? 1 : 0, wantsViber ? 1 : 0, wantsEmail ? 1 : 0, token);

    for (const plate of normalizedPlates) {
      db.prepare('INSERT INTO vehicles (user_id, plate) VALUES (?, ?)').run(userId, plate);
    }
    return userId;
  });

  try {
    const userId = doInsert();
    const jwtToken = jwt.sign({ userId, email: email.toLowerCase().trim() }, config.jwtSecret, { expiresIn: '30d' });
    res.cookie('token', jwtToken, COOKIE_OPTS);
    res.json({ success: true });

    // Inicijalna provera u pozadini — ne blokira odgovor
    const db2 = getDb();
    const vehicles = db2.prepare('SELECT * FROM vehicles WHERE user_id = ?').all(userId);
    const userRow = { email: email.toLowerCase().trim(), phone: phone || null, notify_sms: wantsSms ? 1 : 0, notify_viber: wantsViber ? 1 : 0, notify_email: wantsEmail ? 1 : 0, unsubscribe_token: token };
    for (const v of vehicles) {
      checkAndSave(v, userRow, { sendNotifications: true }).catch((e) => console.error('[ERR] Inicijalna provera:', e.message));
    }
    return;
  } catch (err) {
    console.error('Greska pri registraciji:', err.message);
    return res.status(500).json({ error: 'Greška na serveru. Pokušajte ponovo.' });
  }
});

// GET /api/subscribe/unsubscribe/:token
router.get('/unsubscribe/:token', (req, res) => {
  const db = getDb();
  const user = db.prepare('SELECT id FROM users WHERE unsubscribe_token = ?').get(req.params.token);
  if (!user) return res.status(404).json({ error: 'Nevažeći token za odjavu.' });
  db.prepare('DELETE FROM users WHERE id = ?').run(user.id);
  res.redirect('/?odjava=ok');
});

module.exports = router;