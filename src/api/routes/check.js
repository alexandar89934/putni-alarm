const express = require('express');
const { checkPlate } = require('../../checkers');

const router = express.Router();

// GET /api/check/:plate — rucna provera (za testiranje/debug)
// U produkciji zastititi lozinkom ili ukloniti
router.get('/:plate', async (req, res) => {
  const plate = req.params.plate.toUpperCase().replace(/\s+/g, '');
  try {
    const results = await checkPlate(plate);
    const summary = results.map(({ checker, debts, error }) => ({
      source: checker.name,
      officialUrl: checker.officialUrl,
      enabled: checker.enabled,
      debtsFound: debts.length,
      debts,
      error: error || null,
    }));
    res.json({ plate, results: summary });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;