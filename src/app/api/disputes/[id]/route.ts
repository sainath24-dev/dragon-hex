import { NextResponse } from "next/server";
import { requireStaff } from "@/lib/auth";
import { addAuditLog, mutateDb } from "@/lib/store";
import { disputeUpdateSchema } from "@/lib/validation";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireStaff(request, true);
  if (auth instanceof NextResponse) return auth;

  const { id } = await context.params;
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload" }, { status: 400 });
  }

  const parsed = disputeUpdateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid update payload." }, { status: 400 });
  }

  const updated = await mutateDb((db) => {
    const item = (db.disputes ?? []).find((d) => d.id === id);
    if (!item) return null;
    item.status = parsed.data.status;
    if (parsed.data.adminNote !== undefined) {
      item.adminNote = parsed.data.adminNote;
    }
    item.updatedAt = new Date().toISOString();

    addAuditLog(
      db,
      { id: auth.user.id, ign: auth.user.ign, role: auth.user.role },
      "DISPUTE_UPDATED",
      "DISPUTE",
      item.id,
      `Marked report "${item.subject}" as ${item.status}.`
    );
    return item;
  });

  if (!updated) {
    return NextResponse.json({ error: "Report not found." }, { status: 404 });
  }
  return NextResponse.json({ dispute: updated });
}
