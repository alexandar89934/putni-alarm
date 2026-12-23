const axios = require('axios');

const BASE_URL = 'https://portal.parkingns.rs';

module.exports = {
  id: 'ns-parking',
  name: 'JKP Parking servis Novi Sad (ePPK)',
  officialUrl: BASE_URL,
  enabled: true,

  async check(plate) {
    const url = `${BASE_URL}/portal/auth/checkPPK?platePr=${encodeURIComponent(plate)}`;
    const { data } = await axios.get(url, {
      timeout: 15000,
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
        'Accept': 'application/json, text/plain, */*',
        'Referer': BASE_URL,
      },
    });

    if (!Array.isArray(data) || data.length === 0) return [];

    return data.map((item) => {
      // Pokusaj da pronadjemo ID, datum i iznos iz bilo kog formata
      const id = item.id ?? item.ticketId ?? item.Id ?? item.ticketNumber ?? JSON.stringify(item);
      const date = item.date ?? item.dateTime ?? item.issuedAt ?? item.datum ?? '';
      const amount = item.amount ?? item.iznos ?? item.totalAmount ?? null;
      const description = item.description ?? item.napomena ?? item.location ?? item.lokacija ?? '';

      const key = String(id).slice(0, 128);
      const descText = [description, date, amount ? `${amount} RSD` : '']
        .filter(Boolean)
        .join(' | ') || JSON.stringify(item);

      return {
        key,
        description: descText,
        date: String(date).split('T')[0] || new Date().toISOString().split('T')[0],
        amount: amount ? parseFloat(amount) : null,
      };
    });
  },
};