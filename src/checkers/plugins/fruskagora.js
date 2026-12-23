const axios = require('axios');
const cheerio = require('cheerio');

const NO_DEBT_MARKER = 'nema putovanja za naplatu';
const BASE_URL = 'https://enaplatafruskagora.co.rs';

module.exports = {
  id: 'fruskagora',
  name: 'NP Fruška Gora',
  officialUrl: BASE_URL,
  enabled: true,

  async check(plate) {
    const url = `${BASE_URL}/Ticket/FindTickets?plateNumber=${encodeURIComponent(plate)}`;
    const { data: html } = await axios.get(url, {
      timeout: 15000,
      headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36' },
    });

    if (html.toLowerCase().includes(NO_DEBT_MARKER)) return [];

    const $ = cheerio.load(html);
    const debts = [];

    // Pokusaj da izvuces detalje tiketa iz tabele ili liste
    $('table tbody tr, .ticket-item, .journey-item, [class*="ticket"], [class*="journey"]').each((_, el) => {
      const text = $(el).text().trim().replace(/\s+/g, ' ');
      if (text.length < 5) return;
      debts.push({
        key: Buffer.from(text).toString('base64').slice(0, 64),
        description: text,
        date: new Date().toISOString().split('T')[0],
        amount: null,
      });
    });

    // Ako parser nije nasao nista konkretno, ali nema "nema dugovanja" poruke,
    // vrati genericki dug da korisnik moze da proveri sam
    if (debts.length === 0) {
      debts.push({
        key: `generic-${plate}-${new Date().toISOString().split('T')[0]}`,
        description: 'Evidentirano potencijalno zaduženje. Proverite na zvaničnom portalu.',
        date: new Date().toISOString().split('T')[0],
        amount: null,
      });
    }

    return debts;
  },
};