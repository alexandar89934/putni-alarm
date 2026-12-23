const axios = require('axios');
const cheerio = require('cheerio');

const BASE_URL = 'https://www.nisparking.rs';
const NO_DEBT_MARKER = 'не постоји дуговање';

module.exports = {
  id: 'nis-parking',
  name: 'JKP Parking servis Niš (dnevne karte)',
  officialUrl: `${BASE_URL}/sr/паркирање/остало/провери-дневне-карте`,
  enabled: true,

  async check(plate) {
    const { data: json } = await axios.post(
      `${BASE_URL}/index.php?option=com_ajax&ignoreMessages&module=checkmydk&method=findDK&format=json&reg=${encodeURIComponent(plate)}`,
      null,
      {
        timeout: 15000,
        responseType: 'arraybuffer',
        headers: {
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
          'Referer': BASE_URL,
        },
      }
    );

    // Response has UTF-8 BOM
    const text = Buffer.from(json).toString('utf-8').replace(/^﻿/, '');
    const parsed = JSON.parse(text);

    if (!parsed.success || !parsed.data) return [];

    const html = parsed.data;
    if (html.toLowerCase().includes(NO_DEBT_MARKER.toLowerCase())) return [];

    const $ = cheerio.load(html);
    const debts = [];

    $('tr, .row, [class*="dug"], [class*="debt"], [class*="card"]').each((_, el) => {
      const text = $(el).text().trim().replace(/\s+/g, ' ');
      if (text.length < 5) return;
      debts.push({
        key: Buffer.from(plate + text).toString('base64').slice(0, 64),
        description: text,
        date: new Date().toISOString().split('T')[0],
        amount: null,
      });
    });

    if (debts.length === 0) {
      debts.push({
        key: `nis-${plate}-${new Date().toISOString().split('T')[0]}`,
        description: 'Evidentirano potencijalno zaduženje. Proverite na zvaničnom portalu.',
        date: new Date().toISOString().split('T')[0],
        amount: null,
      });
    }

    return debts;
  },
};