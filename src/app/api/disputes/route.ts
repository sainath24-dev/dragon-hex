import { NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth";
import { checkRateLimit, getClientIp, tooManyRequestsResponse } from "@/lib/rate-limit";
import { generateToken, isStaffRole } from "@/lib/security";
import { addAuditLog, mutateDb, readDb } from "@/lib/store";
import { disputeCreateSchema } from "@/lib/validation";

export const dynamic = "force-dynamic";

export async function GET() {
  const auth = await requireAuth();
  if (auth instanceof NextResponse) return auth;

  const db = await readDb();
  const all = db.disputes ?? [];
  const disputes = isStaffRole(auth.user.role)
    ? all
    : all.filter((d) => d.reporterId === auth.user.id);

  return NextResponse.json({ disputes });
}

export async function POST(request: Request) {
  const rl = checkRateLimit(`dispute:${getClientIp(request)}`, 10, 15 * 60 * 1000);
  if (!rl.allowed) return tooManyRequestsResponse(rl.retryAfterSec);

  const auth = await requireAuth(request, true);
  if (auth instanceof NextResponse) return auth;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload" }, { status: 400 });
  }

  const parsed = disputeCreateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid report details." },
      { status: 400 }
    );
  }

  const now = new Date().toISOString();
  const created = await mutateDb((db) => {
    if (!db.disputes) db.disputes = [];
    const report = {
      id: `dsp-${generateToken(5)}`,
      type: parsed.data.type,
      subject: parsed.data.subject,
      eventName: parsed.data.eventName,
      reportedIgn: parsed.data.reportedIgn || undefined,
      proofUrl: parsed.data.proofUrl || undefined,
      details: parsed.data.details,
      reporterId: auth.user.id,
      reporterIgn: auth.user.ign,
      status: "OPEN" as const,
      createdAt: now,
      updatedAt: now,
    };
    db.disputes.unshift(report);
    if (db.disputes.length > 300) db.disputes.length = 300;

    addAuditLog(
      db,
      { id: auth.user.id, ign: auth.user.ign, role: auth.user.role },
      "DISPUTE_SUBMITTED",
      "DISPUTE",
      report.id,
      `${auth.user.ign} reported ${report.type}: ${report.subject}`
    );
    return report;
  });

  return NextResponse.json({ dispute: created }, { status: 201 });
}
