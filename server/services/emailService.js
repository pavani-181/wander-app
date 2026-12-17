import { Resend } from "resend";
import nodemailer from "nodemailer";

// ── Resend (primary) ──────────────────────────────────────────────
const resendKey = process.env.RESEND_API_KEY;
const resend = resendKey ? new Resend(resendKey) : null;

// ── Nodemailer / Ethereal (fallback for local dev) ────────────────
async function createEtherealTransport() {
  const testAccount = await nodemailer.createTestAccount();
  console.log(
    "📧 No RESEND_API_KEY set — using Ethereal test account:",
    testAccount.user
  );
  return nodemailer.createTransport({
    host: "smtp.ethereal.email",
    port: 587,
    secure: false,
    auth: { user: testAccount.user, pass: testAccount.pass },
  });
}

/**
 * Unified send helper.
 * Uses Resend SDK when API key is set, Ethereal otherwise.
 */
export async function sendMail({ to, subject, html, text }) {
  const from = process.env.EMAIL_FROM || "onboarding@resend.dev";

  if (resend) {
    const { data, error } = await resend.emails.send({
      from,
      to: Array.isArray(to) ? to : [to],
      subject,
      html,
      text,
    });
    if (error) throw new Error(error.message);
    console.log(`📬 Email sent via Resend — id: ${data?.id}`);
    return data;
  }

  // Ethereal fallback
  const transporter = await createEtherealTransport();
  const info = await transporter.sendMail({ from, to, subject, html, text });
  const previewUrl = nodemailer.getTestMessageUrl(info);
  if (previewUrl) console.log(`📬 Email preview: ${previewUrl}`);
  return info;
}

// ── Email templates ───────────────────────────────────────────────

/**
 * Sends a password-reset email with a link containing the JWT token.
 */
export async function sendPasswordResetEmail(email, resetUrl) {
  const subject = "Reset your Wander password";
  const html = `
    <div style="font-family:sans-serif;max-width:480px;margin:auto">
      <h2 style="color:#1a1a1a">Reset your password</h2>
      <p style="color:#444;line-height:1.6">
        You requested a password reset for your Wander account.
        Click the button below to set a new password.
        This link expires in <strong>1 hour</strong>.
      </p>
      <a href="${resetUrl}"
         style="display:inline-block;margin:20px 0;padding:14px 28px;
                background:#2d6a4f;color:#fff;text-decoration:none;
                border-radius:8px;font-weight:600">
        Reset Password
      </a>
      <p style="color:#888;font-size:13px">
        If you didn't request this, you can safely ignore this email.
        Your password won't change.
      </p>
      <hr style="border:none;border-top:1px solid #eee;margin:24px 0"/>
      <p style="color:#bbb;font-size:12px">Wander · AI-powered travel recommendations</p>
    </div>
  `;
  const text = `Reset your Wander password\n\nClick this link (expires in 1 hour):\n${resetUrl}\n\nIf you didn't request this, ignore this email.`;

  return sendMail({ to: email, subject, html, text });
}

/**
 * Sends a verification email after registration.
 */
export async function sendVerificationEmail(email, otp) {
  const subject = "Your Wander verification code";
  const html = `
    <div style="font-family:sans-serif;max-width:480px;margin:auto;padding:24px 0">
      <h2 style="color:#1a1a1a;margin-bottom:4px">Welcome to Wander! 🌍</h2>
      <p style="color:#444;line-height:1.6">
        Thanks for signing up. Use the code below to verify your email address.
        This code expires in <strong>10 minutes</strong>.
      </p>
      <div style="margin:24px 0;text-align:center">
        <div style="display:inline-block;padding:18px 40px;background:#1b1613;
                    border-radius:12px;letter-spacing:8px;font-size:32px;
                    font-weight:700;color:#fff;font-family:monospace">
          ${otp}
        </div>
      </div>
      <p style="color:#888;font-size:13px">
        If you didn't create a Wander account, you can safely ignore this email.
      </p>
      <hr style="border:none;border-top:1px solid #eee;margin:24px 0"/>
      <p style="color:#bbb;font-size:12px">Wander · AI-powered travel recommendations</p>
    </div>
  `;
  const text = `Welcome to Wander!\n\nYour verification code is: ${otp}\n\nThis code expires in 10 minutes.\n\nIf you didn't sign up, ignore this email.`;

  return sendMail({ to: email, subject, html, text });
}
