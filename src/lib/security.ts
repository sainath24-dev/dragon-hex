import crypto from "crypto";
import fs from "fs";
import path from "path";
import type { PublicUser, User, UserRole } from "./types";

const SESSION_COOKIE_BASE = "rudrax_session";
const CSRF_COOKIE_BASE = "rudrax_csrf";

export function isProdHttps(): boolean {
  return (
    process.env.NODE_ENV === "production" &&
    (process.env.NEXT_PUBLIC_APP_URL || "").startsWith("https://")
  );
}

/**
 * Use __Host- cookie prefix over HTTPS production (browser enforces Secure, Path=/, no Domain).
 * Local 127.0.0.1 HTTP testing falls back to unprefixed HttpOnly SameSite=Lax cookie.
 */
export function getSessionCookieName(): string {
  return isProdHttps() ? `__Host-${SESSION_COOKIE_BASE}` : SESSION_COOKIE_BASE;
}

export function getCsrfCookieName(): string {
  return isProdHttps() ? `__Host-${CSRF_COOKIE_BASE}` : CSRF_COOKIE_BASE;
}

let cachedSecret: string | null = null;

/**
 * Multi-tiered secret resolution without hardcoded literal fallbacks:
 * 1. Environment variable SESSION_SECRET (required in production)
 * 2. Local ephemeral secret file inside data/.ephemeral-secret (dev only)
 * 3. Newly generated CSPRNG 32-byte hex secret + warning (dev only)
 */
export function getSessionSecret(): string {
  if (cachedSecret) return cachedSecret;
  if (process.env.SESSION_SECRET && process.env.SESSION_SECRET.length >= 32) {
    cachedSecret = process.env.SESSION_SECRET;
    return cachedSecret;
  }
  if (process.env.NODE_ENV === "production") {
    throw new Error(
      "SESSION_SECRET environment variable (min 32 chars) must be set in production."
    );
  }
  const secretPath = path.join(process.cwd(), "data", ".ephemeral-secret");
  try {
    if (fs.existsSync(secretPath)) {
      const val = fs.readFileSync(secretPath, "utf-8").trim();
      if (val.length >= 32) {
        cachedSecret = val;
        return cachedSecret;
      }
    }
    fs.mkdirSync(path.dirname(secretPath), { recursive: true });
    const generated = crypto.randomBytes(32).toString("hex");
    fs.writeFileSync(secretPath, generated, { mode: 0o600 });
    console.warn(
      "[SECURITY] Generating ephemeral dev SESSION_SECRET in data/.ephemeral-secret. Set SESSION_SECRET in production!"
    );
    cachedSecret = generated;
    return cachedSecret;
  } catch {
    console.warn("[SECURITY] Generating in-memory ephemeral SESSION_SECRET. Instance-isolated!");
    cachedSecret = crypto.randomBytes(32).toString("hex");
    return cachedSecret;
  }
}

export function generateToken(bytes = 32): string {
  return crypto.randomBytes(bytes).toString("hex");
}

export function sha256Hex(input: string): string {
  return crypto.createHash("sha256").update(input, "utf8").digest("hex");
}

export function timingSafeEqualStr(a: string, b: string): boolean {
  const bufA = Buffer.from(a, "utf8");
  const bufB = Buffer.from(b, "utf8");
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

/**
 * Memory-hard password hashing using Node.js built-in scrypt with unique 16-byte salt.
 */
export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  const derived = crypto.scryptSync(password, salt, 64, { N: 16384, r: 8, p: 1 }).toString("hex");
  return `${salt}:${derived}`;
}

export function verifyPassword(password: string, storedHash: string): boolean {
  const parts = storedHash.split(":");
  if (parts.length !== 2) return false;
  const [salt, keyHex] = parts;
  if (!salt || !keyHex) return false;
  const keyBuf = Buffer.from(keyHex, "hex");
  const derived = crypto.scryptSync(password, salt, 64, { N: 16384, r: 8, p: 1 });
  if (derived.length !== keyBuf.length) return false;
  return crypto.timingSafeEqual(derived, keyBuf);
}

export function isAdminRole(role: UserRole): boolean {
  return role === "ADMIN" || role === "SUPER_ADMIN";
}

export function isStaffRole(role: UserRole): boolean {
  return role === "SCORER" || role === "ADMIN" || role === "SUPER_ADMIN";
}

export function maskEmail(email: string): string {
  const [local, domain] = email.split("@");
  if (!local || !domain) return "***";
  const visible = local.slice(0, Math.min(2, local.length));
  return `${visible}***@${domain}`;
}

export function maskPhone(phone: string): string {
  const digits = phone.replace(/\D/g, "");
  if (digits.length < 4) return "****";
  return `${"*".repeat(Math.max(4, digits.length - 4))}${digits.slice(-4)}`;
}

export function sanitizeUserPublic(user: User, includePrivate = false): PublicUser {
  const base: PublicUser = {
    id: user.id,
    ign: user.ign,
    ffUid: user.ffUid,
    role: user.role,
    inGameRole: user.inGameRole,
    verified: user.verified,
    lookingForTeam: user.lookingForTeam,
    bio: user.bio,
    avatarUrl: user.avatarUrl,
    device: user.device,
    guildName: user.guildName,
    city: user.city,
    favoriteGames: user.favoriteGames ?? [],
    instagram: user.instagram,
    youtube: user.youtube,
    stats: user.stats,
    maskedEmail: maskEmail(user.email),
    maskedPhone: maskPhone(user.phone),
    createdAt: user.createdAt,
  };
  if (includePrivate) {
    return {
      ...base,
      email: user.email,
      fullName: user.fullName,
      phone: user.phone,
      phoneVerified: user.phoneVerified ?? false,
      emailVerified: user.emailVerified ?? false,
      authProvider: user.authProvider ?? "LOCAL",
      needsProfileSetup: user.needsProfileSetup ?? false,
      banned: user.banned,
    };
  }
  return base;
}

export function formatSafeJsonLd(data: unknown): string {
  // Prevent closing-script breakout in SSR JSON-LD tags
  return JSON.stringify(data).replace(/</g, "\\u003c");
}

export { extractYouTubeEmbedUrl } from "./url-utils";

export function isValidRedirectUrl(url: string): boolean {
  return url.startsWith("/") && !url.startsWith("//");
}
