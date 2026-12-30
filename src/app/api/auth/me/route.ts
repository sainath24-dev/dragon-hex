import { NextResponse } from "next/server";
import { getSessionFromCookies, requireAuth } from "@/lib/auth";
import { sanitizeUserPublic } from "@/lib/security";
import { mutateDb } from "@/lib/store";
import { profileUpdateSchema } from "@/lib/validation";

export async function GET() {
  const auth = await getSessionFromCookies();
  if (!auth) {
    return NextResponse.json({ user: null, csrfToken: null }, { status: 200 });
  }
  return NextResponse.json({
    user: sanitizeUserPublic(auth.user, true),
    csrfToken: auth.session.csrfToken,
  });
}

export async function PATCH(request: Request) {
  const auth = await requireAuth(request, true);
  if (auth instanceof NextResponse) return auth;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload" }, { status: 400 });
  }

  const parsed = profileUpdateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid profile update" },
      { status: 400 }
    );
  }

  const updated = await mutateDb((db) => {
    const target = db.users.find((u) => u.id === auth.user.id);
    if (!target) return null;
    if (parsed.data.fullName !== undefined) target.fullName = parsed.data.fullName;
    if (parsed.data.ign !== undefined) target.ign = parsed.data.ign;
    if (parsed.data.ffUid !== undefined) {
      target.ffUid = parsed.data.ffUid;
      target.needsProfileSetup = false;
    }
    if (parsed.data.inGameRole !== undefined) target.inGameRole = parsed.data.inGameRole;
    if (parsed.data.lookingForTeam !== undefined) target.lookingForTeam = parsed.data.lookingForTeam;
    if (parsed.data.bio !== undefined) target.bio = parsed.data.bio;
    if (parsed.data.avatarUrl !== undefined) {
      target.avatarUrl = parsed.data.avatarUrl || undefined;
    }
    if (parsed.data.device !== undefined) target.device = parsed.data.device || undefined;
    if (parsed.data.guildName !== undefined) target.guildName = parsed.data.guildName || undefined;
    if (parsed.data.city !== undefined) target.city = parsed.data.city || undefined;
    if (parsed.data.favoriteGames !== undefined) target.favoriteGames = parsed.data.favoriteGames;
    if (parsed.data.instagram !== undefined) target.instagram = parsed.data.instagram || undefined;
    if (parsed.data.youtube !== undefined) target.youtube = parsed.data.youtube || undefined;
    target.updatedAt = new Date().toISOString();
    return target;
  });

  if (!updated) {
    return NextResponse.json({ error: "User not found" }, { status: 404 });
  }
  return NextResponse.json({ user: sanitizeUserPublic(updated, true) });
}
