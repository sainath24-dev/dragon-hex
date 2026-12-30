import { NextResponse } from "next/server";
import { getSessionFromCookies } from "@/lib/auth";
import { generateToken, getCsrfCookieName, isProdHttps } from "@/lib/security";

export async function GET() {
  const auth = await getSessionFromCookies();
  const csrfToken = auth?.session.csrfToken || generateToken(24);
  const response = NextResponse.json({ csrfToken });
  response.cookies.set(getCsrfCookieName(), csrfToken, {
    httpOnly: false,
    secure: isProdHttps(),
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24,
  });
  return response;
}
