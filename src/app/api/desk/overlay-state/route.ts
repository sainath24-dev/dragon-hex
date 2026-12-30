import { NextResponse } from "next/server";
import { z } from "zod";
import { requireStaff } from "@/lib/auth";
import { getDeskOverlayState } from "@/lib/overlay-state";

const controlSchema = z.object({
  view: z.enum(["overall", "current", "h2h", "booyah", "booyah_mvp"]),
  command: z.enum(["show", "hide", "replay"]),
});

export async function GET() {
  return NextResponse.json(getDeskOverlayState());
}

export async function POST(request: Request) {
  const auth = await requireStaff(request, true);
  if (auth instanceof NextResponse) return auth;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload" }, { status: 400 });
  }
  const parsed = controlSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid overlay command" }, { status: 400 });
  }

  const state = getDeskOverlayState();
  if (parsed.data.command === "hide") {
    state.visibility[parsed.data.view] = false;
  } else {
    state.visibility[parsed.data.view] = true;
    if (parsed.data.command === "replay") {
      state.replay[parsed.data.view] = Date.now();
    }
  }
  return NextResponse.json(state);
}
