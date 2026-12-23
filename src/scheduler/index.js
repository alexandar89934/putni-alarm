const { getDb } = require('../db');
const { checkAndSave } = require('../checkers/checkAndSave');

async function runChecks() {
  const db = getDb();
  console.log(`[${new Date().toISOString()}] Pokrecanje dnevne provere...`);

  const vehicles = db.prepare(`
    SELECT v.id, v.plate, v.user_id,
           u.email, u.phone,
           u.notify_sms, u.notify_viber, u.notify_email,
           u.unsubscribe_token
    FROM vehicles v
    JOIN users u ON u.id = v.user_id
    WHERE v.active = 1
  `).all();

  console.log(`Pronasao ${vehicles.length} aktivnih vozila.`);

  for (const vehicle of vehicles) {
    const user = {
      email: vehicle.email, phone: vehicle.phone,
      notify_sms: vehicle.notify_sms, notify_viber: vehicle.notify_viber,
      notify_email: vehicle.notify_email, unsubscribe_token: vehicle.unsubscribe_token,
    };
    await checkAndSave(vehicle, user, { sendNotifications: true });
  }

  console.log(`[${new Date().toISOString()}] Provera zavrsena.`);
}

module.exports = { runChecks };