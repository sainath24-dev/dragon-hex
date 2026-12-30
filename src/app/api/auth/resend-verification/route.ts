import { NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth";
import { isEmailConfigured, sendVerificationEmail } from "@/lib/email";
import { checkRateLimit, getClientIp, tooManyRequestsResponse } from "@/lib/rate-limit";
import { generateToken, sha256Hex } from "@/lib/security";
import { mutateDb } from "@/lib/store";

const VERIFY_TTL_MS = 24 * 60 * 60 * 1000; // 24 hours

export async function POST(request: Request) {
  const rl = checkRateLimit(`resend-verify:${getClientIp(request)}`, 5, 15 * 60 * 1000);
  if (!rl.allowed) return tooManyRequestsResponse(rl.retryAfterSec);

  const auth = await requireAuth(request, true);
  if (auth instanceof NextResponse) return auth;

  if (auth.user.emailVerified) {
    return NextResponse.json({ ok: true, message: "Your email is already verified." });
  }

  if (!isEmailConfigured()) {
    return NextResponse.json(
      { error: "Email delivery is not configured yet (add RESEND_API_KEY in Vercel)." },
      { status: 503 }
    );
  }

  const rawToken = generateToken(32);
  const now = Date.now();

  await mutateDb((db) => {
    db.authTokens = (db.authTokens || []).filter(
      (t) => t.expiresAt > now && !(t.userId === auth.user.id && t.purpose === "EMAIL_VERIFY")
    );
    db.authTokens.push({
      id: `tok-${generateToken(6)}`,
      userId: auth.user.id,
      email: auth.user.email,
      purpose: "EMAIL_VERIFY",
      tokenHash: sha256Hex(rawToken),
      expiresAt: now + VERIFY_TTL_MS,
      createdAt: new Date(now).toISOString(),
    });
  });

  const sent = await sendVerificationEmail(auth.user.email, auth.user.ign, rawToken);
  if (!sent.sent) {
    return NextResponse.json(
      { error: sent.reason || "Could not send verification email." },
      { status: 502 }
    );
  }

  return NextResponse.json({ ok: true, message: "Verification link sent to your email." });
}
