import { SITE_CONFIG } from "./site-config";

export interface EmailSendResult {
  sent: boolean;
  reason?: string;
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function buildEmailHtml(params: {
  eyebrow: string;
  heading: string;
  body: string;
  ctaLabel: string;
  ctaUrl: string;
  footerNote: string;
}) {
  const safeUrl = escapeHtml(params.ctaUrl);
  return `<!DOCTYPE html>
<html lang="en">
  <body style="margin:0;padding:0;background:#f2f1f5;font-family:Inter,Arial,sans-serif;color:#18171d;">
    <div style="max-width:560px;margin:32px auto;background:#fcfbfc;border:1px solid #d1d0d3;">
      <div style="height:4px;background:linear-gradient(90deg,#7759c2 0%,#e53c97 50%,#fc6d26 100%);"></div>
      <div style="padding:32px;">
        <p style="margin:0;font-family:monospace;font-size:11px;letter-spacing:0.14em;color:#74717a;text-transform:uppercase;">${escapeHtml(params.eyebrow)}</p>
        <h1 style="margin:12px 0 0;font-size:26px;line-height:1.15;letter-spacing:-0.02em;color:#18171d;">${escapeHtml(params.heading)}</h1>
        <p style="margin:14px 0 0;font-size:15px;line-height:1.6;color:#74717a;">${escapeHtml(params.body)}</p>
        <div style="margin:28px 0;">
          <a href="${safeUrl}" style="display:inline-block;padding:13px 22px;background:#18171d;color:#fcfbfc;text-decoration:none;border-radius:4px;font-size:15px;font-weight:600;">${escapeHtml(params.ctaLabel)}</a>
        </div>
        <p style="margin:0;font-size:12px;line-height:1.6;color:#74717a;word-break:break-all;">Or paste this link into your browser:<br/><a href="${safeUrl}" style="color:#7759c2;">${safeUrl}</a></p>
        <hr style="margin:24px 0;border:none;border-top:1px solid #e8e7eb;"/>
        <p style="margin:0;font-size:12px;color:#74717a;">${escapeHtml(params.footerNote)}</p>
      </div>
    </div>
  </body>
</html>`;
}

export function isEmailConfigured(): boolean {
  return Boolean(process.env.RESEND_API_KEY);
}

export async function sendEmail(params: {
  to: string;
  subject: string;
  html: string;
  text: string;
}): Promise<EmailSendResult> {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) {
    console.warn("[EMAIL] RESEND_API_KEY is not configured. Skipping outbound email.");
    return { sent: false, reason: "Email delivery is not configured yet (missing RESEND_API_KEY)." };
  }

  const from = process.env.EMAIL_FROM || `${SITE_CONFIG.brandName} <onboarding@resend.dev>`;

  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from,
        to: [params.to],
        subject: params.subject,
        html: params.html,
        text: params.text,
      }),
    });
    if (!res.ok) {
      const errText = await res.text().catch(() => "");
      console.error("[EMAIL] Resend rejected message:", res.status, errText.slice(0, 200));
      return { sent: false, reason: "Email provider rejected the message." };
    }
    return { sent: true };
  } catch (err) {
    console.error("[EMAIL] Send error:", err instanceof Error ? err.message : err);
    return { sent: false, reason: "Could not reach email provider." };
  }
}

export function getAppBaseUrl(): string {
  return (process.env.NEXT_PUBLIC_APP_URL || SITE_CONFIG.domain).replace(/\/+$/, "");
}

export async function sendVerificationEmail(to: string, ign: string, token: string) {
  const verifyUrl = `${getAppBaseUrl()}/verify-email?token=${encodeURIComponent(token)}`;
  return sendEmail({
    to,
    subject: `Verify your email — ${SITE_CONFIG.shortName} Esports`,
    text: `Hi ${ign}, verify your DragonHex Esports email by opening this link (valid for 24 hours): ${verifyUrl}`,
    html: buildEmailHtml({
      eyebrow: "[ EMAIL VERIFICATION ]",
      heading: `Verify your email, ${ign}`,
      body: "Confirm your email address to verify your player account and receive important match updates.",
      ctaLabel: "Verify email",
      ctaUrl: verifyUrl,
      footerNote: "This link expires in 24 hours. If you did not create this account, you can ignore this email.",
    }),
  });
}

export async function sendPasswordResetEmail(to: string, ign: string, token: string) {
  const resetUrl = `${getAppBaseUrl()}/reset-password?token=${encodeURIComponent(token)}`;
  return sendEmail({
    to,
    subject: `Reset your password — ${SITE_CONFIG.shortName} Esports`,
    text: `Hi ${ign}, reset your DragonHex Esports password using this link (valid for 30 minutes): ${resetUrl}`,
    html: buildEmailHtml({
      eyebrow: "[ PASSWORD RESET ]",
      heading: "Reset your password",
      body: `We received a password reset request for ${ign}. Click below to choose a new password. All existing sessions will be signed out.`,
      ctaLabel: "Set new password",
      ctaUrl: resetUrl,
      footerNote: "This link expires in 30 minutes. If you didn't request this, no change was made to your account.",
    }),
  });
}
