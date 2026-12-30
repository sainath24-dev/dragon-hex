export type BroadcastSceneKey =
  | "standings"
  | "rail"
  | "lowerthird"
  | "topbar"
  | "booyah"
  | "mvp"
  | "matchup"
  | "champion_rush"
  | "map_rotation"
  | "starting"
  | "caster"
  | "break"
  | "match_summary"
  | "podium"
  | "team_intro"
  | "stats_board"
  | "ending";

export type BroadcastThemeKey =
  | "dark"
  | "light"
  | "ffws_fire"
  | "ffws_gold"
  | "ffic_cyber"
  | "booyah_emerald";

export interface BroadcastSceneMeta {
  key: BroadcastSceneKey;
  group: "PRE-SHOW" | "IN-MATCH" | "POST-MATCH" | "FINALS" | "BREAK";
  label: string;
  desc: string;
  extraParam?: "mins" | "casters" | "target";
}

export const BROADCAST_SCENES: BroadcastSceneMeta[] = [
  {
    key: "starting",
    group: "PRE-SHOW",
    label: "Starting Soon",
    desc: "Pre-show countdown screen with map lineup and event header.",
    extraParam: "mins",
  },
  {
    key: "caster",
    group: "PRE-SHOW",
    label: "Caster Desk",
    desc: "Two transparent 16:9 camera cutouts with talent nameplates.",
    extraParam: "casters",
  },
  {
    key: "matchup",
    group: "PRE-SHOW",
    label: "Head-to-Head",
    desc: "Top 2 contenders versus card with points, Booyahs, and kills.",
  },
  {
    key: "map_rotation",
    group: "PRE-SHOW",
    label: "Map Lineup",
    desc: "Full map rotation schedule showing winners, live, and upcoming maps.",
  },
  {
    key: "topbar",
    group: "IN-MATCH",
    label: "Top Status Bug",
    desc: "Minimal top-center match bug with leader & latest live ticker.",
  },
  {
    key: "rail",
    group: "IN-MATCH",
    label: "Side-Rail Ticker",
    desc: "Slim right-side 12-team live scoreboard during gameplay.",
  },
  {
    key: "lowerthird",
    group: "IN-MATCH",
    label: "Lower-Third",
    desc: "Bottom broadcast strip with Top 3 squads and live notice.",
  },
  {
    key: "booyah",
    group: "POST-MATCH",
    label: "Booyah Winner",
    desc: "Full-width match winner celebration card with eliminations.",
  },
  {
    key: "mvp",
    group: "POST-MATCH",
    label: "Top Fraggers / MVP",
    desc: "Spotlights #1 kill leader and Top 4 aggressive squads.",
  },
  {
    key: "standings",
    group: "POST-MATCH",
    label: "Overall Standings",
    desc: "Official 12-team 6+6 LAN points table with tiebreak rules.",
  },
  {
    key: "champion_rush",
    group: "FINALS",
    label: "Champion Rush",
    desc: "Target point tracker highlighting squads on Match Point.",
    extraParam: "target",
  },
  {
    key: "break",
    group: "BREAK",
    label: "Intermission / BRB",
    desc: "Match break screen with Top 3 snapshot and next map info.",
    extraParam: "mins",
  },
  {
    key: "match_summary",
    group: "POST-MATCH",
    label: "Match Summary",
    desc: "Latest match winner, total lobby kills, and Top 6 match card.",
  },
  {
    key: "podium",
    group: "FINALS",
    label: "Top 3 Podium",
    desc: "Elevated 3-step championship podium for #1, #2, and #3 squads.",
  },
  {
    key: "team_intro",
    group: "PRE-SHOW",
    label: "Squad Walkout",
    desc: "4 vertical hype banners spotlighting top contenders before drop.",
  },
  {
    key: "stats_board",
    group: "POST-MATCH",
    label: "Stats Wall",
    desc: "AAA analytics board with hero totals and Place vs Elim bar race.",
  },
  {
    key: "ending",
    group: "BREAK",
    label: "Stream Outro / GG",
    desc: "Cinematic closing screen with champions strip and socials.",
  },
];

export interface BroadcastThemeSpec {
  key: BroadcastThemeKey;
  label: string;
  tag: string;
  isLight: boolean;
  swatch: string;
  panelStyle: {
    backgroundColor: string;
    borderColor: string;
    color: string;
  };
  subStyle: {
    backgroundColor: string;
    borderColor: string;
    color: string;
  };
  headerRule: string;
  headerBg: string;
  headerText: string;
  accentHex: string;
  accentSecondaryHex: string;
  dividerColor: string;
  mutedColor: string;
  highlightBg: string;
  badgeBg: string;
  badgeText: string;
  cutlineBorder: string;
  cutlineText: string;
  bgImage: string;
}

export const BROADCAST_THEMES: BroadcastThemeSpec[] = [
  {
    key: "dark",
    label: "DragonHex Graphite",
    tag: "DEFAULT",
    isLight: false,
    swatch: "linear-gradient(90deg, #7759c2, #e53c97, #fc6d26)",
    panelStyle: { backgroundColor: "rgba(24,23,29,0.95)", borderColor: "#45424d", color: "#fcfbfc" },
    subStyle: { backgroundColor: "#24232a", borderColor: "#45424d", color: "#a2a1a6" },
    headerRule: "linear-gradient(90deg, #7759c2 0%, #e53c97 50%, #fc6d26 100%)",
    headerBg: "linear-gradient(135deg, #2b1d3d 0%, #6d2658 55%, #b84b1e 100%)",
    headerText: "#fcfbfc",
    accentHex: "#fc6d26",
    accentSecondaryHex: "#e53c97",
    dividerColor: "rgba(69,66,77,0.75)",
    mutedColor: "#a2a1a6",
    highlightBg: "#3a3a3f",
    badgeBg: "#fcdfd2",
    badgeText: "#18171d",
    cutlineBorder: "#fc6d26",
    cutlineText: "#fcdfd2",
    bgImage: "/images/stage-dragonhex-dark.jpg",
  },
  {
    key: "light",
    label: "DragonHex Paper",
    tag: "LIGHT",
    isLight: true,
    swatch: "linear-gradient(90deg, #fcfbfc, #d1d0d3, #7759c2)",
    panelStyle: { backgroundColor: "rgba(252,251,252,0.96)", borderColor: "#d1d0d3", color: "#18171d" },
    subStyle: { backgroundColor: "#f2f1f5", borderColor: "#d1d0d3", color: "#74717a" },
    headerRule: "linear-gradient(90deg, #7759c2 0%, #e53c97 50%, #fc6d26 100%)",
    headerBg: "linear-gradient(135deg, #18171d 0%, #3a2352 60%, #7f3119 100%)",
    headerText: "#fcfbfc",
    accentHex: "#7759c2",
    accentSecondaryHex: "#fc6d26",
    dividerColor: "#e8e7eb",
    mutedColor: "#74717a",
    highlightBg: "#f2f1f5",
    badgeBg: "#18171d",
    badgeText: "#fcfbfc",
    cutlineBorder: "#7225ba",
    cutlineText: "#7225ba",
    bgImage: "/images/stage-dragonhex-paper.jpg",
  },
  {
    key: "ffws_fire",
    label: "FFWS Fire",
    tag: "BURN BRIGHT",
    isLight: false,
    swatch: "linear-gradient(90deg, #ff1e2d, #ff6a00, #ffd54f)",
    panelStyle: { backgroundColor: "rgba(13,10,12,0.95)", borderColor: "#54221c", color: "#ffffff" },
    subStyle: { backgroundColor: "#1b1214", borderColor: "#54221c", color: "#d6b8b0" },
    headerRule: "linear-gradient(90deg, #ff1e2d 0%, #ff6a00 55%, #ffd54f 100%)",
    headerBg: "linear-gradient(135deg, #4b070e 0%, #a51c0c 52%, #d85a00 100%)",
    headerText: "#ffffff",
    accentHex: "#ff6a00",
    accentSecondaryHex: "#ffd54f",
    dividerColor: "rgba(120,42,30,0.65)",
    mutedColor: "#d6b8b0",
    highlightBg: "rgba(255,106,0,0.18)",
    badgeBg: "#ff6a00",
    badgeText: "#0d0a0c",
    cutlineBorder: "#ffd54f",
    cutlineText: "#ffd54f",
    bgImage: "/images/stage-ffws-fire.jpg",
  },
  {
    key: "ffws_gold",
    label: "FFWS Championship Gold",
    tag: "FINALS",
    isLight: false,
    swatch: "linear-gradient(90deg, #8b6914, #d4af37, #ffe082)",
    panelStyle: { backgroundColor: "rgba(11,12,18,0.96)", borderColor: "#5c4a1d", color: "#fcfaf2" },
    subStyle: { backgroundColor: "#161722", borderColor: "#5c4a1d", color: "#cfc39d" },
    headerRule: "linear-gradient(90deg, #8b6914 0%, #d4af37 50%, #ffe082 100%)",
    headerBg: "linear-gradient(135deg, #1b170b 0%, #5c4512 58%, #9f791e 100%)",
    headerText: "#fff7db",
    accentHex: "#ffd54f",
    accentSecondaryHex: "#d4af37",
    dividerColor: "rgba(120,96,36,0.65)",
    mutedColor: "#cfc39d",
    highlightBg: "rgba(212,175,55,0.18)",
    badgeBg: "#d4af37",
    badgeText: "#0b0c12",
    cutlineBorder: "#ffd54f",
    cutlineText: "#ffe082",
    bgImage: "/images/stage-ffws-gold.jpg",
  },
  {
    key: "ffic_cyber",
    label: "FFIC / SEA Cyber Cyan",
    tag: "PRO CIRCUIT",
    isLight: false,
    swatch: "linear-gradient(90deg, #00e5ff, #2979ff, #7c4dff)",
    panelStyle: { backgroundColor: "rgba(7,13,24,0.95)", borderColor: "#1d3d5c", color: "#f4fbff" },
    subStyle: { backgroundColor: "#0e1a2e", borderColor: "#1d3d5c", color: "#9ac2d9" },
    headerRule: "linear-gradient(90deg, #00e5ff 0%, #2979ff 55%, #7c4dff 100%)",
    headerBg: "linear-gradient(135deg, #041d2e 0%, #0b4172 56%, #008ca8 100%)",
    headerText: "#f4fbff",
    accentHex: "#00e5ff",
    accentSecondaryHex: "#2979ff",
    dividerColor: "rgba(29,61,92,0.75)",
    mutedColor: "#9ac2d9",
    highlightBg: "rgba(0,229,255,0.15)",
    badgeBg: "#00e5ff",
    badgeText: "#070d18",
    cutlineBorder: "#00e5ff",
    cutlineText: "#80f2ff",
    bgImage: "/images/stage-ffic-cyber.jpg",
  },
  {
    key: "booyah_emerald",
    label: "Booyah Emerald",
    tag: "CUTLINE",
    isLight: false,
    swatch: "linear-gradient(90deg, #00bfa5, #00e676, #b9f6ca)",
    panelStyle: { backgroundColor: "rgba(7,18,14,0.95)", borderColor: "#1c4a38", color: "#f3fff9" },
    subStyle: { backgroundColor: "#0e241b", borderColor: "#1c4a38", color: "#9bc9b6" },
    headerRule: "linear-gradient(90deg, #00bfa5 0%, #00e676 60%, #b9f6ca 100%)",
    headerBg: "linear-gradient(135deg, #062b1f 0%, #0c593e 58%, #008963 100%)",
    headerText: "#f3fff9",
    accentHex: "#00e676",
    accentSecondaryHex: "#00bfa5",
    dividerColor: "rgba(28,74,56,0.75)",
    mutedColor: "#9bc9b6",
    highlightBg: "rgba(0,230,118,0.14)",
    badgeBg: "#00e676",
    badgeText: "#07120e",
    cutlineBorder: "#00e676",
    cutlineText: "#b9f6ca",
    bgImage: "/images/stage-booyah-emerald.jpg",
  },
];

export function resolveBroadcastTheme(raw: string | null | undefined): BroadcastThemeSpec {
  return BROADCAST_THEMES.find((t) => t.key === raw) ?? BROADCAST_THEMES[0];
}

export function resolveBroadcastScene(raw: string | null | undefined): BroadcastSceneKey {
  const found = BROADCAST_SCENES.find((s) => s.key === raw);
  return found ? found.key : "standings";
}
