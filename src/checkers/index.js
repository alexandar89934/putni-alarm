const fs = require('fs');
const path = require('path');

const pluginsDir = path.join(__dirname, 'plugins');

function loadCheckers() {
  return fs
    .readdirSync(pluginsDir)
    .filter((f) => f.endsWith('.js'))
    .map((f) => require(path.join(pluginsDir, f)))
    .filter((c) => c.enabled);
}

// Vraca niz { checker, debts } za datu tablicu.
// Greske pojedinih checkera se loguju ali ne zaustavljaju ostale.
async function checkPlate(plate) {
  const checkers = loadCheckers();
  const results = [];

  for (const checker of checkers) {
    try {
      const debts = await checker.check(plate);
      results.push({ checker, debts });
    } catch (err) {
      console.error(`[${checker.id}] Greska pri proveri tablice ${plate}:`, err.message);
      results.push({ checker, debts: [], error: err.message });
    }
  }

  return results;
}

module.exports = { loadCheckers, checkPlate };