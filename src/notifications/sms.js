const axios = require('axios');
const config = require('../config');

async function sendSms(to, text) {
  const { apiKey, baseUrl, smsSender } = config.infobip;
  if (!apiKey || !baseUrl) throw new Error('Infobip SMS nije konfigurisan (.env)');

  // Normalize phone: strip leading + for Infobip SMS API
  const phone = to.replace(/^\+/, '');

  const { data } = await axios.post(
    `https://${baseUrl}/sms/3/messages`,
    {
      messages: [
        {
          sender: smsSender,
          destinations: [{ to: phone }],
          content: { text },
        },
      ],
    },
    {
      headers: {
        Authorization: `App ${apiKey}`,
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      timeout: 15000,
    }
  );
  return data;
}

module.exports = { sendSms };