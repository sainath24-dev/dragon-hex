import { NextResponse } from "next/server";
import { attachAuthCookies, createSessionForUser, verifyCsrfRequest } from "@/lib/auth";
import { isEmailConfigured, sendVerificationEmail } from "@/lib/email";
import { checkRateLimit, getClientIp, tooManyRequestsResponse } from "@/lib/rate-limit";
import { generateToken, hashPassword, sanitizeUserPublic, sha256Hex } from "@/lib/security";
import { addAuditLog, mutateDb, readDb } from "@/lib/store";
import { registerSchema } from "@/lib/validation";

export async function POST(request: Request) {
  const rl = checkRateLimit(`register:${getClientIp(request)}`, 10, 10 * 60 * 1000);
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

  const parsed = registerSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid registration details" },
      { status: 400 }
    );
  }

  const { email, password, fullName, ign, ffUid, phone, inGameRole } = parsed.data;
  const normalizedEmail = email.toLowerCase();

  const existing = (await readDb()).users.find(
    (u) => u.email.toLowerCase() === normalizedEmail || u.ffUid === ffUid
  );
  if (existing) {
    return NextResponse.json(
      { error: "An account with this email or Free Fire UID already exists." },
      { status: 409 }
    );
  }

  const userId = `usr-${generateToken(6)}`;
  const now = new Date().toISOString();
  const verifyToken = generateToken(32);

  const created = await mutateDb((db) => {
    const newUser = {
      id: userId,
      email: normalizedEmail,
      passwordHash: hashPassword(password),
      ign,
      fullName,
      ffUid,
      phone,
      role: "PLAYER" as const,
      inGameRole,
      verified: false,
      emailVerified: false,
      authProvider: "LOCAL" as const,
      banned: false,
      lookingForTeam: true,
      bio: `Competitive ${inGameRole} competing on DragonHex Esports.`,
      stats: {
        matchesPlayed: 0,
        kills: 0,
        booyahs: 0,
        earningsInr: 0,
        winRate: 0,
        kd: 0,
      },
      createdAt: now,
      updatedAt: now,
    };
    db.users.push(newUser);
    db.authTokens = db.authTokens || [];
    db.authTokens.push({
      id: `tok-${generateToken(6)}`,
      userId,
      email: normalizedEmail,
      purpose: "EMAIL_VERIFY",
      tokenHash: sha256Hex(verifyToken),
      expiresAt: Date.now() + 24 * 60 * 60 * 1000,
      createdAt: now,
    });
    addAuditLog(
      db,
      { id: userId, ign, role: "PLAYER" },
      "USER_REGISTERED",
      "USER",
      userId,
      `New player registered with IGN ${ign}.`
    );
    return newUser;
  });

  if (isEmailConfigured()) {
    await sendVerificationEmail(created.email, created.ign, verifyToken);
  }

  const session = await createSessionForUser(created.id);
  const response = NextResponse.json(
    { user: sanitizeUserPublic(created, true), csrfToken: session.csrfToken },
    { status: 201 }
  );
  attachAuthCookies(response, session.rawToken, session.csrfToken, session.expiresAt);
  return response;
}
