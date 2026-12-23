const { getDb } = require('../db');
const { checkPlate } = require('./index');
const { notify } = require('../notifications');

/**
 * Proverava tablicu, upisuje nove dugove u DB i šalje notifikacije.
 * Vraća { newDebts, totalDebts } za datu tablicu.
 */
async function checkAndSave(vehicle, user, { sendNotifications = true } = {}) {
  const db = getDb();
  const results = await checkPlate(vehicle.plate);

  let newDebts = 0;
  let totalDebts = 0;

  for (const { checker, debts } of results) {
    totalDebts += debts.length;

    for (const debt of debts) {
      try {
        db.prepare(
          `INSERT INTO known_debts (vehicle_id, source_id, debt_key, description)
           VALUES (?, ?, ?, ?)`
        ).run(vehicle.id, checker.id, debt.key, debt.description);

        newDebts++;

        if (sendNotifications) {
          const notifyErrors = await notify(user, vehicle.plate, checker);
          db.prepare(
            `UPDATE known_debts SET notified = 1
             WHERE vehicle_id = ? AND source_id = ? AND debt_key = ?`
          ).run(vehicle.id, checker.id, debt.key);
          if (notifyErrors.length === 0) {
            console.log(`[OK] Obavestenje poslato: ${vehicle.plate} | ${checker.name}`);
          } else {
            console.log(`[PARCIJALNO] ${vehicle.plate} | ${checker.name} | ${notifyErrors.join('; ')}`);
          }
        }
      } catch (dbErr) {
        if (!dbErr.message.includes('UNIQUE')) {
          console.error(`[ERR] DB greska: ${dbErr.message}`);
        }
        // UNIQUE = dug vec poznat, ne povecavamo newDebts
      }
    }
  }

  return { newDebts, totalDebts };
}

module.exports = { checkAndSave };