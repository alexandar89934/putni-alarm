const { sendSms } = require('./sms');
const { sendViber } = require('./viber');
const { sendEmail } = require('./email');
const config = require('../config');

function buildMessage(plate, checkerName, officialUrl, unsubscribeUrl) {
  return (
    `PutniAlarm: Za vozilo ${plate} evidentirano je novo zaduženje.\n` +
    `Izvor: ${checkerName}\n` +
    `Za detalje i plaćanje posetite: ${officialUrl}\n` +
    `Za odjavu: ${unsubscribeUrl}`
  );
}

function buildEmailHtml(plate, checkerName, officialUrl, unsubscribeUrl) {
  return `
    <p><strong>PutniAlarm</strong>: Za vozilo <strong>${plate}</strong> evidentirano je novo zaduženje.</p>
    <p><strong>Izvor:</strong> ${checkerName}</p>
    <p>
      <a href="${officialUrl}" style="
        display:inline-block;padding:10px 20px;background:#1a56db;color:#fff;
        text-decoration:none;border-radius:6px;font-family:sans-serif;
      ">Pogledajte detalje i platite na zvaničnom portalu</a>
    </p>
    <hr/>
    <p style="font-size:12px;color:#666;">
      Plaćanje se vrši isključivo na zvaničnom portalu. PutniAlarm ne prima uplate.<br/>
      <a href="${unsubscribeUrl}">Odjava od obaveštenja</a>
    </p>
  `;
}

async function notify(user, plate, checker) {
  const unsubscribeUrl = `${config.appUrl}/odjava/${user.unsubscribe_token}`;
  const msg = buildMessage(plate, checker.name, checker.officialUrl, unsubscribeUrl);
  const errors = [];

  if (user.notify_sms && user.phone) {
    try {
      await sendSms(user.phone, msg);
    } catch (err) {
      errors.push(`SMS: ${err.message}`);
    }
  }

  if (user.notify_viber && user.phone) {
    try {
      await sendViber(user.phone, msg);
    } catch (err) {
      errors.push(`Viber: ${err.message}`);
    }
  }

  if (user.notify_email && user.email) {
    try {
      const html = buildEmailHtml(plate, checker.name, checker.officialUrl, unsubscribeUrl);
      await sendEmail(
        user.email,
        `PutniAlarm: Novo zaduženje za vozilo ${plate}`,
        msg,
        html
      );
    } catch (err) {
      errors.push(`Email: ${err.message}`);
    }
  }

  return errors;
}

module.exports = { notify };