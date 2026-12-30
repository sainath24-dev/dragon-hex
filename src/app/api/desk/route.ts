import { NextResponse } from "next/server";
import { requireStaff } from "@/lib/auth";
import { getDeskDataFromGarena, parseDeskSource, verifyOverlayToken } from "@/lib/garena-stats";
import { readDeskOverlayState } from "@/lib/overlay-state";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const rawParams = Object.fromEntries(searchParams.entries());
  const source = parseDeskSource(rawParams);
  const overlayToken = searchParams.get("overlay_token");

  // Allow frameless OBS/vMix overlays via HMAC-signed token bound to exact match IDs
  const validOverlay =
    Boolean(overlayToken) &&
    verifyOverlayToken(overlayToken, source.ids, source.selected);

  if (!validOverlay) {
    const auth = await requireStaff();
    if (auth instanceof NextResponse) return auth;
  }

  try {
    const [desk, overlayState] = await Promise.all([
      getDeskDataFromGarena(source),
      readDeskOverlayState(),
    ]);
    return NextResponse.json({
      ...desk,
      overlays: overlayState.visibility,
      replay: overlayState.replay,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to fetch match statistics" },
      { status: 502 }
    );
  }
}
