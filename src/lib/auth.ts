import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import {
  generateToken,
  getCsrfCookieName,
  getSessionCookieName,
  isAdminRole,
  isProdHttps,
  isStaffRole,
  sha256Hex,
  timingSafeEqualStr,
} from "./security";
import { mutateDb, readDb } from "./store";
import type { Session, User } from "./types";

const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000; // 7 days max
const INACTIVITY_TIMEOUT_MS = 24 * 60 * 60 * 1000; // 24 hours idle expiry

export interface AuthContext {
  user: User;
  session: Session;
}

export async function getSessionFromCookies(): Promise<AuthContext | null> {
  const store = await cookies();
  const rawToken = store.get(getSessionCookieName())?.value;
  if (!rawToken || rawToken.length < 32) return null;

  const tokenHash = sha256Hex(rawToken);
  const db = await readDb();
  const session = db.sessions.find((s) => s.tokenHash === tokenHash);
  if (!session) return null;

  const now = Date.now();
  if (now > session.expiresAt || now - session.lastActiveAt > INACTIVITY_TIMEOUT_MS) {
    await mutateDb((draft) => {
      draft.sessions = draft.sessions.filter((s) => s.tokenHash !== tokenHash);
    });
    return null;
  }

  const user = db.users.find((u) => u.id === session.userId);
  if (!user || user.banned) {
    await mutateDb((draft) => {
      draft.sessions = draft.sessions.filter((s) => s.userId !== session.userId);
    });
    return null;
  }

  return { user, session };
}

export async function createSessionForUser(userId: string): Promise<{
  rawToken: string;
  csrfToken: string;
  expiresAt: number;
}> {
  const rawToken = generateToken(32);
  const csrfToken = generateToken(24);
  const now = Date.now();
  const expiresAt = now + SESSION_TTL_MS;

  await mutateDb((db) => {
    db.sessions = db.sessions.filter((s) => s.expiresAt > now);
    db.sessions.push({
      tokenHash: sha256Hex(rawToken),
      csrfToken,
      userId,
      createdAt: now,
      lastActiveAt: now,
      expiresAt,
    });
  });

  return { rawToken, csrfToken, expiresAt };
}

export function attachAuthCookies(
  response: NextResponse,
  rawToken: string,
  csrfToken: string,
  expiresAt: number
) {
  const secure = isProdHttps();
  response.cookies.set(getSessionCookieName(), rawToken, {
    httpOnly: true,
    secure,
    sameSite: "lax",
    path: "/",
    expires: new Date(expiresAt),
  });
  // CSRF cookie is readable by JS for double-submit header pairing; bound to session server-side too
  response.cookies.set(getCsrfCookieName(), csrfToken, {
    httpOnly: false,
    secure,
    sameSite: "lax",
    path: "/",
    expires: new Date(expiresAt),
  });
}

export function clearAuthCookies(response: NextResponse) {
  const secure = isProdHttps();
  response.cookies.set(getSessionCookieName(), "", {
    httpOnly: true,
    secure,
    sameSite: "lax",
    path: "/",
    maxAge: 0,
  });
  response.cookies.set(getCsrfCookieName(), "", {
    httpOnly: false,
    secure,
    sameSite: "lax",
    path: "/",
    maxAge: 0,
  });
}

export async function destroyUserSessions(userId: string) {
  await mutateDb((db) => {
    db.sessions = db.sessions.filter((s) => s.userId !== userId);
  });
}

export async function destroySessionByCookie() {
  const store = await cookies();
  const rawToken = store.get(getSessionCookieName())?.value;
  if (!rawToken) return;
  const tokenHash = sha256Hex(rawToken);
  await mutateDb((db) => {
    db.sessions = db.sessions.filter((s) => s.tokenHash !== tokenHash);
  });
}

/**
 * Validates CSRF token for ALL state-changing requests (cookie-authenticated OR pre-auth forms).
 */
export async function verifyCsrfRequest(request: Request, session?: Session): Promise<boolean> {
  const headerToken = request.headers.get("x-csrf-token") || "";
  if (!headerToken || headerToken.length < 16) return false;

  const store = await cookies();
  const cookieToken = store.get(getCsrfCookieName())?.value || "";

  if (session) {
    return (
      timingSafeEqualStr(headerToken, session.csrfToken) &&
      (!cookieToken || timingSafeEqualStr(headerToken, cookieToken))
    );
  }
  return Boolean(cookieToken) && timingSafeEqualStr(headerToken, cookieToken);
}

export async function requireAuth(request?: Request, checkCsrf = false): Promise<AuthContext | NextResponse> {
  const auth = await getSessionFromCookies();
  if (!auth) {
    return NextResponse.json({ error: "Authentication required" }, { status: 401 });
  }
  if (checkCsrf && request) {
    const valid = await verifyCsrfRequest(request, auth.session);
    if (!valid) {
      return NextResponse.json({ error: "Invalid or missing CSRF token" }, { status: 403 });
    }
  }
  return auth;
}

export async function requireStaff(request?: Request, checkCsrf = false): Promise<AuthContext | NextResponse> {
  const auth = await requireAuth(request, checkCsrf);
  if (auth instanceof NextResponse) return auth;
  if (!isStaffRole(auth.user.role)) {
    return NextResponse.json({ error: "Forbidden: Staff permissions required" }, { status: 403 });
  }
  return auth;
}

export async function requireAdmin(request?: Request, checkCsrf = false): Promise<AuthContext | NextResponse> {
  const auth = await requireAuth(request, checkCsrf);
  if (auth instanceof NextResponse) return auth;
  if (!isAdminRole(auth.user.role)) {
    return NextResponse.json({ error: "Forbidden: Admin permissions required" }, { status: 403 });
  }
  return auth;
}
