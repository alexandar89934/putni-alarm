const axios = require('axios');
const cheerio = require('cheerio');
const https = require('https');

const BASE_URL = 'https://www.parking-servis.co.rs';
// Sajt ima nepotpun SSL lanac sertifikata — bypass je neophodan
const httpsAgent = new https.Agent({ rejectUnauthorized: false });

const HEADERS = {
  'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
  'Accept': 'application/json, text/html, */*',
};

module.exports = {
  id: 'bg-parking',
  name: 'JKP Parking servis Beograd (eDPK)',
  officialUrl: `${BASE_URL}/edpk`,
  enabled: true,

  async check(plate) {
    // Korak 1: GET stranicu da dobijemo session cookie i Laravel CSRF token
    const getRes = await axios.get(`${BASE_URL}/edpk`, {
      timeout: 15000,
      httpsAgent,
      headers: HEADERS,
    });

    const cookies = (getRes.headers['set-cookie'] || [])
      .map((c) => c.split(';')[0])
      .join('; ');

    const $ = cheerio.load(getRes.data);
    const hidden = {};
    $('input[type=hidden]').each((_, el) => {
      hidden[$(el).attr('name')] = $(el).attr('value') || '';
    });

    // Korak 2: POST — Cloudflare Turnstile se ne validira server-side
    const { data } = await axios.post(
      `${BASE_URL}/edpk`,
      new URLSearchParams({
        ...hidden,
        plate,
        'cf-turnstile-response': '',
      }).toString(),
      {
        timeout: 15000,
        httpsAgent,
        headers: {
          ...HEADERS,
          'Content-Type': 'application/x-www-form-urlencoded',
          'Cookie': cookies,
          'Referer': `${BASE_URL}/edpk`,
          'Origin': BASE_URL,
        },
      }
    );

    if (!data || !Array.isArray(data.fines) || data.fines.length === 0) return [];

    return data.fines.map((fine) => {
      const id = fine.id ?? fine.ticketId ?? fine.Id ?? fine.number ?? JSON.stringify(fine);
      const date = fine.date ?? fine.dateTime ?? fine.issuedAt ?? fine.datum ?? '';
      const amount = fine.amount ?? fine.iznos ?? fine.totalAmount ?? null;
      const location = fine.location ?? fine.lokacija ?? fine.address ?? '';

      const key = String(id).slice(0, 128);
      const descText = [location, date, amount ? `${amount} RSD` : '']
        .filter(Boolean)
        .join(' | ') || JSON.stringify(fine);

      return {
        key,
        description: descText,
        date: String(date).split('T')[0] || new Date().toISOString().split('T')[0],
        amount: amount ? parseFloat(amount) : null,
      };
    });
  },
};