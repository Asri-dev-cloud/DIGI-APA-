import nodemailer from 'nodemailer';

/**
 * Create a Nodemailer transporter using configured SMTP credentials,
 * or fall back to an Ethereal test account / JSON stream transport if unconfigured.
 */
async function createTransporter() {
  const { SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS } = process.env;

  if (SMTP_HOST && SMTP_USER && SMTP_PASS) {
    return {
      transporter: nodemailer.createTransport({
        host: SMTP_HOST,
        port: Number(SMTP_PORT) || 587,
        secure: Number(SMTP_PORT) === 465,
        auth: {
          user: SMTP_USER,
          pass: SMTP_PASS,
        },
      }),
      isTestMode: false,
    };
  }

  // Fallback for local development without requiring external SMTP credentials
  try {
    const testAccount = await nodemailer.createTestAccount();
    return {
      transporter: nodemailer.createTransport({
        host: 'smtp.ethereal.email',
        port: 587,
        secure: false,
        auth: {
          user: testAccount.user,
          pass: testAccount.pass,
        },
      }),
      isTestMode: true,
    };
  } catch {
    // Offline fallback (no network access in sandboxed environments)
    return {
      transporter: nodemailer.createTransport({ jsonTransport: true }),
      isTestMode: true,
      isOffline: true,
    };
  }
}

export async function sendPasswordRecoveryEmail({ to, resetToken, resetCode }) {
  const { transporter, isTestMode, isOffline } = await createTransporter();
  const clientUrl = process.env.CLIENT_URL || 'http://localhost:5173';
  const resetLink = `${clientUrl}/forgot-password?token=${encodeURIComponent(resetToken)}`;

  const info = await transporter.sendMail({
    from: process.env.SMTP_FROM || '"Digi Karya" <noreply@digikarya.id>',
    to,
    subject: 'Reset Password Akun Digi Karya Anda',
    text: `Halo Kreator Digi Karya,\n\nKami menerima permintaan pemulihan password untuk akun Anda.\nKode Verifikasi: ${resetCode}\nTautan Reset: ${resetLink}\n\nTautan berlaku selama 15 menit. Abaikan email ini jika Anda tidak meminta reset password.`,
    html: `
      <div style="font-family: 'Plus Jakarta Sans', Arial, sans-serif; background:#FDFBF7; padding:24px; color:#1A1A1A;">
        <div style="max-width:460px; margin:0 auto; background:#FFFFFF; border:2px solid #1A1A1A; border-radius:24px; overflow:hidden;">
          <div style="background:#FF6B00; padding:24px; text-align:center; color:#FFFFFF;">
            <h1 style="margin:0; font-size:28px;">Digi Karya</h1>
            <p style="margin:6px 0 0; font-size:14px; opacity:0.95;">Pemulihan Password Akun</p>
          </div>
          <div style="padding:24px;">
            <p style="margin-top:0;">Halo Kreator,</p>
            <p>Gunakan kode verifikasi berikut atau klik tombol di bawah untuk memulihkan password Anda:</p>
            <div style="background:#FDFBF7; border:1.5px dashed #1A1A1A; border-radius:12px; padding:14px; text-align:center; font-size:24px; font-weight:700; letter-spacing:4px; margin:18px 0;">
              ${resetCode}
            </div>
            <p style="text-align:center; margin:20px 0;">
              <a href="${resetLink}" style="display:inline-block; background:#FF6B00; color:#FFFFFF; text-decoration:none; font-weight:700; padding:12px 24px; border-radius:12px;">Reset Password</a>
            </p>
            <p style="font-size:12px; color:#666666; margin-bottom:0;">Kode ini berlaku selama 15 menit.</p>
          </div>
        </div>
      </div>
    `,
  });

  const previewUrl = isTestMode && !isOffline ? nodemailer.getTestMessageUrl(info) : null;
  return {
    messageId: info.messageId,
    previewUrl,
    isOffline: Boolean(isOffline),
  };
}
