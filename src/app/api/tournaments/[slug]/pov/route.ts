import { NextResponse } from "next/server";
import { getSessionFromCookies, requireAuth } from "@/lib/auth";
import { generateToken, isStaffRole } from "@/lib/security";
import { addAuditLog, mutateDb, readDb } from "@/lib/store";
import { povSubmissionSchema } from "@/lib/validation";

export async function GET(
  _request: Request,
  context: { params: Promise<{ slug: string }> }
) {
  const { slug } = await context.params;
  const auth = await getSessionFromCookies();
  const isStaff = auth ? isStaffRole(auth.user.role) : false;
  const db = await readDb();

  // Only expose submission video links to staff or the submitting player
  const list = db.povSubmissions
    .filter((p) => p.tournamentSlug === slug)
    .map((p) => ({
      ...p,
      videoUrl: isStaff || (auth && p.submittedById === auth.user.id) ? p.videoUrl : undefined,
    }));

  return NextResponse.json({ submissions: list });
}

export async function POST(
  request: Request,
  context: { params: Promise<{ slug: string }> }
) {
  const auth = await requireAuth(request, true);
  if (auth instanceof NextResponse) return auth;

  const { slug } = await context.params;
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload" }, { status: 400 });
  }

  const parsed = povSubmissionSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid POV submission" },
      { status: 400 }
    );
  }

  const db = await readDb();
  const tournament = db.tournaments.find((t) => t.slug === slug);
  if (!tournament) {
    return NextResponse.json({ error: "Tournament not found" }, { status: 404 });
  }
  const team = db.teams.find((t) => t.id === parsed.data.teamId);
  if (!team) {
    return NextResponse.json({ error: "Squad not found" }, { status: 404 });
  }

  const submission = await mutateDb((draft) => {
    const now = new Date().toISOString();
    const record = {
      id: `pov-${generateToken(4)}`,
      tournamentSlug: slug,
      matchNumber: parsed.data.matchNumber,
      teamId: team.id,
      teamName: team.name,
      submittedById: auth.user.id,
      submittedByIgn: auth.user.ign,
      videoUrl: parsed.data.videoUrl,
      note: parsed.data.note,
      status: "PENDING" as const,
      createdAt: now,
      updatedAt: now,
    };
    draft.povSubmissions.unshift(record);
    addAuditLog(
      draft,
      { id: auth.user.id, ign: auth.user.ign, role: auth.user.role },
      "POV_SUBMITTED",
      "POV",
      record.id,
      `Submitted Match ${record.matchNumber} POV link for ${team.name}.`
    );
    return record;
  });

  return NextResponse.json({ submission }, { status: 201 });
}
