import { NextResponse } from "next/server";
import { attachAuthCookies, createSessionForUser, verifyCsrfRequest } from "@/lib/auth";
import { checkRateLimit, getClientIp, tooManyRequestsResponse } from "@/lib/rate-limit";
import { sanitizeUserPublic, verifyPassword } from "@/lib/security";
import { readDb } from "@/lib/store";
import { loginSchema } from "@/lib/validation";

export async function POST(request: Request) {
  const rl = checkRateLimit(`login:${getClientIp(request)}`, 15, 10 * 60 * 1000);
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

  const parsed = loginSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Enter a valid email and password." }, { status: 400 });
  }

  const rawIdentifier = (parsed.data.identifier || parsed.data.email || "").trim().toLowerCase();
  const digitsOnly = rawIdentifier.replace(/\D/g, "");
  const isPhone = /^[6-9]\d{9}$/.test(digitsOnly);

  const user = (await readDb()).users.find((u) =>
    isPhone ? u.phone === digitsOnly : u.email.toLowerCase() === rawIdentifier
  );

  // Generic error message to avoid account enumeration; never log credentials
  if (!user || !verifyPassword(parsed.data.password, user.passwordHash)) {
    return NextResponse.json({ error: "Invalid email or password." }, { status: 401 });
  }

  if (user.banned) {
    return NextResponse.json(
      { error: "This account has been suspended for violating fair-play rules." },
      { status: 403 }
    );
  }

  const session = await createSessionForUser(user.id);
  const response = NextResponse.json({
    user: sanitizeUserPublic(user, true),
    csrfToken: session.csrfToken,
  });
  attachAuthCookies(response, session.rawToken, session.csrfToken, session.expiresAt);
  return response;
}
