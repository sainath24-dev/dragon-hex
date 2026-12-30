import { NextResponse } from "next/server";
import { verifyCsrfRequest } from "@/lib/auth";
import { isEmailConfigured, sendPasswordResetEmail } from "@/lib/email";
import { checkRateLimit, getClientIp, tooManyRequestsResponse } from "@/lib/rate-limit";
import { generateToken, sha256Hex } from "@/lib/security";
import { mutateDb } from "@/lib/store";
import { forgotPasswordSchema } from "@/lib/validation";

const RESET_TTL_MS = 30 * 60 * 1000; // 30 minutes

export async function POST(request: Request) {
  const rl = checkRateLimit(`forgot-pw:${getClientIp(request)}`, 6, 15 * 60 * 1000);
  if (!rl.allowed) return tooManyRequestsResponse(rl.retryAfterSec);

  const csrfOk = await verifyCsrfRequest(request);
  if (!csrfOk) {
    return NextResponse.json({ error: "Invalid or missing CSRF token. Refresh and retry." }, { status: 403 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload" }, { status: 400 });
  }

  const parsed = forgotPasswordSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Enter a valid email address" },
      { status: 400 }
    );
  }

  if (!isEmailConfigured()) {
    return NextResponse.json(
      {
        error: "Email reset is not configured on this server yet. Contact an admin or add RESEND_API_KEY in Vercel.",
      },
      { status: 503 }
    );
  }

  const normalizedEmail = parsed.data.email.toLowerCase();
  const rawToken = generateToken(32);
  const now = Date.now();

  const targetUser = await mutateDb((db) => {
    db.authTokens = (db.authTokens || []).filter((t) => t.expiresAt > now);
    const user = db.users.find((u) => u.email.toLowerCase() === normalizedEmail);
    if (!user || user.banned) return null;

    // Invalidate previous reset tokens for this user
    db.authTokens = db.authTokens.filter(
      (t) => !(t.userId === user.id && t.purpose === "PASSWORD_RESET")
    );
    db.authTokens.push({
      id: `tok-${generateToken(6)}`,
      userId: user.id,
      email: user.email,
      purpose: "PASSWORD_RESET",
      tokenHash: sha256Hex(rawToken),
      expiresAt: now + RESET_TTL_MS,
      createdAt: new Date(now).toISOString(),
    });
    return { email: user.email, ign: user.ign };
  });

  if (targetUser) {
    await sendPasswordResetEmail(targetUser.email, targetUser.ign, rawToken);
  }

  // Always return generic response to prevent account enumeration
  return NextResponse.json({
    ok: true,
    message: "If an account exists for that email, a password reset link has been sent.",
  });
}
