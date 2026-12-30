import crypto from "crypto";
import { getSessionSecret, timingSafeEqualStr } from "./security";

const GARENA_API_URL = "https://matchstats.freefireindiamobile.com/api/match_stats/match_data";

export const GARENA_MAP_NAMES: Record<number, string> = {
  1: "Bermuda",
  2: "Purgatory",
  3: "Kalahari",
  4: "Alpine",
  5: "NexTerra",
  6: "Solaria",
};

export interface GarenaSkill {
  name: string;
  skill: string;
  pick_times?: number;
  pick_rate?: number;
  time?: number | null;
  info?: string;
}

export interface GarenaWeaponStat {
  name: string;
  kills: number;
  damage: number;
  headshots: number;
  accuracy: string;
}

export interface GarenaPlayerView {
  id: string;
  player_id: string;
  player_name: string;
  team_name: string;
  matches_played: number;
  kills: number;
  eliminations: number;
  damage: number;
  assists: number;
  headshots: number;
  knock_down: number;
  revival_members: number;
  survival_time: number;
  kill_share: number;
  custom_mvp_score: number;
  active: GarenaSkill[];
  passive: GarenaSkill[];
  pet: GarenaSkill[];
  loadout: GarenaSkill[];
  top_gun: GarenaWeaponStat | null;
  weapons: GarenaWeaponStat[];
}

export interface GarenaTeamView {
  key: string;
  team_name: string;
  matches_played: number;
  rank: number;
  position: number;
  wins: number;
  booyah: number;
  placement_points: number;
  elimination_points: number;
  eliminations: number;
  kills: number;
  total_points: number;
  damage: number;
  assists: number;
  knock_down: number;
  revival_members: number;
  medkit_use: number;
  icewall_use: number;
  grenade_damage: number;
  eligible: boolean;
  champion: boolean;
  active: GarenaSkill[];
  passive: GarenaSkill[];
  pet: GarenaSkill[];
  loadout: GarenaSkill[];
  players: GarenaPlayerView[];
}

export interface DeskSource {
  ids: string[];
  maps: Record<string, string>;
  selected: string | null;
  title: string;
  organizer: string;
  threshold: number;
}

export interface DeskData {
  title: string;
  organizer: string;
  threshold: number;
  ids: string[];
  maps: Record<string, string>;
  mapNames: string[];
  missing: string[];
  matches: {
    id: string;
    number: number;
    map: string;
    name: string;
    syncedAt: string;
    teams: number;
    players: number;
  }[];
  selectedMatchId: string | null;
  overall: {
    position: number;
    key: string;
    team_name: string;
    matches_played: number;
    wins: number;
    placement_points: number;
    elimination_points: number;
    eliminations: number;
    total_points: number;
    damage: number;
    last_rank: number;
    eligible: boolean;
    champion: boolean;
  }[];
  standings: DeskData["overall"];
  current: GarenaTeamView[];
  currentMvp: {
    position: number;
    player_id: string;
    player_name: string;
    team_name: string;
    matches_played: number;
    eliminations: number;
    damage: number;
    assists: number;
    headshots: number;
    kill_share: number;
    top_gun: GarenaWeaponStat | null;
  }[];
  mvp: DeskData["currentMvp"];
  h2h: {
    match_number: number | "Overall";
    teams: {
      team_name: string;
      eliminations: number;
      overall: { position: number; wins: number; eliminations: number };
    }[];
  } | null;
  booyah: {
    match_number: number | "Overall";
    match_id: string | null;
    syncedAt: string;
    winner: GarenaTeamView | null;
    teams: GarenaTeamView[];
    fraggers: GarenaPlayerView[];
    summary: {
      kills: number;
      damage: number;
      knock_down: number;
      assists: number;
      revival_members: number;
      headshots: number;
      grenade_use: number;
      grenade_damage: number;
      grenade_kills: number;
      icewall_use: number;
      medkit_use: number;
      icewall_destroyed_times: number;
      longest_kill: { distance: number; team_name: string };
      most_damage: { damage: number; player_name: string; team_name: string };
      top_weapon: { name: string; kills: number; damage: number } | null;
    };
    stories: {
      source_field: string;
      title: string;
      player_name: string;
      team_name: string;
      value: number;
      unit: string;
    }[];
    arsenal: { name: string; kills: number; damage: number }[];
  } | null;
  overlayToken: string;
  linkQuery: string;
}

export function sanitizeMatchIds(input: string[] | string | undefined): string[] {
  const raw = Array.isArray(input) ? input : String(input || "").split(/[\s,;]+/);
  return [...new Set(raw.map((id) => String(id).trim()).filter((id) => /^\d{10,25}$/.test(id)))].slice(
    0,
    30
  );
}

export function parseDeskSource(params: Record<string, string | undefined>): DeskSource {
  const ids = sanitizeMatchIds(params.ids);
  const mapValues = Object.values(GARENA_MAP_NAMES);
  const maps: Record<string, string> = {};
  if (params.maps) {
    for (const pair of params.maps.split(",")) {
      const [id, map] = pair.split(":");
      if (id && map && ids.includes(id) && mapValues.includes(map)) {
        maps[id] = map;
      }
    }
  }
  const rawSelected = String(params.selected || params.match || "").trim();
  const selected = ids.length
    ? rawSelected === "all" || ids.includes(rawSelected)
      ? rawSelected
      : "all"
    : null;
  const threshold = Number(params.threshold);
  return {
    ids,
    maps,
    selected,
    title: String(params.title || "").trim().slice(0, 100) || "DragonHex Broadcast Desk",
    organizer: String(params.organizer || params.org || "").trim().slice(0, 40),
    threshold: Number.isFinite(threshold) && threshold > 0 ? Math.min(500, threshold) : 110,
  };
}

function getOverlaySecret(): string {
  return process.env.OVERLAY_TOKEN || getSessionSecret();
}

export function computeOverlayToken(ids: string[], selected: string | null): string {
  return crypto
    .createHmac("sha256", getOverlaySecret())
    .update(`overlay:${ids.join(",")}|${selected || "all"}`, "utf8")
    .digest("hex")
    .slice(0, 32);
}

export function verifyOverlayToken(
  token: string | null,
  ids: string[],
  selected: string | null
): boolean {
  if (!token || ids.length === 0) return false;
  const expected = computeOverlayToken(ids, selected);
  return timingSafeEqualStr(token, expected);
}

type RawRecord = Record<string, unknown>;

export async function fetchFromGarena(matchIds: string[]): Promise<{
  match_info?: RawRecord[];
  team_stats?: RawRecord[];
  total_stats?: RawRecord[];
}> {
  const cleanIds = sanitizeMatchIds(matchIds);
  if (cleanIds.length === 0) {
    throw new Error("Provide at least one numeric Free Fire match ID (10–25 digits).");
  }

  let json: { code?: number; msg?: string; data?: RawRecord } | null = null;
  for (let attempt = 1; ; attempt++) {
    let res: Response;
    try {
      res = await fetch(GARENA_API_URL, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json, text/plain, */*",
        },
        body: JSON.stringify({ match_ids: cleanIds, single_match_id: [] }),
        signal: AbortSignal.timeout(7000),
        cache: "no-store",
      });
    } catch {
      if (attempt < 2) continue;
      throw new Error("Could not reach Garena match stats server. Retry in a moment.");
    }

    if (!res.ok) {
      throw new Error(`Garena stats server returned HTTP ${res.status}.`);
    }
    json = (await res.json().catch(() => null)) as { code?: number; msg?: string; data?: RawRecord } | null;
    if (json?.msg === "TOAST_SERVER_BUSY" && attempt < 2) {
      await new Promise((r) => setTimeout(r, 900));
      continue;
    }
    break;
  }

  if (!json || json.code !== 0 || !json.data) {
    throw new Error(
      json?.msg === "TOAST_SERVER_BUSY"
        ? "Garena stats server is busy. Please retry in a few seconds."
        : json?.msg || "Match data not found on Garena server."
    );
  }
  return json.data as {
    match_info?: RawRecord[];
    team_stats?: RawRecord[];
    total_stats?: RawRecord[];
  };
}

function asArray(val: unknown): RawRecord[] {
  return Array.isArray(val) ? (val as RawRecord[]) : [];
}

function asNum(val: unknown): number {
  const n = Number(val);
  return Number.isFinite(n) ? n : 0;
}

function asSkills(val: unknown): GarenaSkill[] {
  return asArray(val).map((s) => ({
    name: String(s.name || ""),
    skill: String(s.skill || ""),
    pick_times: asNum(s.pick_times),
    pick_rate: asNum(s.pick_rate),
    time: s.time !== undefined && s.time !== null ? asNum(s.time) : null,
    info: String(s.info || ""),
  }));
}

function mergeArrayByKey(into: RawRecord[], incoming: RawRecord[], keyOf: (r: RawRecord) => string): RawRecord[] {
  const map = new Map<string, RawRecord>(into.map((r) => [keyOf(r), { ...r }]));
  for (const row of incoming) {
    const k = keyOf(row);
    const existing = map.get(k);
    if (!existing) {
      map.set(k, { ...row });
      continue;
    }
    for (const [fk, fv] of Object.entries(row)) {
      if (typeof fv === "number" && !["pick_rate", "max_kill_distance"].includes(fk)) {
        existing[fk] = asNum(existing[fk]) + fv;
      }
    }
    if ("on_target" in existing) existing.on_target = "—";
  }
  return Array.from(map.values());
}

function mergeTeamStats(teamStatsByMatch: RawRecord[]): RawRecord[] {
  const skillKeys = ["active_skills", "passive_skills", "pet_skills", "loadout_skills"];
  const skillKey = (s: RawRecord) => `${String(s.name)}|${String(s.skill)}`;
  const teams = new Map<string, { base: RawRecord; players: Map<string, RawRecord> }>();

  for (const match of teamStatsByMatch) {
    const rows = asArray(match.team_stats);
    const hasBooyah = rows.some((t) => asNum(t.booyah) > 0);
    for (const t of rows) {
      const name = String(t.team_name || "Team");
      const key = name.toLowerCase();
      let entry = teams.get(key);
      if (!entry) {
        entry = {
          base: { team_name: name, booyah: 0, matches_played: 0, max_kill_distance: 0 },
          players: new Map(),
        };
        teams.set(key, entry);
      }
      entry.base.matches_played = asNum(entry.base.matches_played) + 1;
      entry.base.booyah =
        asNum(entry.base.booyah) + (hasBooyah ? asNum(t.booyah) : asNum(t.match_rank) === 1 ? 1 : 0);
      entry.base.max_kill_distance = Math.max(
        asNum(entry.base.max_kill_distance),
        asNum(t.max_kill_distance)
      );

      for (const [k, v] of Object.entries(t)) {
        if (typeof v === "number" && !["booyah", "match_rank", "max_kill_distance"].includes(k)) {
          entry.base[k] = asNum(entry.base[k]) + v;
        }
      }
      for (const sk of skillKeys) {
        entry.base[sk] = mergeArrayByKey(asArray(entry.base[sk]), asArray(t[sk]), skillKey);
      }
      for (const p of asArray(t.player_data)) {
        const pid = String(p.player_id || p.player_name || "unknown");
        const existingP = entry.players.get(pid) || {
          player_id: pid,
          player_name: String(p.player_name || `Player_${pid}`),
          matches_played: 0,
        };
        existingP.matches_played = asNum(existingP.matches_played) + 1;
        for (const [k, v] of Object.entries(p)) {
          if (typeof v === "number" && k !== "player_id") {
            existingP[k] = asNum(existingP[k]) + v;
          }
        }
        existingP.weapon = mergeArrayByKey(
          asArray(existingP.weapon),
          asArray(p.weapon),
          (w) => String(w.weapon || "")
        );
        for (const sk of skillKeys) {
          existingP[sk] = mergeArrayByKey(asArray(existingP[sk]), asArray(p[sk]), skillKey);
        }
        entry.players.set(pid, existingP);
      }
    }
  }

  return Array.from(teams.values())
    .map(({ base, players }) => ({ ...base, player_data: Array.from(players.values()) }) as RawRecord)
    .sort(
      (a, b) =>
        asNum(b.total_score) - asNum(a.total_score) ||
        asNum(b.booyah) - asNum(a.booyah) ||
        asNum(b.survival_score) - asNum(a.survival_score) ||
        asNum(b.kills) - asNum(a.kills)
    )
    .map((team, idx) => ({ ...team, match_rank: idx + 1 }));
}

function mapWeapons(rawWeapons: unknown): { topGun: GarenaWeaponStat | null; weapons: GarenaWeaponStat[] } {
  const valid = asArray(rawWeapons)
    .filter((w) => !String(w.weapon || "").endsWith("-SUM"))
    .map((w) => ({
      name: String(w.weapon || "Weapon"),
      kills: asNum(w.kills),
      damage: asNum(w.damage),
      headshots: asNum(w.headshots),
      accuracy: String(w.on_target || "0.00%"),
    }))
    .filter((w) => w.kills > 0 || w.damage > 0)
    .sort((a, b) => b.kills - a.kills || b.damage - a.damage);
  return { topGun: valid[0] || null, weapons: valid };
}

export async function getDeskDataFromGarena(source: DeskSource): Promise<DeskData> {
  if (source.ids.length === 0) {
    return {
      title: source.title,
      organizer: source.organizer,
      threshold: source.threshold,
      ids: [],
      maps: {},
      mapNames: Object.values(GARENA_MAP_NAMES),
      missing: [],
      matches: [],
      selectedMatchId: null,
      overall: [],
      standings: [],
      current: [],
      currentMvp: [],
      mvp: [],
      h2h: null,
      booyah: null,
      overlayToken: "",
      linkQuery: "",
    };
  }

  const data = await fetchFromGarena(source.ids);
  const rawTotalStats = asArray(data.total_stats);
  const matchInfoList = asArray(data.match_info);
  const teamStatsByMatch = asArray(data.team_stats);

  const mapValues = Object.values(GARENA_MAP_NAMES);
  const matches = matchInfoList.map((m, idx) => {
    const id = String(m.match_id || "");
    const rawName = String(m.match_name || "").trim();
    const mapped =
      source.maps[id] ||
      GARENA_MAP_NAMES[asNum(m.form)] ||
      mapValues.find((v) => v.toLowerCase() === rawName.toLowerCase()) ||
      "Map";
    return {
      id,
      number: idx + 1,
      map: mapped,
      name: rawName && rawName.toLowerCase() !== mapped.toLowerCase() ? `${rawName} · ${mapped}` : mapped,
      syncedAt: new Date().toISOString(),
      teams: asNum(m.number_of_team) || 12,
      players: asNum(m.number_of_player) || 48,
    };
  });

  if (matches.length === 0) {
    throw new Error("Garena returned no match records for the provided Match ID(s).");
  }

  const isAll = !source.selected || source.selected === "all" || !matches.some((m) => m.id === source.selected);
  const selMatchId = isAll ? "all" : source.selected;
  const selIdx = matches.findIndex((m) => m.id === selMatchId);
  const matchNumber: number | "Overall" = isAll ? "Overall" : selIdx >= 0 ? selIdx + 1 : 1;

  // 01 Overall Standings + Champion Rush
  const overall = rawTotalStats
    .map((t) => {
      const name = String(t.team_name || "Team");
      const mIds = Array.isArray(t.match_ids) ? t.match_ids.length : matches.length;
      const pts = asNum(t.total_score);
      return {
        position: 0,
        key: `name:${name.toLowerCase()}`,
        team_name: name,
        matches_played: mIds,
        wins: asNum(t.booyah),
        placement_points: asNum(t.survival_score),
        elimination_points: asNum(t.kills),
        eliminations: asNum(t.kills),
        total_points: pts,
        damage: asNum(t.damage),
        last_rank: asNum(t.match_rank) || 1,
        eligible: pts >= source.threshold,
        champion: false,
      };
    })
    .sort(
      (a, b) =>
        b.total_points - a.total_points ||
        b.wins - a.wins ||
        b.placement_points - a.placement_points ||
        b.eliminations - a.eliminations ||
        b.damage - a.damage
    )
    .map((t, i) => ({ ...t, position: i + 1 }));

  const startOf = (id: string) =>
    asNum(matchInfoList.find((m) => String(m.match_id) === id)?.start_time);
  const running = new Map<string, number>();
  for (const m of [...teamStatsByMatch].sort((a, b) => startOf(String(a.match_id)) - startOf(String(b.match_id)))) {
    const rows = asArray(m.team_stats);
    const hasBooyah = rows.some((r) => asNum(r.booyah) > 0);
    const winner = rows.find((r) => (hasBooyah ? asNum(r.booyah) > 0 : asNum(r.match_rank) === 1));
    if (winner) {
      const wk = `name:${String(winner.team_name || "").toLowerCase()}`;
      if ((running.get(wk) || 0) >= source.threshold) {
        const champ = overall.find((o) => o.key === wk);
        if (champ) champ.champion = true;
        break;
      }
    }
    for (const r of rows) {
      const rk = `name:${String(r.team_name || "").toLowerCase()}`;
      running.set(rk, (running.get(rk) || 0) + asNum(r.total_score));
    }
  }

  // 02 Current Match (or merged overall breakdown)
  const currentMatchObj =
    teamStatsByMatch.find((item) => String(item.match_id) === selMatchId) || teamStatsByMatch[0] || {};
  const rawCurrentTeams = isAll ? mergeTeamStats(teamStatsByMatch) : asArray(currentMatchObj.team_stats);
  const hasBooyahRow = rawCurrentTeams.some((x) => asNum(x.booyah) > 0);

  const current: GarenaTeamView[] = rawCurrentTeams
    .map((t) => {
      const teamName = String(t.team_name || "Team");
      const teamKills = asNum(t.kills);
      const players: GarenaPlayerView[] = asArray(t.player_data).map((p) => {
        const { topGun, weapons } = mapWeapons(p.weapon);
        const kills = asNum(p.kills);
        const damage = asNum(p.damage);
        const assists = asNum(p.assists);
        const revives = asNum(p.revival_members) || asNum(p.rescue_members);
        const pid = String(p.player_id || p.player_name || "unknown");
        return {
          id: pid,
          player_id: pid,
          player_name: String(p.player_name || `Player_${pid}`),
          team_name: teamName,
          matches_played: asNum(p.matches_played) || 1,
          kills,
          eliminations: kills,
          damage,
          assists,
          headshots: asNum(p.headshots),
          knock_down: asNum(p.knock_down),
          revival_members: revives,
          survival_time: asNum(p.survival_time),
          kill_share: teamKills > 0 ? Math.round((kills / teamKills) * 100) : 0,
          custom_mvp_score: Number((kills * 4 + damage / 500 + assists * 1.5 + revives * 2).toFixed(2)),
          active: asSkills(p.active_skills),
          passive: asSkills(p.passive_skills),
          pet: asSkills(p.pet_skills),
          loadout: asSkills(p.loadout_skills),
          top_gun: topGun,
          weapons,
        };
      });

      const wins = hasBooyahRow ? asNum(t.booyah) : asNum(t.match_rank) === 1 ? 1 : 0;
      const key = `name:${teamName.toLowerCase()}`;
      const matchOv = overall.find((o) => o.key === key);
      return {
        key,
        team_name: teamName,
        matches_played: asNum(t.matches_played) || 1,
        rank: asNum(t.match_rank),
        position: asNum(t.match_rank),
        wins,
        booyah: wins,
        placement_points: asNum(t.survival_score),
        elimination_points: teamKills,
        eliminations: teamKills,
        kills: teamKills,
        total_points: asNum(t.total_score),
        damage: asNum(t.damage),
        assists: asNum(t.rescue_members),
        knock_down: players.reduce((acc, p) => acc + p.knock_down, 0),
        revival_members: asNum(t.rescue_members) || asNum(t.revival),
        medkit_use: asNum(t.medkit_use),
        icewall_use: asNum(t.icewall_use),
        grenade_damage: asNum(t.grenade_damage),
        eligible: Boolean(matchOv?.eligible),
        champion: Boolean(matchOv?.champion),
        active: asSkills(t.active_skills),
        passive: asSkills(t.passive_skills),
        pet: asSkills(t.pet_skills),
        loadout: asSkills(t.loadout_skills),
        players,
      };
    })
    .sort((a, b) => a.position - b.position);

  // 03 MVP (current match + overall)
  const currentMvp = current
    .flatMap((t) => t.players)
    .sort((a, b) => b.eliminations - a.eliminations || b.damage - a.damage)
    .map((p, i) => ({
      position: i + 1,
      player_id: p.id,
      player_name: p.player_name,
      team_name: p.team_name,
      matches_played: p.matches_played,
      eliminations: p.eliminations,
      damage: p.damage,
      assists: p.assists,
      headshots: p.headshots,
      kill_share: p.kill_share,
      top_gun: p.top_gun,
    }));

  const overallPlayerMap = new Map<string, DeskData["currentMvp"][number]>();
  for (const t of rawTotalStats) {
    const teamName = String(t.team_name || "Team");
    const teamKills = asNum(t.kills);
    const mCount = Array.isArray(t.match_ids) ? t.match_ids.length : matches.length;
    for (const p of asArray(t.player_data)) {
      const { topGun } = mapWeapons(p.weapon);
      const pid = String(p.player_id || p.player_name || "unknown");
      const kills = asNum(p.kills);
      overallPlayerMap.set(pid, {
        position: 0,
        player_id: pid,
        player_name: String(p.player_name || `Player_${pid}`),
        team_name: teamName,
        matches_played: mCount,
        eliminations: kills,
        damage: asNum(p.damage),
        assists: asNum(p.assists),
        headshots: asNum(p.headshots),
        kill_share: teamKills > 0 ? Math.round((kills / teamKills) * 100) : 0,
        top_gun: topGun,
      });
    }
  }
  const mvp = Array.from(overallPlayerMap.values())
    .sort((a, b) => b.eliminations - a.eliminations || b.damage - a.damage)
    .map((p, i) => ({ ...p, position: i + 1 }));

  // 04 Head to Head
  const byElims = [...current].sort(
    (a, b) => b.eliminations - a.eliminations || a.team_name.localeCompare(b.team_name)
  );
  const h2h =
    byElims.length >= 2
      ? {
          match_number: matchNumber,
          teams: byElims.slice(0, 2).map((tm) => {
            const ov = overall.find((o) => o.key === tm.key);
            return {
              team_name: tm.team_name,
              eliminations: tm.eliminations,
              overall: {
                position: ov?.position || 1,
                wins: ov?.wins || 0,
                eliminations: ov?.eliminations || tm.eliminations,
              },
            };
          }),
        }
      : null;

  // 05 BOOYAH Stats & Arsenal
  const grenadeTotals: Record<string, number> = {};
  if (isAll) {
    for (const mi of matchInfoList) {
      const gs = (mi.grenade_stats || {}) as RawRecord;
      for (const [k, v] of Object.entries(gs)) {
        grenadeTotals[k] = (grenadeTotals[k] || 0) + asNum(v);
      }
    }
  }
  const activeMi = matchInfoList.find((m) => String(m.match_id) === selMatchId) || matchInfoList[0] || {};
  const gStats = isAll ? grenadeTotals : ((activeMi.grenade_stats || {}) as RawRecord);

  const winner = isAll
    ? [...current].sort((a, b) => b.booyah - a.booyah || a.position - b.position)[0] || null
    : current.find((t) => t.booyah > 0) || current[0] || null;

  const fraggers = current
    .flatMap((t) => t.players)
    .sort((a, b) => b.kills - a.kills || b.damage - a.damage);

  const weaponMap = new Map<string, { name: string; kills: number; damage: number }>();
  for (const p of fraggers) {
    for (const w of p.weapons) {
      const cur = weaponMap.get(w.name) || { name: w.name, kills: 0, damage: 0 };
      cur.kills += w.kills;
      cur.damage += w.damage;
      weaponMap.set(w.name, cur);
    }
  }
  const arsenal = Array.from(weaponMap.values()).sort((a, b) => b.kills - a.kills || b.damage - a.damage);

  const topDamage = [...fraggers].sort((a, b) => b.damage - a.damage)[0];
  const topHs = [...fraggers].sort((a, b) => b.headshots - a.headshots)[0];
  const topRev = [...fraggers].sort((a, b) => b.revival_members - a.revival_members)[0];
  const topKnock = [...fraggers].sort((a, b) => b.knock_down - a.knock_down)[0];
  const longestTeam = [...rawCurrentTeams].sort(
    (a, b) => asNum(b.max_kill_distance) - asNum(a.max_kill_distance)
  )[0];

  const overlayIds = matches.map((m) => m.id);
  const token = computeOverlayToken(overlayIds, selMatchId);
  const linkQuery = `ids=${encodeURIComponent(overlayIds.join(","))}&match=${encodeURIComponent(selMatchId || "all")}&token=${token}&threshold=${source.threshold}&org=${encodeURIComponent(source.organizer)}&title=${encodeURIComponent(source.title)}`;

  return {
    title: source.title,
    organizer: source.organizer,
    threshold: source.threshold,
    ids: source.ids,
    maps: source.maps,
    mapNames: Object.values(GARENA_MAP_NAMES),
    missing: source.ids.filter((id) => !matches.some((m) => m.id === id)),
    matches,
    selectedMatchId: selMatchId,
    overall,
    standings: overall,
    current,
    currentMvp,
    mvp,
    h2h,
    booyah: {
      match_number: matchNumber,
      match_id: selMatchId,
      syncedAt: new Date().toISOString(),
      winner,
      teams: current,
      fraggers,
      summary: {
        kills: current.reduce((s, t) => s + t.kills, 0),
        damage: current.reduce((s, t) => s + t.damage, 0),
        knock_down: current.reduce((s, t) => s + t.knock_down, 0),
        assists: current.reduce((s, t) => s + t.assists, 0),
        revival_members: current.reduce((s, t) => s + t.revival_members, 0),
        headshots: fraggers.reduce((s, p) => s + p.headshots, 0),
        grenade_use: asNum(gStats.grenade_use),
        grenade_damage: asNum(gStats.grenade_damage) || current.reduce((s, t) => s + t.grenade_damage, 0),
        grenade_kills: asNum(gStats.grenade_kills),
        icewall_use: asNum(gStats.icewall_use) || current.reduce((s, t) => s + t.icewall_use, 0),
        medkit_use: asNum(gStats.medkit_use) || current.reduce((s, t) => s + t.medkit_use, 0),
        icewall_destroyed_times: asNum(gStats.icewall_destroyed_times),
        longest_kill: {
          distance: Math.max(0, ...rawCurrentTeams.map((t) => asNum(t.max_kill_distance))),
          team_name: String(longestTeam?.team_name || ""),
        },
        most_damage: {
          damage: topDamage?.damage || 0,
          player_name: topDamage?.player_name || "—",
          team_name: topDamage?.team_name || "",
        },
        top_weapon: arsenal[0] || null,
      },
      stories: [
        { source_field: "eliminations", title: "Match Kill Leader", player_name: fraggers[0]?.player_name || "—", team_name: fraggers[0]?.team_name || "", value: fraggers[0]?.kills || 0, unit: "elims" },
        { source_field: "damage", title: "Highest Damage", player_name: topDamage?.player_name || "—", team_name: topDamage?.team_name || "", value: topDamage?.damage || 0, unit: "dmg" },
        { source_field: "headshots", title: "Headshot Marksman", player_name: topHs?.player_name || "—", team_name: topHs?.team_name || "", value: topHs?.headshots || 0, unit: "headshots" },
        { source_field: "revivals", title: "Field Medic", player_name: topRev?.player_name || "—", team_name: topRev?.team_name || "", value: topRev?.revival_members || 0, unit: "revives" },
        { source_field: "knockdowns", title: "Frontline Breaker", player_name: topKnock?.player_name || "—", team_name: topKnock?.team_name || "", value: topKnock?.knock_down || 0, unit: "knocks" },
      ],
      arsenal,
    },
    overlayToken: token,
    linkQuery,
  };
}

function csvCell(val: unknown): string {
  let str = String(val ?? "");
  // Prevent CSV formula injection in Excel / Google Sheets
  if (/^[=+\-@\t\r]/.test(str)) {
    str = `'${str}`;
  }
  return `"${str.replace(/"/g, '""')}"`;
}

export function generateDeskCsv(data: DeskData, type: string): string {
  if (type === "mvp_details" || type === "mvp") {
    const header = "Rank,Player,Team,Matches,Eliminations,Damage,Assists,Headshots,Kill Share %,Top Gun,Top Gun Kills\r\n";
    return (
      header +
      data.mvp
        .map((p) =>
          [
            p.position,
            csvCell(p.player_name),
            csvCell(p.team_name),
            p.matches_played,
            p.eliminations,
            p.damage,
            p.assists,
            p.headshots,
            `${p.kill_share}%`,
            csvCell(p.top_gun?.name || ""),
            p.top_gun?.kills ?? 0,
          ].join(",")
        )
        .join("\r\n")
    );
  }

  if (type === "current_standings") {
    const header = "Rank,Team,Placement Pts,Eliminations,Total Pts,Damage\r\n";
    return (
      header +
      data.current
        .map((t) =>
          [t.position, csvCell(t.team_name), t.placement_points, t.eliminations, t.total_points, t.damage].join(",")
        )
        .join("\r\n")
    );
  }

  if (type === "booyah_arsenal") {
    const header = "Rank,Weapon,Eliminations,Damage\r\n";
    return (
      header +
      (data.booyah?.arsenal || [])
        .map((w, i) => [i + 1, csvCell(w.name), w.kills, w.damage].join(","))
        .join("\r\n")
    );
  }

  if (type === "booyah_stories") {
    const header = "Title,Player,Team,Metric,Value,Unit\r\n";
    return (
      header +
      (data.booyah?.stories || [])
        .map((s) => [csvCell(s.title), csvCell(s.player_name), csvCell(s.team_name), s.source_field, s.value, csvCell(s.unit)].join(","))
        .join("\r\n")
    );
  }

  if (type === "booyah_squad" || type === "booyah_stats") {
    const header = "Team,Player,Kills,Damage,Assists,Knockdowns,Headshots,Kill Share %\r\n";
    const winner = data.booyah?.winner;
    return (
      header +
      (winner?.players || [])
        .map((p) =>
          [
            csvCell(winner?.team_name),
            csvCell(p.player_name),
            p.kills,
            p.damage,
            p.assists,
            p.knock_down,
            p.headshots,
            `${p.kill_share}%`,
          ].join(",")
        )
        .join("\r\n")
    );
  }

  if (type === "booyah_mvp") {
    const header = "Rank,Player,Team,Kills,Damage,Assists,Kill Share %,Headshots\r\n";
    return (
      header +
      (data.booyah?.fraggers || [])
        .map((p, i) =>
          [i + 1, csvCell(p.player_name), csvCell(p.team_name), p.kills, p.damage, p.assists, `${p.kill_share}%`, p.headshots].join(",")
        )
        .join("\r\n")
    );
  }

  if (type === "head2head") {
    const header = "Team,Match Kills,Overall Rank,Overall Wins,Overall Kills\r\n";
    return (
      header +
      (data.h2h?.teams || [])
        .map((t) => [csvCell(t.team_name), t.eliminations, `#${t.overall.position}`, t.overall.wins, t.overall.eliminations].join(","))
        .join("\r\n")
    );
  }

  if (type === "head2head_matrix") {
    const teams = data.current || [];
    const header = ["Team (kill diff)", ...teams.map((t) => csvCell(t.team_name))].join(",");
    return (
      header +
      "\r\n" +
      teams
        .map((a) => [csvCell(a.team_name), ...teams.map((b) => a.kills - b.kills)].join(","))
        .join("\r\n")
    );
  }

  if (type === "result_table") {
    const header = "Rank,Team Name,Matches,Booyahs,Placement Pts,Kill Pts,Total Points\r\n";
    return (
      header +
      data.standings
        .map((t) =>
          [t.position, csvCell(t.team_name), t.matches_played, t.wins, t.placement_points, t.eliminations, t.total_points].join(",")
        )
        .join("\r\n")
    );
  }

  const header = "Rank,Team,Matches,Booyahs,Placement Pts,Kill Pts,Total Pts,Damage,Champion Rush\r\n";
  return (
    header +
    data.standings
      .map((t) =>
        [
          t.position,
          csvCell(t.team_name),
          t.matches_played,
          t.wins,
          t.placement_points,
          t.eliminations,
          t.total_points,
          t.damage,
          t.champion ? "CHAMPION" : t.eligible ? "ELIGIBLE" : "",
        ].join(",")
      )
      .join("\r\n")
  );
}
