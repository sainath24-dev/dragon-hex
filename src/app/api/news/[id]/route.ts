import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { addAuditLog, mutateDb } from "@/lib/store";
import { newsUpdateSchema } from "@/lib/validation";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdmin(request, true);
  if (auth instanceof NextResponse) return auth;

  const { id } = await context.params;
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload" }, { status: 400 });
  }

  const parsed = newsUpdateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid update." },
      { status: 400 }
    );
  }

  const updated = await mutateDb((db) => {
    const post = (db.newsPosts ?? []).find((p) => p.id === id);
    if (!post) return null;
    Object.assign(post, parsed.data);
    if (parsed.data.coverImage === "") post.coverImage = undefined;
    post.updatedAt = new Date().toISOString();
    addAuditLog(
      db,
      { id: auth.user.id, ign: auth.user.ign, role: auth.user.role },
      "NEWS_UPDATED",
      "NEWS",
      post.id,
      `Updated news post: ${post.title}`
    );
    return post;
  });

  if (!updated) return NextResponse.json({ error: "Post not found." }, { status: 404 });
  return NextResponse.json({ post: updated });
}

export async function DELETE(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdmin(request, true);
  if (auth instanceof NextResponse) return auth;

  const { id } = await context.params;
  const deleted = await mutateDb((db) => {
    const list = db.newsPosts ?? [];
    const idx = list.findIndex((p) => p.id === id);
    if (idx === -1) return null;
    const [removed] = list.splice(idx, 1);
    db.newsPosts = list;
    addAuditLog(
      db,
      { id: auth.user.id, ign: auth.user.ign, role: auth.user.role },
      "NEWS_DELETED",
      "NEWS",
      removed.id,
      `Deleted news post: ${removed.title}`
    );
    return removed.id;
  });

  if (!deleted) return NextResponse.json({ error: "Post not found." }, { status: 404 });
  return NextResponse.json({ ok: true, id: deleted });
}
