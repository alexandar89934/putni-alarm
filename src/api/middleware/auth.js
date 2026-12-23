const jwt = require('jsonwebtoken');
const config = require('../../config');

function requireAuth(req, res, next) {
  const token = req.cookies?.token;
  if (!token) return res.status(401).json({ error: 'Niste prijavljeni.' });

  try {
    req.user = jwt.verify(token, config.jwtSecret);
    next();
  } catch {
    res.clearCookie('token');
    res.status(401).json({ error: 'Sesija je istekla. Prijavite se ponovo.' });
  }
}

module.exports = { requireAuth };