import { NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth";
import { isEmailConfigured, sendVerificationEmail } from "@/lib/email";
import { checkRateLimit, getClientIp, tooManyRequestsResponse } from "@/lib/rate-limit";
import {
  generateToken,
  hashPassword,
  sanitizeUserPublic,
  sha256Hex,
  verifyPassword,
} from "@/lib/security";
import { addAuditLog, mutateDb } from "@/lib/store";
import { accountSecuritySchema } from "@/lib/validation";

const VERIFY_TTL_MS = 24 * 60 * 60 * 1000;

export async function POST(request: Request) {
  const rl = checkRateLimit(`acct-sec:${getClientIp(request)}`, 10, 15 * 60 * 1000);
  if (!rl.allowed) return tooManyRequestsResponse(rl.retryAfterSec);

  const auth = await requireAuth(request, true);
  if (auth instanceof NextResponse) return auth;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload" }, { status: 400 });
  }

  const parsed = accountSecuritySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid input." },
      { status: 400 }
    );
  }

  const data = parsed.data;
  const now = Date.now();
  const nowIso = new Date(now).toISOString();

  if (data.action === "change_email") {
    const newEmail = data.newEmail.toLowerCase();
    const rawVerifyToken = generateToken(32);

    const outcome = await mutateDb((db) => {
      const target = db.users.find((u) => u.id === auth.user.id);
      if (!target) return { status: 404 as const, error: "Account not found." };

      if (target.authProvider !== "GOOGLE" && !verifyPassword(data.currentPassword, target.passwordHash)) {
        return { status: 403 as const, error: "Current password is incorrect." };
      }
      if (target.email.toLowerCase() === newEmail) {
        return { status: 400 as const, error: "That is already your email address." };
      }
      if (db.users.some((u) => u.id !== target.id && u.email.toLowerCase() === newEmail)) {
        return { status: 409 as const, error: "That email is already linked to another account." };
      }

      target.email = newEmail;
      target.emailVerified = false;
      target.updatedAt = nowIso;

      db.authTokens = (db.authTokens || []).filter(
        (t) => t.expiresAt > now && !(t.userId === target.id && t.purpose === "EMAIL_VERIFY")
      );
      db.authTokens.push({
        id: `tok-${generateToken(6)}`,
        userId: target.id,
        email: newEmail,
        purpose: "EMAIL_VERIFY",
        tokenHash: sha256Hex(rawVerifyToken),
        expiresAt: now + VERIFY_TTL_MS,
        createdAt: nowIso,
      });

      addAuditLog(
        db,
        { id: target.id, ign: target.ign, role: target.role },
        "EMAIL_CHANGED",
        "USER",
        target.id,
        `${target.ign} updated their account email.`
      );
      return { status: 200 as const, user: target };
    });

    if ("error" in outcome) {
      return NextResponse.json({ error: outcome.error }, { status: outcome.status });
    }

    let emailSent = false;
    if (isEmailConfigured()) {
      const sent = await sendVerificationEmail(newEmail, outcome.user.ign, rawVerifyToken);
      emailSent = sent.sent;
    }

    return NextResponse.json({
      ok: true,
      user: sanitizeUserPublic(outcome.user, true),
      message: emailSent
        ? "Email updated. Check your new inbox to verify it."
        : "Email updated.",
    });
  }

  if (data.action === "change_phone") {
    const outcome = await mutateDb((db) => {
      const target = db.users.find((u) => u.id === auth.user.id);
      if (!target) return { status: 404 as const, error: "Account not found." };

      if (target.authProvider !== "GOOGLE" && !verifyPassword(data.currentPassword, target.passwordHash)) {
        return { status: 403 as const, error: "Current password is incorrect." };
      }
      if (
        db.users.some((u) => u.id !== target.id && u.phone === data.newPhone)
      ) {
        return { status: 409 as const, error: "That mobile number is already used." };
      }

      target.phone = data.newPhone;
      target.updatedAt = nowIso;
      addAuditLog(
        db,
        { id: target.id, ign: target.ign, role: target.role },
        "PHONE_CHANGED",
        "USER",
        target.id,
        `${target.ign} updated their phone number.`
      );
      return { status: 200 as const, user: target };
    });

    if ("error" in outcome) {
      return NextResponse.json({ error: outcome.error }, { status: outcome.status });
    }
    return NextResponse.json({
      ok: true,
      user: sanitizeUserPublic(outcome.user, true),
      message: "Phone number updated.",
    });
  }

  // change_password
  const outcome = await mutateDb((db) => {
    const target = db.users.find((u) => u.id === auth.user.id);
    if (!target) return { status: 404 as const, error: "Account not found." };

    if (target.authProvider !== "GOOGLE") {
      if (!data.currentPassword || !verifyPassword(data.currentPassword, target.passwordHash)) {
        return { status: 403 as const, error: "Current password is incorrect." };
      }
    }

    target.passwordHash = hashPassword(data.newPassword);
    target.authProvider = "LOCAL";
    target.updatedAt = nowIso;

    // Revoke other active sessions while keeping the current one alive
    db.sessions = db.sessions.filter(
      (s) => s.userId !== target.id || s.tokenHash === auth.session.tokenHash
    );

    addAuditLog(
      db,
      { id: target.id, ign: target.ign, role: target.role },
      "PASSWORD_CHANGED",
      "USER",
      target.id,
      `${target.ign} changed their account password.`
    );
    return { status: 200 as const, user: target };
  });

  if ("error" in outcome) {
    return NextResponse.json({ error: outcome.error }, { status: outcome.status });
  }
  return NextResponse.json({
    ok: true,
    user: sanitizeUserPublic(outcome.user, true),
    message: "Password updated. Other devices were signed out.",
  });
}
