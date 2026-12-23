// Pokretanje rucne provere: npm run check
require('../config');
const { runChecks } = require('./index');

runChecks().catch((err) => {
  console.error('Greska pri proveri:', err);
  process.exit(1);
});