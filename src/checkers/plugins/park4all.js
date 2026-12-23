const axios = require('axios');
const https = require('https');

const BASE_URL = 'https://portal.park4all.rs';
// SSL lanac nije potpun na ovom serveru
const httpsAgent = new https.Agent({ rejectUnauthorized: false });

// Tenanti se ucitavaju jednom i kesuiraju
let tenantsCache = null;

async function getTenants() {
  if (tenantsCache) return tenantsCache;
  const { data } = await axios.get(`${BASE_URL}/api/v1/publicApi/tenant/all`, {
    timeout: 10000, httpsAgent,
    headers: { 'User-Agent': 'Mozilla/5.0', Accept: 'application/json' },
  });
  tenantsCache = Array.isArray(data) ? data.map((t) => t.name) : [];
  return tenantsCache;
}

module.exports = {
  id: 'park4all',
  name: 'Parking — Park4all (Subotica, Smederevo, Lebane, Zrenjanin, Požarevac)',
  officialUrl: BASE_URL,
  enabled: true,

  async check(plate) {
    const tenants = await getTenants();
    const debts = [];

    for (const tenant of tenants) {
      try {
        const { data } = await axios.post(
          `${BASE_URL}/api/v1/publicApi/parking/parkingByPlate`,
          { plateNumber: plate, tenantName: tenant },
          {
            timeout: 12000, httpsAgent,
            headers: {
              'User-Agent': 'Mozilla/5.0',
              Accept: 'application/json',
              'Content-Type': 'application/json',
            },
          }
        );

        const items = data?.content;
        if (!Array.isArray(items) || items.length === 0) continue;

        for (const item of items) {
          const id = item.id ?? item.ticketId ?? item.number ?? JSON.stringify(item);
          const date = item.date ?? item.startTime ?? item.createdAt ?? '';
          const amount = item.amount ?? item.price ?? item.totalAmount ?? null;
          const location = item.location ?? item.spotName ?? item.zone ?? '';

          debts.push({
            key: `${tenant}-${String(id).slice(0, 64)}`,
            description: [`${tenant} (park4all)`, location, date ? String(date).split('T')[0] : '']
              .filter(Boolean).join(' | '),
            date: String(date).split('T')[0] || new Date().toISOString().split('T')[0],
            amount: amount ? parseFloat(amount) : null,
          });
        }
      } catch (_) {
        // Jedan tenant koji ne odgovori ne prekida ostale
      }
    }

    return debts;
  },
};