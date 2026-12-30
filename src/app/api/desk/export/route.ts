import { NextResponse } from "next/server";
import { requireStaff } from "@/lib/auth";
import { generateDeskCsv, getDeskDataFromGarena, parseDeskSource } from "@/lib/garena-stats";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const auth = await requireStaff();
  if (auth instanceof NextResponse) return auth;

  const { searchParams } = new URL(request.url);
  const type = searchParams.get("type") || "overall_standings";
  const source = parseDeskSource(Object.fromEntries(searchParams.entries()));

  if (source.ids.length === 0) {
    return NextResponse.json({ error: "Provide at least one match ID to export." }, { status: 400 });
  }

  try {
    const desk = await getDeskDataFromGarena(source);
    const csv = generateDeskCsv(desk, type);
    const safeType = type.replace(/[^a-z0-9_]/gi, "").slice(0, 32) || "standings";
    return new Response(`\uFEFF${csv}`, {
      status: 200,
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="dragonhex-${safeType}-${Date.now()}.csv"`,
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Export failed" },
      { status: 502 }
    );
  }
}
