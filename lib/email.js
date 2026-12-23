import nodemailer from 'nodemailer';

/**
 * Creates nodemailer transport using environment variables if available.
 */
function getTransporter() {
  const host = process.env.SMTP_HOST || process.env.EMAIL_SERVER_HOST || 'smtp.gmail.com';
  const port = parseInt(process.env.SMTP_PORT || process.env.EMAIL_SERVER_PORT || '587', 10);
  const user = process.env.SMTP_USER || process.env.EMAIL_USER;
  const pass = process.env.SMTP_PASS || process.env.EMAIL_PASS || process.env.EMAIL_PASSWORD;
  const secure = process.env.SMTP_SECURE === 'true' || port === 465;

  if (user && pass) {
    return nodemailer.createTransport({
      host,
      port,
      secure,
      auth: { user, pass },
    });
  }

  return null;
}

/**
 * Sends a password reset email to the admin.
 * If SMTP credentials are not configured, it logs the reset link to the console for testing.
 */
export async function sendPasswordResetEmail({ to, resetUrl, adminName = 'Admin' }) {
  const from = process.env.EMAIL_FROM || '"Globon Business Solutions" <noreply@globon.in>';
  const transporter = getTransporter();

  const htmlContent = `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <title>Reset Your Globon Admin Password</title>
      <style>
        body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; background-color: #f8fafc; margin: 0; padding: 0; }
        .wrapper { width: 100%; max-width: 580px; margin: 30px auto; background: #ffffff; border-radius: 12px; border: 1px solid #e2e8f0; overflow: hidden; box-shadow: 0 4px 16px rgba(0,0,0,0.04); }
        .header { background: #59bdfc; padding: 24px 30px; text-align: center; }
        .header h1 { color: #ffffff; margin: 0; font-size: 20px; font-weight: 600; letter-spacing: 0.5px; }
        .content { padding: 32px 30px; color: #334155; line-height: 1.6; font-size: 15px; }
        .content h2 { color: #0f172a; font-size: 18px; margin-top: 0; margin-bottom: 16px; font-weight: 600; }
        .btn-container { text-align: center; margin: 28px 0; }
        .btn { background-color: #59bdfc; color: #ffffff !important; padding: 13px 28px; border-radius: 8px; font-size: 15px; font-weight: 600; text-decoration: none; display: inline-block; box-shadow: 0 4px 10px rgba(89, 189, 252,0.2); }
        .link-box { background: #f1f5f9; border-radius: 8px; padding: 12px 14px; font-size: 12px; word-break: break-all; color: #64748b; margin-top: 20px; }
        .warning { background: #fffbeb; border-left: 4px solid #f59e0b; padding: 12px 16px; border-radius: 4px; font-size: 13px; color: #92400e; margin-top: 24px; }
        .footer { background: #f8fafc; border-top: 1px solid #e2e8f0; padding: 20px 30px; text-align: center; font-size: 12px; color: #94a3b8; }
      </style>
    </head>
    <body>
      <div class="wrapper">
        <div class="header">
          <h1>GLOBON BUSINESS SOLUTIONS</h1>
        </div>
        <div class="content">
          <h2>Password Reset Request</h2>
          <p>Hello ${adminName},</p>
          <p>We received a request to reset your password for the Globon Admin Portal. Click the button below to choose a new password:</p>
          
          <div class="btn-container">
            <a href="${resetUrl}" target="_blank" class="btn">Reset Password</a>
          </div>

          <p style="font-size: 13.5px; color: #64748b;">
            This password reset link is valid for <strong>60 minutes</strong> and can only be used once.
          </p>

          <div class="warning">
            <strong>Security Notice:</strong> If you did not request this password reset, please ignore this email. Your password will remain unchanged and your account is secure.
          </div>

          <div class="link-box">
            If the button doesn't work, copy and paste this link into your browser:<br />
            <a href="${resetUrl}" style="color: #59bdfc;">${resetUrl}</a>
          </div>
        </div>
        <div class="footer">
          &copy; ${new Date().getFullYear()} Globon Business Solutions. All rights reserved.<br />
          This is an automated system message. Please do not reply directly to this email.
        </div>
      </div>
    </body>
    </html>
  `;

  if (transporter) {
    try {
      const info = await transporter.sendMail({
        from,
        to,
        subject: 'Reset Your Globon Admin Password',
        text: `Hello ${adminName},\n\nYou requested to reset your Globon Admin password.\n\nPlease visit the following link to reset your password:\n${resetUrl}\n\nThis link will expire in 60 minutes.\n\nIf you did not request this, please ignore this email.`,
        html: htmlContent,
      });

      console.log('Password reset email sent successfully to:', to, 'MessageId:', info.messageId);
      return { success: true, emailSent: true, messageId: info.messageId };
    } catch (err) {
      console.error('Failed to send email via SMTP:', err);
      return {
        success: false,
        emailSent: false,
        error: `SMTP error: ${err.message}. Please check your SMTP credentials in .env.`,
        previewUrl: resetUrl,
      };
    }
  } else {
    console.log('====================================================');
    console.log('[PASSWORD RESET - SMTP NOT CONFIGURED IN .env]');
    console.log('To:', to);
    console.log('Reset Link:', resetUrl);
    console.log('Configure SMTP_USER and SMTP_PASS in .env to send real emails.');
    console.log('====================================================');

    return {
      success: false,
      emailSent: false,
      error: 'Email service is not yet configured. Please set SMTP_USER and SMTP_PASS in .env to send actual emails to your inbox.',
      previewUrl: resetUrl,
    };
  }
}

const escapeHtml = (value) =>
  String(value ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

/**
 * Emails a website form submission (contact page / home page enquiry) to Globon.
 * Recipient: FORM_NOTIFY_EMAIL in .env, default globonbusiness1003@gmail.com.
 * `fields` is a list of [label, value] pairs; empty values are skipped.
 */
export async function sendFormNotification({ formName, fields, replyTo }) {
  const to = process.env.FORM_NOTIFY_EMAIL || 'globonbusiness1003@gmail.com';
  const from = process.env.EMAIL_FROM || `"Globon Website" <${process.env.SMTP_USER || process.env.EMAIL_USER || 'noreply@globon.in'}>`;
  const transporter = getTransporter();

  const rows = fields.filter(([, value]) => value && String(value).trim());
  const name = rows.find(([label]) => /name/i.test(label))?.[1] || 'Website visitor';
  const subject = `New ${formName} submission from ${name}`;

  const text = `${subject}\n\n${rows.map(([label, value]) => `${label}: ${value}`).join('\n')}\n\nSubmitted: ${new Date().toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' })}`;
  const html = `
    <div style="font-family:Arial,sans-serif;max-width:600px;margin:0 auto;color:#1e293b">
      <h2 style="background:#1c446a;color:#fff;padding:16px 20px;margin:0;font-size:18px">${escapeHtml(subject)}</h2>
      <table style="width:100%;border-collapse:collapse;font-size:14px">
        ${rows.map(([label, value]) => `
          <tr>
            <td style="padding:10px 14px;border-bottom:1px solid #e2e8f0;font-weight:bold;width:35%;vertical-align:top">${escapeHtml(label)}</td>
            <td style="padding:10px 14px;border-bottom:1px solid #e2e8f0;white-space:pre-wrap">${escapeHtml(value)}</td>
          </tr>`).join('')}
      </table>
      <p style="font-size:12px;color:#64748b;padding:0 14px">Submitted on ${escapeHtml(new Date().toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' }))} via the Globon website.</p>
    </div>`;

  if (!transporter) {
    console.warn(`[${formName}] Email not sent: set SMTP_USER and SMTP_PASS in .env to email submissions to ${to}.`);
    return { emailSent: false };
  }

  try {
    await transporter.sendMail({ from, to, subject, text, html, ...(replyTo ? { replyTo } : {}) });
    return { emailSent: true };
  } catch (err) {
    console.error(`[${formName}] Failed to email submission:`, err.message);
    return { emailSent: false };
  }
}
