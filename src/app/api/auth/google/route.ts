import crypto from "crypto";
import { NextResponse } from "next/server";
import { getAppBaseUrl } from "@/lib/email";
import { generateToken, isProdHttps } from "@/lib/security";

export const dynamic = "force-dynamic";

function base64Url(buf: Buffer): string {
  return buf.toString("base64").replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}

export async function GET() {
  const supabaseUrl = (process.env.NEXT_PUBLIC_SUPABASE_URL || "").replace(/\/+$/, "");
  const appUrl = getAppBaseUrl();

  if (!supabaseUrl) {
    return NextResponse.redirect(`${appUrl}/login?error=oauth_not_configured`);
  }

  const codeVerifier = base64Url(crypto.randomBytes(32));
  const codeChallenge = base64Url(
    crypto.createHash("sha256").update(codeVerifier, "utf8").digest()
  );
  const state = generateToken(16);
  const redirectTo = `${appUrl}/api/auth/callback`;

  const authUrl = new URL(`${supabaseUrl}/auth/v1/authorize`);
  authUrl.searchParams.set("provider", "google");
  authUrl.searchParams.set("redirect_to", redirectTo);
  authUrl.searchParams.set("code_challenge", codeChallenge);
  authUrl.searchParams.set("code_challenge_method", "s256");
  authUrl.searchParams.set("state", state);

  const response = NextResponse.redirect(authUrl.toString());
  response.cookies.set("dhx_oauth_pkce", `${state}:${codeVerifier}`, {
    httpOnly: true,
    secure: isProdHttps(),
    sameSite: "lax",
    path: "/api/auth/callback",
    maxAge: 600,
  });
  return response;
}
