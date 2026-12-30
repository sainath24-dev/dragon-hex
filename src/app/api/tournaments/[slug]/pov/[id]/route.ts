import { NextResponse } from "next/server";
import { requireStaff } from "@/lib/auth";
import { addAuditLog, mutateDb } from "@/lib/store";
import { povReviewSchema } from "@/lib/validation";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ slug: string; id: string }> }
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

  const parsed = povReviewSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid POV review payload" }, { status: 400 });
  }

  const updated = await mutateDb((db) => {
    const sub = db.povSubmissions.find((p) => p.id === id);
    if (!sub) return null;
    sub.status = parsed.data.status;
    if (parsed.data.adminNote !== undefined) sub.adminNote = parsed.data.adminNote;
    sub.updatedAt = new Date().toISOString();

    addAuditLog(
      db,
      { id: auth.user.id, ign: auth.user.ign, role: auth.user.role },
      `POV_${parsed.data.status}`,
      "POV",
      sub.id,
      `Reviewed POV ${sub.id} (${sub.teamName}) -> ${sub.status}.`
    );
    return sub;
  });

  if (!updated) return NextResponse.json({ error: "Submission not found" }, { status: 404 });
  return NextResponse.json({ submission: updated });
}
