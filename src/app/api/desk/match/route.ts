import { NextResponse } from "next/server";
import { requireStaff } from "@/lib/auth";
import { getDeskDataFromGarena, parseDeskSource } from "@/lib/garena-stats";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const auth = await requireStaff();
  if (auth instanceof NextResponse) return auth;

  const { searchParams } = new URL(request.url);
  const id = (searchParams.get("id") || "").trim();
  if (!/^\d{10,25}$/.test(id)) {
    return NextResponse.json(
      { error: "Enter a valid numeric Free Fire Match ID (10–25 digits)." },
      { status: 400 }
    );
  }

  try {
    const data = await getDeskDataFromGarena(parseDeskSource({ ids: id, selected: id }));
    return NextResponse.json(data);
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Could not load match details." },
      { status: 502 }
    );
  }
}
