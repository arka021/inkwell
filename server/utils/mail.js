const nodemailer = require('nodemailer');

let transport;

async function sendPasswordReset(to, link) {
  if (!process.env.SMTP_HOST) {
    // Reset links are secret, so only print them when running on your own computer
    if (/^http:\/\/localhost/.test(process.env.CLIENT_URL || '')) console.log(`Password reset link: ${link}`);
    else console.error('Password reset email not sent: SMTP_HOST is not set');
    return;
  }
  const port = Number(process.env.SMTP_PORT) || 587;
  transport ??= nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port,
    secure: port === 465,
    auth: process.env.SMTP_USER ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS } : undefined,
  });
  await transport.sendMail({
    from: process.env.MAIL_FROM || process.env.SMTP_USER,
    to,
    subject: 'Reset your Inkwell password',
    text: `Open this link to choose a new password. It works once, for 1 hour:\n\n${link}\n\nIf you did not ask for this, ignore this email.`,
  });
}

module.exports = { sendPasswordReset };
