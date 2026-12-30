import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { attachAuthCookies, createSessionForUser } from "@/lib/auth";
import { getAppBaseUrl } from "@/lib/email";
import { generateToken, hashPassword, isProdHttps } from "@/lib/security";
import { addAuditLog, mutateDb } from "@/lib/store";

export const dynamic = "force-dynamic";

function redirectWithClear(url: string) {
  const res = NextResponse.redirect(url);
  res.cookies.set("dhx_oauth_pkce", "", {
    httpOnly: true,
    secure: isProdHttps(),
    sameSite: "lax",
    path: "/api/auth/callback",
    maxAge: 0,
  });
  return res;
}

export async function GET(request: Request) {
  const appUrl = getAppBaseUrl();
  const supabaseUrl = (process.env.NEXT_PUBLIC_SUPABASE_URL || "").replace(/\/+$/, "");
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "";

  const { searchParams } = new URL(request.url);
  const code = searchParams.get("code");
  const oauthError = searchParams.get("error");

  if (oauthError) {
    return redirectWithClear(`${appUrl}/login?error=google_cancelled`);
  }
  if (!code || !supabaseUrl || !anonKey) {
    return redirectWithClear(`${appUrl}/login?error=oauth_failed`);
  }

  const cookieStore = await cookies();
  const pkceCookie = cookieStore.get("dhx_oauth_pkce")?.value || "";
  const sep = pkceCookie.indexOf(":");
  if (sep <= 0) {
    return redirectWithClear(`${appUrl}/login?error=oauth_expired`);
  }
  const codeVerifier = pkceCookie.slice(sep + 1);

  interface SupaOAuthUser {
    id: string;
    email?: string;
    email_confirmed_at?: string;
    user_metadata?: { full_name?: string; name?: string; email_verified?: boolean };
  }

  let supaUser: SupaOAuthUser | null = null;

  try {
    const tokenRes = await fetch(`${supabaseUrl}/auth/v1/token?grant_type=pkce`, {
      method: "POST",
      headers: {
        apikey: anonKey,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        auth_code: code,
        code_verifier: codeVerifier,
      }),
    });
    if (!tokenRes.ok) {
      return redirectWithClear(`${appUrl}/login?error=oauth_exchange_failed`);
    }
    const tokenJson = (await tokenRes.json()) as {
      user?: SupaOAuthUser | null;
    };
    supaUser = tokenJson.user ?? null;
  } catch {
    return redirectWithClear(`${appUrl}/login?error=oauth_exchange_failed`);
  }

  const email = (supaUser?.email || "").trim().toLowerCase();
  const verified = Boolean(
    supaUser?.email_confirmed_at || supaUser?.user_metadata?.email_verified
  );
  if (!email || !verified) {
    return redirectWithClear(`${appUrl}/login?error=google_email_unverified`);
  }

  const displayName = (
    supaUser?.user_metadata?.full_name ||
    supaUser?.user_metadata?.name ||
    email.split("@")[0] ||
    "Player"
  ).slice(0, 80);

  const outcome = await mutateDb((db) => {
    const existing = db.users.find((u) => u.email.toLowerCase() === email);
    if (existing) {
      if (existing.banned) {
        return { banned: true as const };
      }
      if (!existing.emailVerified) {
        existing.emailVerified = true;
        existing.updatedAt = new Date().toISOString();
      }
      return { user: existing, isNew: false };
    }

    // Generate clean unique placeholder IGN & 10-digit UID until user completes setup on /dashboard
    const baseIgn =
      displayName.replace(/[^a-zA-Z0-9._\-\s]/g, "").trim().slice(0, 18) || "Player";
    const tempUid = `${Date.now().toString().slice(-10)}`;
    const now = new Date().toISOString();
    const userId = `usr-${generateToken(6)}`;

    const newUser = {
      id: userId,
      email,
      passwordHash: hashPassword(generateToken(24)),
      ign: baseIgn,
      fullName: displayName,
      ffUid: tempUid,
      phone: "9000000000",
      role: "PLAYER" as const,
      inGameRole: "RUSHER" as const,
      verified: false,
      emailVerified: true,
      authProvider: "GOOGLE" as const,
      needsProfileSetup: true,
      banned: false,
      lookingForTeam: true,
      bio: "Competitive player on DragonHex Esports.",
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
    addAuditLog(
      db,
      { id: userId, ign: baseIgn, role: "PLAYER" },
      "USER_GOOGLE_SIGNUP",
      "USER",
      userId,
      `New player signed in via Google OAuth (${baseIgn}).`
    );
    return { user: newUser, isNew: true };
  });

  if ("banned" in outcome) {
    return redirectWithClear(`${appUrl}/login?error=suspended`);
  }

  const session = await createSessionForUser(outcome.user.id);
  const role = outcome.user.role;
  const target =
    role === "ADMIN" || role === "SUPER_ADMIN" || role === "SCORER"
      ? `${appUrl}/admin`
      : outcome.isNew || outcome.user.needsProfileSetup
      ? `${appUrl}/dashboard?setup=1`
      : `${appUrl}/dashboard`;

  const response = redirectWithClear(target);
  attachAuthCookies(response, session.rawToken, session.csrfToken, session.expiresAt);
  return response;
}
