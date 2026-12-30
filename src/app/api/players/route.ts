import { NextResponse } from "next/server";
import { getSessionFromCookies } from "@/lib/auth";
import { isAdminRole, sanitizeUserPublic } from "@/lib/security";
import { readDb } from "@/lib/store";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const roleFilter = searchParams.get("role");
  const lftOnly = searchParams.get("lft") === "true";
  const q = (searchParams.get("q") || "").trim().toLowerCase();

  const auth = await getSessionFromCookies();
  const isAdmin = auth ? isAdminRole(auth.user.role) : false;

  const db = await readDb();
  let list = db.users;

  // Hide staff-only non-competitive accounts from public directory
  if (!isAdmin) {
    list = list.filter((u) => !u.banned && (u.role === "PLAYER" || u.role === "CAPTAIN"));
  }
  if (roleFilter && roleFilter !== "ALL") {
    list = list.filter((u) => u.inGameRole === roleFilter);
  }
  if (lftOnly) {
    list = list.filter((u) => u.lookingForTeam);
  }
  if (q) {
    list = list.filter(
      (u) =>
        u.ign.toLowerCase().includes(q) ||
        u.ffUid.includes(q) ||
        u.inGameRole.toLowerCase().includes(q)
    );
  }

  return NextResponse.json({
    players: list.map((u) => sanitizeUserPublic(u, isAdmin)),
  });
}
