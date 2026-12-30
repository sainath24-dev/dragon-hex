import { NextResponse } from "next/server";
import { clearAuthCookies, destroySessionByCookie, getSessionFromCookies, verifyCsrfRequest } from "@/lib/auth";

export async function POST(request: Request) {
  const auth = await getSessionFromCookies();
  if (auth) {
    const valid = await verifyCsrfRequest(request, auth.session);
    if (!valid) {
      return NextResponse.json({ error: "Invalid CSRF token" }, { status: 403 });
    }
    await destroySessionByCookie();
  }
  const response = NextResponse.json({ ok: true });
  clearAuthCookies(response);
  return response;
}
