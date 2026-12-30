import { NextResponse } from "next/server";
import { verifyCsrfRequest } from "@/lib/auth";
import { checkRateLimit, getClientIp, tooManyRequestsResponse } from "@/lib/rate-limit";
import { sha256Hex } from "@/lib/security";
import { addAuditLog, mutateDb } from "@/lib/store";
import { verifyEmailSchema } from "@/lib/validation";

export async function POST(request: Request) {
  const rl = checkRateLimit(`verify-email:${getClientIp(request)}`, 15, 15 * 60 * 1000);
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

  const parsed = verifyEmailSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid verification token" },
      { status: 400 }
    );
  }

  const tokenHash = sha256Hex(parsed.data.token);
  const now = Date.now();

  const result = await mutateDb((db) => {
    db.authTokens = db.authTokens || [];
    const tokenRow = db.authTokens.find(
      (t) => t.tokenHash === tokenHash && t.purpose === "EMAIL_VERIFY"
    );
    if (!tokenRow || tokenRow.usedAt || now > tokenRow.expiresAt) {
      return { ok: false as const, error: "This verification link is invalid or has expired." };
    }

    const user = db.users.find((u) => u.id === tokenRow.userId);
    if (!user) {
      return { ok: false as const, error: "Account not found." };
    }

    user.emailVerified = true;
    user.updatedAt = new Date(now).toISOString();
    tokenRow.usedAt = new Date(now).toISOString();

    addAuditLog(
      db,
      { id: user.id, ign: user.ign, role: user.role },
      "EMAIL_VERIFIED",
      "USER",
      user.id,
      `Email verified for ${user.ign}.`
    );
    return { ok: true as const, ign: user.ign };
  });

  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: 400 });
  }
  return NextResponse.json({ ok: true, ign: result.ign });
}
