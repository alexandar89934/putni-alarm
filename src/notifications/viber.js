const axios = require('axios');
const config = require('../config');

async function sendViber(to, text) {
  const { viberApiKey, baseUrl, viberSender } = config.infobip;
  if (!viberApiKey || !baseUrl) throw new Error('Infobip Viber nije konfigurisan (.env)');

  // Normalize phone: strip leading + for Infobip Viber API
  const phone = to.replace(/^\+/, '');

  const { data } = await axios.post(
    `https://${baseUrl}/viber/2/messages`,
    {
      messages: [
        {
          sender: viberSender,
          destinations: [{ to: phone }],
          content: { text, type: 'TEXT' },
        },
      ],
    },
    {
      headers: {
        Authorization: `App ${viberApiKey}`,
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      timeout: 15000,
    }
  );
  return data;
}

module.exports = { sendViber };