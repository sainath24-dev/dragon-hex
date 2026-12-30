import { isSupabaseBackend } from "./store";
import { createSupabaseAdminClient } from "./supabase/server";

export interface OverlayStateMap {
  visibility: Record<string, boolean>;
  replay: Record<string, number>;
}

const OVERLAY_STATE_ID = "desk_overlays";

const DEFAULT_STATE = (): OverlayStateMap => ({
  visibility: {
    overall: true,
    current: true,
    h2h: true,
    booyah: true,
    booyah_mvp: true,
  },
  replay: {},
});

const globalForOverlays = globalThis as unknown as {
  __rudraxDeskOverlays?: OverlayStateMap;
};

export function getDeskOverlayState(): OverlayStateMap {
  if (!globalForOverlays.__rudraxDeskOverlays) {
    globalForOverlays.__rudraxDeskOverlays = DEFAULT_STATE();
  }
  return globalForOverlays.__rudraxDeskOverlays;
}

export async function readDeskOverlayState(): Promise<OverlayStateMap> {
  if (!isSupabaseBackend()) return getDeskOverlayState();
  const client = createSupabaseAdminClient();
  if (!client) return getDeskOverlayState();

  const { data } = await client
    .from("app_state")
    .select("data")
    .eq("id", OVERLAY_STATE_ID)
    .maybeSingle();

  if (data?.data) {
    return data.data as OverlayStateMap;
  }
  return DEFAULT_STATE();
}

export async function updateDeskOverlayState(
  view: string,
  command: "show" | "hide" | "replay"
): Promise<OverlayStateMap> {
  const current = await readDeskOverlayState();
  const next: OverlayStateMap = {
    visibility: { ...current.visibility },
    replay: { ...current.replay },
  };
  if (command === "hide") {
    next.visibility[view] = false;
  } else {
    next.visibility[view] = true;
    if (command === "replay") {
      next.replay[view] = Date.now();
    }
  }

  globalForOverlays.__rudraxDeskOverlays = next;

  if (isSupabaseBackend()) {
    const client = createSupabaseAdminClient();
    if (client) {
      await client.from("app_state").upsert({
        id: OVERLAY_STATE_ID,
        data: next,
        version: Date.now(),
        updated_at: new Date().toISOString(),
      });
    }
  }

  return next;
}
