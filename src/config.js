require('dotenv').config();

module.exports = {
  port: parseInt(process.env.PORT || '3000', 10),
  appUrl: process.env.APP_URL || 'http://localhost:3000',
  dbPath: process.env.DB_PATH || './data/putni-alarm.db',

  infobip: {
    apiKey: process.env.INFOBIP_API_KEY || '',
    viberApiKey: process.env.INFOBIP_VIBER_API_KEY || process.env.INFOBIP_API_KEY || '',
    baseUrl: process.env.INFOBIP_BASE_URL || '',
    smsSender: process.env.INFOBIP_SMS_SENDER || 'PutniAlarm',
    viberSender: process.env.INFOBIP_VIBER_SENDER || 'IBSelfServe',
  },

  smtp: {
    host: process.env.SMTP_HOST || 'smtp.gmail.com',
    port: parseInt(process.env.SMTP_PORT || '587', 10),
    secure: process.env.SMTP_SECURE === 'true',
    user: process.env.SMTP_USER || '',
    pass: process.env.SMTP_PASS || '',
    from: process.env.EMAIL_FROM || 'PutniAlarm <noreply@putni-alarm.rs>',
  },

  checkCron: process.env.CHECK_CRON || '0 8 * * *',
  jwtSecret: process.env.JWT_SECRET || 'putni-alarm-dev-secret-change-in-production',
};