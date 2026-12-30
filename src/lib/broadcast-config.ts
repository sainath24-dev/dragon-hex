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
  | "ending"
  | "format"
  | "prize_pool"
  | "scoring"
  | "roster"
  | "schedule"
  | "rules";

export type BroadcastThemeKey =
  | "dark"
  | "light"
  | "ffws_fire"
  | "ffws_gold"
  | "ffic_cyber"
  | "booyah_emerald"
  | "arctic_glacier"
  | "blood_samurai"
  | "plasma_nova"
  | "toxic_reactor"
  | "royal_amethyst"
  | "desert_titan"
  | "mecha_titanium"
  | "sakura_eclipse"
  | "phantom_carbon"
  | "solar_inferno";

export interface BroadcastSceneMeta {
  key: BroadcastSceneKey;
  group: "PRE-SHOW" | "IN-MATCH" | "POST-MATCH" | "FINALS" | "BREAK";
  label: string;
  desc: string;
  extraParam?: "mins" | "casters" | "target" | "prize";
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
  {
    key: "format",
    group: "PRE-SHOW",
    label: "Tournament Format",
    desc: "4-stage progression roadmap from Open Qualifiers to Grand Finals.",
  },
  {
    key: "prize_pool",
    group: "FINALS",
    label: "Prize Pool Split",
    desc: "Total prize hero banner with placement and MVP payout breakdown.",
    extraParam: "prize",
  },
  {
    key: "scoring",
    group: "PRE-SHOW",
    label: "Point Matrix",
    desc: "Official 6+6 placement points grid, +1 kill rule, and tiebreakers.",
  },
  {
    key: "roster",
    group: "PRE-SHOW",
    label: "Lobby Roster",
    desc: "12-slot numbered drop-in team matrix with seeds and tags.",
  },
  {
    key: "schedule",
    group: "PRE-SHOW",
    label: "Match Schedule",
    desc: "Broadcast day timeline from Check-In through every map and Awards.",
  },
  {
    key: "rules",
    group: "BREAK",
    label: "Rulebook / Fair Play",
    desc: "LAN & custom room rules covering emulators, remakes, and disputes.",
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
  {
    key: "arctic_glacier",
    label: "Arctic Glacier",
    tag: "FROSTBORN",
    isLight: false,
    swatch: "linear-gradient(90deg, #0ea5e9, #38bdf8, #e0f2fe)",
    panelStyle: { backgroundColor: "rgba(6,15,28,0.95)", borderColor: "#1e4b70", color: "#f0f9ff" },
    subStyle: { backgroundColor: "#0c223b", borderColor: "#1e4b70", color: "#93c5fd" },
    headerRule: "linear-gradient(90deg, #0284c7 0%, #38bdf8 55%, #e0f2fe 100%)",
    headerBg: "linear-gradient(135deg, #082f49 0%, #0369a1 55%, #0ea5e9 100%)",
    headerText: "#f0f9ff",
    accentHex: "#38bdf8",
    accentSecondaryHex: "#bae6fd",
    dividerColor: "rgba(30,75,112,0.75)",
    mutedColor: "#93c5fd",
    highlightBg: "rgba(56,189,248,0.16)",
    badgeBg: "#38bdf8",
    badgeText: "#060f1c",
    cutlineBorder: "#7dd3fc",
    cutlineText: "#e0f2fe",
    bgImage: "/images/stage-arctic-glacier.jpg",
  },
  {
    key: "blood_samurai",
    label: "Blood Samurai",
    tag: "RONIN",
    isLight: false,
    swatch: "linear-gradient(90deg, #7f1d1d, #dc2626, #fca5a5)",
    panelStyle: { backgroundColor: "rgba(18,8,10,0.95)", borderColor: "#5c1a20", color: "#fff5f5" },
    subStyle: { backgroundColor: "#260f13", borderColor: "#5c1a20", color: "#e5a3a8" },
    headerRule: "linear-gradient(90deg, #7f1d1d 0%, #ef4444 60%, #fecaca 100%)",
    headerBg: "linear-gradient(135deg, #2b060a 0%, #88131a 55%, #dc2626 100%)",
    headerText: "#fff5f5",
    accentHex: "#ef4444",
    accentSecondaryHex: "#fca5a5",
    dividerColor: "rgba(92,26,32,0.75)",
    mutedColor: "#e5a3a8",
    highlightBg: "rgba(239,68,68,0.18)",
    badgeBg: "#ef4444",
    badgeText: "#12080a",
    cutlineBorder: "#f87171",
    cutlineText: "#fee2e2",
    bgImage: "/images/stage-blood-samurai.jpg",
  },
  {
    key: "plasma_nova",
    label: "Plasma Nova",
    tag: "OVERDRIVE",
    isLight: false,
    swatch: "linear-gradient(90deg, #7e22ce, #c026d3, #f472b6)",
    panelStyle: { backgroundColor: "rgba(14,8,28,0.95)", borderColor: "#4c1d95", color: "#faf5ff" },
    subStyle: { backgroundColor: "#1d1138", borderColor: "#4c1d95", color: "#c4b5fd" },
    headerRule: "linear-gradient(90deg, #7e22ce 0%, #d946ef 55%, #f472b6 100%)",
    headerBg: "linear-gradient(135deg, #2e1065 0%, #701a75 55%, #c026d3 100%)",
    headerText: "#faf5ff",
    accentHex: "#e879f9",
    accentSecondaryHex: "#f472b6",
    dividerColor: "rgba(76,29,149,0.75)",
    mutedColor: "#c4b5fd",
    highlightBg: "rgba(232,121,249,0.16)",
    badgeBg: "#e879f9",
    badgeText: "#0e081c",
    cutlineBorder: "#f472b6",
    cutlineText: "#fae8ff",
    bgImage: "/images/stage-plasma-nova.jpg",
  },
  {
    key: "toxic_reactor",
    label: "Toxic Reactor",
    tag: "HAZMAT",
    isLight: false,
    swatch: "linear-gradient(90deg, #3f6212, #84cc16, #d9f99d)",
    panelStyle: { backgroundColor: "rgba(11,16,10,0.95)", borderColor: "#365314", color: "#f7fee7" },
    subStyle: { backgroundColor: "#162113", borderColor: "#365314", color: "#bef264" },
    headerRule: "linear-gradient(90deg, #4d7c0f 0%, #a3e635 55%, #ecfccb 100%)",
    headerBg: "linear-gradient(135deg, #1a2e05 0%, #3f6212 56%, #65a30d 100%)",
    headerText: "#f7fee7",
    accentHex: "#a3e635",
    accentSecondaryHex: "#22c55e",
    dividerColor: "rgba(54,83,20,0.75)",
    mutedColor: "#b5cf8a",
    highlightBg: "rgba(163,230,53,0.16)",
    badgeBg: "#a3e635",
    badgeText: "#0b100a",
    cutlineBorder: "#a3e635",
    cutlineText: "#ecfccb",
    bgImage: "/images/stage-toxic-reactor.jpg",
  },
  {
    key: "royal_amethyst",
    label: "Royal Amethyst",
    tag: "SOVEREIGN",
    isLight: false,
    swatch: "linear-gradient(90deg, #581c87, #a855f7, #fde68a)",
    panelStyle: { backgroundColor: "rgba(15,10,24,0.95)", borderColor: "#4a2c6b", color: "#fdfaff" },
    subStyle: { backgroundColor: "#1f1530", borderColor: "#4a2c6b", color: "#d8b4fe" },
    headerRule: "linear-gradient(90deg, #6b21a8 0%, #a855f7 52%, #fbbf24 100%)",
    headerBg: "linear-gradient(135deg, #270e45 0%, #581c87 55%, #92400e 100%)",
    headerText: "#fef9e7",
    accentHex: "#c084fc",
    accentSecondaryHex: "#fbbf24",
    dividerColor: "rgba(74,44,107,0.75)",
    mutedColor: "#cbb2e6",
    highlightBg: "rgba(192,132,252,0.16)",
    badgeBg: "#fbbf24",
    badgeText: "#160d21",
    cutlineBorder: "#fbbf24",
    cutlineText: "#fde68a",
    bgImage: "/images/stage-royal-amethyst.jpg",
  },
  {
    key: "desert_titan",
    label: "Desert Titan",
    tag: "SANDSTORM",
    isLight: false,
    swatch: "linear-gradient(90deg, #78350f, #d97706, #fde68a)",
    panelStyle: { backgroundColor: "rgba(22,14,8,0.95)", borderColor: "#633818", color: "#fffbeb" },
    subStyle: { backgroundColor: "#2e1d10", borderColor: "#633818", color: "#f6c989" },
    headerRule: "linear-gradient(90deg, #92400e 0%, #f59e0b 55%, #fef3c7 100%)",
    headerBg: "linear-gradient(135deg, #3b1907 0%, #92400e 56%, #d97706 100%)",
    headerText: "#fffbeb",
    accentHex: "#f59e0b",
    accentSecondaryHex: "#fde68a",
    dividerColor: "rgba(99,56,24,0.75)",
    mutedColor: "#dfc19a",
    highlightBg: "rgba(245,158,11,0.18)",
    badgeBg: "#f59e0b",
    badgeText: "#160e08",
    cutlineBorder: "#fbbf24",
    cutlineText: "#fef3c7",
    bgImage: "/images/stage-desert-titan.jpg",
  },
  {
    key: "mecha_titanium",
    label: "Mecha Titanium",
    tag: "IRONCLAD",
    isLight: false,
    swatch: "linear-gradient(90deg, #475569, #94a3b8, #38bdf8)",
    panelStyle: { backgroundColor: "rgba(15,20,28,0.95)", borderColor: "#3e4e63", color: "#f8fafc" },
    subStyle: { backgroundColor: "#1b2432", borderColor: "#3e4e63", color: "#b6c5d6" },
    headerRule: "linear-gradient(90deg, #64748b 0%, #e2e8f0 50%, #38bdf8 100%)",
    headerBg: "linear-gradient(135deg, #1e293b 0%, #334155 55%, #0284c7 100%)",
    headerText: "#f8fafc",
    accentHex: "#e2e8f0",
    accentSecondaryHex: "#38bdf8",
    dividerColor: "rgba(62,78,99,0.75)",
    mutedColor: "#94a3b8",
    highlightBg: "rgba(148,163,184,0.18)",
    badgeBg: "#38bdf8",
    badgeText: "#0f141c",
    cutlineBorder: "#94a3b8",
    cutlineText: "#e2e8f0",
    bgImage: "/images/stage-mecha-titanium.jpg",
  },
  {
    key: "sakura_eclipse",
    label: "Sakura Eclipse",
    tag: "HANAMI",
    isLight: false,
    swatch: "linear-gradient(90deg, #9d174d, #f472b6, #fbcfe8)",
    panelStyle: { backgroundColor: "rgba(22,12,20,0.95)", borderColor: "#63294a", color: "#fff5f9" },
    subStyle: { backgroundColor: "#2d1828", borderColor: "#63294a", color: "#f4b6d3" },
    headerRule: "linear-gradient(90deg, #be185d 0%, #f472b6 55%, #fde2f0 100%)",
    headerBg: "linear-gradient(135deg, #3c1028 0%, #831843 56%, #db2777 100%)",
    headerText: "#fff5f9",
    accentHex: "#f472b6",
    accentSecondaryHex: "#fde68a",
    dividerColor: "rgba(99,41,74,0.75)",
    mutedColor: "#dcb0c5",
    highlightBg: "rgba(244,114,182,0.16)",
    badgeBg: "#f472b6",
    badgeText: "#160c14",
    cutlineBorder: "#f9a8d4",
    cutlineText: "#fce7f3",
    bgImage: "/images/stage-sakura-eclipse.jpg",
  },
  {
    key: "phantom_carbon",
    label: "Phantom Stealth",
    tag: "BLACK OPS",
    isLight: false,
    swatch: "linear-gradient(90deg, #18181b, #52525b, #f43f5e)",
    panelStyle: { backgroundColor: "rgba(9,9,11,0.97)", borderColor: "#3f3f46", color: "#fafafa" },
    subStyle: { backgroundColor: "#141417", borderColor: "#3f3f46", color: "#a1a1aa" },
    headerRule: "linear-gradient(90deg, #3f3f46 0%, #f43f5e 52%, #fafafa 100%)",
    headerBg: "linear-gradient(135deg, #09090b 0%, #27272a 58%, #9f1239 100%)",
    headerText: "#fafafa",
    accentHex: "#f43f5e",
    accentSecondaryHex: "#e4e4e7",
    dividerColor: "rgba(63,63,70,0.8)",
    mutedColor: "#a1a1aa",
    highlightBg: "rgba(244,63,94,0.16)",
    badgeBg: "#f43f5e",
    badgeText: "#ffffff",
    cutlineBorder: "#f43f5e",
    cutlineText: "#fecdd3",
    bgImage: "/images/stage-phantom-carbon.jpg",
  },
  {
    key: "solar_inferno",
    label: "Solar Eclipse",
    tag: "SOLARIS",
    isLight: false,
    swatch: "linear-gradient(90deg, #ea580c, #facc15, #fffbeb)",
    panelStyle: { backgroundColor: "rgba(18,12,6,0.95)", borderColor: "#5e3e12", color: "#fffdf5" },
    subStyle: { backgroundColor: "#261a0c", borderColor: "#5e3e12", color: "#f6d796" },
    headerRule: "linear-gradient(90deg, #ea580c 0%, #fbbf24 55%, #fef9c3 100%)",
    headerBg: "linear-gradient(135deg, #2e1504 0%, #9a3412 52%, #d97706 100%)",
    headerText: "#fffdf5",
    accentHex: "#facc15",
    accentSecondaryHex: "#fb923c",
    dividerColor: "rgba(94,62,18,0.75)",
    mutedColor: "#dec79c",
    highlightBg: "rgba(250,204,21,0.18)",
    badgeBg: "#facc15",
    badgeText: "#120c06",
    cutlineBorder: "#fde047",
    cutlineText: "#fef9c3",
    bgImage: "/images/stage-solar-inferno.jpg",
  },
];

export function resolveBroadcastTheme(raw: string | null | undefined): BroadcastThemeSpec {
  return BROADCAST_THEMES.find((t) => t.key === raw) ?? BROADCAST_THEMES[0];
}

export function resolveBroadcastScene(raw: string | null | undefined): BroadcastSceneKey {
  const found = BROADCAST_SCENES.find((s) => s.key === raw);
  return found ? found.key : "standings";
}
