const nodemailer = require('nodemailer');
const config = require('../config');

let transporter;

function getTransporter() {
  if (!transporter) {
    transporter = nodemailer.createTransport({
      host: config.smtp.host,
      port: config.smtp.port,
      secure: config.smtp.secure,
      auth: {
        user: config.smtp.user,
        pass: config.smtp.pass,
      },
    });
  }
  return transporter;
}

async function sendEmail(to, subject, text, html) {
  if (!config.smtp.user || !config.smtp.pass) {
    throw new Error('Email (SMTP) nije konfigurisan (.env)');
  }
  await getTransporter().sendMail({
    from: config.smtp.from,
    to,
    subject,
    text,
    html,
  });
}

module.exports = { sendEmail };