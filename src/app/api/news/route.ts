import { NextResponse } from "next/server";
import { getSessionFromCookies, requireAdmin } from "@/lib/auth";
import { generateToken, isStaffRole } from "@/lib/security";
import { addAuditLog, mutateDb, readDb } from "@/lib/store";
import { newsCreateSchema } from "@/lib/validation";

export const dynamic = "force-dynamic";

export async function GET() {
  const db = await readDb();
  const auth = await getSessionFromCookies();
  const showAll = auth ? isStaffRole(auth.user.role) : false;
  const posts = (db.newsPosts ?? []).filter((p) => showAll || p.published);
  return NextResponse.json({ posts });
}

export async function POST(request: Request) {
  const auth = await requireAdmin(request, true);
  if (auth instanceof NextResponse) return auth;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload" }, { status: 400 });
  }

  const parsed = newsCreateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid post details." },
      { status: 400 }
    );
  }

  const d = parsed.data;
  const now = new Date().toISOString();
  const baseSlug = d.title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "")
    .slice(0, 48);

  const created = await mutateDb((db) => {
    if (!db.newsPosts) db.newsPosts = [];
    const post = {
      id: `nws-${generateToken(5)}`,
      slug: `${baseSlug}-${generateToken(2)}`,
      title: d.title,
      summary: d.summary,
      body: d.body,
      category: d.category,
      coverImage: d.coverImage || undefined,
      published: d.published,
      authorIgn: auth.user.ign,
      createdAt: now,
      updatedAt: now,
    };
    db.newsPosts.unshift(post);
    addAuditLog(
      db,
      { id: auth.user.id, ign: auth.user.ign, role: auth.user.role },
      "NEWS_CREATED",
      "NEWS",
      post.id,
      `Published news post: ${post.title}`
    );
    return post;
  });

  return NextResponse.json({ post: created }, { status: 201 });
}
