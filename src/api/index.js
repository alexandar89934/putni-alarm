const express = require('express');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const cookieParser = require('cookie-parser');
const path = require('path');
const config = require('../config');

const subscribeRouter = require('./routes/subscribe');
const checkRouter = require('./routes/check');
const authRouter = require('./routes/auth');
const dashboardRouter = require('./routes/dashboard');

function createApp() {
  const app = express();

  app.use(helmet({ contentSecurityPolicy: false }));
  app.use(express.json());
  app.use(cookieParser());
  app.use(express.static(path.join(__dirname, '../../public')));

  const subscribeLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 10,
    message: { error: 'Previše pokušaja. Sačekajte 15 minuta.' },
  });

  const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 20,
    message: { error: 'Previše pokušaja prijavljivanja. Sačekajte 15 minuta.' },
  });

  app.use('/api/subscribe', subscribeLimiter, subscribeRouter);
  app.use('/api/check', checkRouter);
  app.use('/api/auth', authLimiter, authRouter);
  app.use('/api/dashboard', dashboardRouter);

  // Odjava preko linka iz obaveštenja
  app.get('/odjava/:token', (req, res) => {
    res.redirect(`/api/subscribe/unsubscribe/${req.params.token}`);
  });

  // SPA fallback
  app.get('*', (_req, res) => {
    res.sendFile(path.join(__dirname, '../../public/index.html'));
  });

  return app;
}

function startServer() {
  const app = createApp();
  app.listen(config.port, () => {
    console.log(`PutniAlarm server pokrenut na http://localhost:${config.port}`);
  });
  return app;
}

module.exports = { createApp, startServer };