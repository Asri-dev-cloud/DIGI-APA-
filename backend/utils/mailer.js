import nodemailer from 'nodemailer';

async function createTransporter() {
  const { SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS } = process.env;

  if (SMTP_HOST && SMTP_USER && SMTP_PASS) {
    return {
      transporter: nodemailer.createTransport({
        host: SMTP_HOST,
        port: Number(SMTP_PORT) || 587,
        secure: Number(SMTP_PORT) === 465,
        auth: { user: SMTP_USER, pass: SMTP_PASS },
      }),
      isTestMode: false,
    };
  }

  try {
    const testAccount = await nodemailer.createTestAccount();
    return {
      transporter: nodemailer.createTransport({
        host: 'smtp.ethereal.email',
        port: 587,
        secure: false,
        auth: { user: testAccount.user, pass: testAccount.pass },
      }),
      isTestMode: true,
    };
  } catch {
    return {
      transporter: nodemailer.createTransport({ jsonTransport: true }),
      isTestMode: true,
      isOffline: true,
    };
  }
}

export async function sendPasswordRecoveryEmail({ to, resetCode }) {
  const { transporter, isTestMode, isOffline } = await createTransporter();
  const info = await transporter.sendMail({
    from: process.env.SMTP_FROM || '"Digi Karya" <noreply@digikarya.id>',
    to,
    subject: 'Kode Pemulihan Password Digi Karya',
    text: `Kode verifikasi pemulihan password Anda: ${resetCode} (berlaku 15 menit).`,
    html: `<p>Kode verifikasi pemulihan password Anda: <strong>${resetCode}</strong> (berlaku 15 menit).</p>`,
  });

  const previewUrl = isTestMode && !isOffline ? nodemailer.getTestMessageUrl(info) : null;
  return { messageId: info.messageId, previewUrl };
}
