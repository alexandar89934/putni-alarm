require('./src/config');
const cron = require('node-cron');
const { startServer } = require('./src/api');
const { runChecks } = require('./src/scheduler');
const config = require('./src/config');

startServer();

cron.schedule(config.checkCron, () => {
  runChecks().catch((err) => console.error('Greska u scheduleru:', err));
});

console.log(`Dnevna provera zakazana: ${config.checkCron}`);
