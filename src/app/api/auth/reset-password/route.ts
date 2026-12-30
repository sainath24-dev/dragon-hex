import { NextResponse } from "next/server";
import { verifyCsrfRequest } from "@/lib/auth";
import { checkRateLimit, getClientIp, tooManyRequestsResponse } from "@/lib/rate-limit";
import { hashPassword, sha256Hex } from "@/lib/security";
import { addAuditLog, mutateDb } from "@/lib/store";
import { resetPasswordSchema } from "@/lib/validation";

export async function POST(request: Request) {
  const rl = checkRateLimit(`reset-pw:${getClientIp(request)}`, 10, 15 * 60 * 1000);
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

  const parsed = resetPasswordSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid reset request" },
      { status: 400 }
    );
  }

  const tokenHash = sha256Hex(parsed.data.token);
  const now = Date.now();

  const result = await mutateDb((db) => {
    db.authTokens = db.authTokens || [];
    const tokenRow = db.authTokens.find(
      (t) => t.tokenHash === tokenHash && t.purpose === "PASSWORD_RESET"
    );
    if (!tokenRow || tokenRow.usedAt || now > tokenRow.expiresAt) {
      return { ok: false as const, error: "This reset link is invalid or has expired." };
    }

    const user = db.users.find((u) => u.id === tokenRow.userId);
    if (!user || user.banned) {
      return { ok: false as const, error: "Account unavailable." };
    }

    user.passwordHash = hashPassword(parsed.data.password);
    user.updatedAt = new Date(now).toISOString();
    tokenRow.usedAt = new Date(now).toISOString();

    // Revoke all active sessions so stolen cookies cannot persist after password reset
    db.sessions = db.sessions.filter((s) => s.userId !== user.id);

    addAuditLog(
      db,
      { id: user.id, ign: user.ign, role: user.role },
      "PASSWORD_RESET",
      "USER",
      user.id,
      `Password reset completed for ${user.ign}. All sessions revoked.`
    );
    return { ok: true as const };
  });

  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: 400 });
  }
  return NextResponse.json({ ok: true, message: "Password updated. You can now sign in." });
}
