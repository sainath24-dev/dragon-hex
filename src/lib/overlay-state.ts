export interface OverlayStateMap {
  visibility: Record<string, boolean>;
  replay: Record<string, number>;
}

const globalForOverlays = globalThis as unknown as {
  __rudraxDeskOverlays?: OverlayStateMap;
};

export function getDeskOverlayState(): OverlayStateMap {
  if (!globalForOverlays.__rudraxDeskOverlays) {
    globalForOverlays.__rudraxDeskOverlays = {
      visibility: {
        overall: true,
        current: true,
        h2h: true,
        booyah: true,
        booyah_mvp: true,
      },
      replay: {},
    };
  }
  return globalForOverlays.__rudraxDeskOverlays;
}
