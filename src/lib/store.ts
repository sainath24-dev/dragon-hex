import fs from "fs";
import path from "path";
import { createSeedDatabase } from "./seed-data";
import { ensureExtendedCollections } from "./extensions-seed";
import { computeTournamentStandings } from "./scoring";
import { broadcastTournamentUpdate } from "./realtime";
import type { DatabaseSchema, StandingRow, Tournament, UserRole } from "./types";
import { generateToken } from "./security";

const DATA_DIR = path.join(process.cwd(), "data");
const DB_FILE = path.join(DATA_DIR, "runtime-db.json");
const DEV_CREDS_FILE = path.join(DATA_DIR, ".dev-credentials.local");

let writeChain: Promise<unknown> = Promise.resolve();

function ensureSeededFile(): DatabaseSchema {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  if (fs.existsSync(DB_FILE)) {
    const raw = fs.readFileSync(DB_FILE, "utf-8");
    const parsed = JSON.parse(raw) as DatabaseSchema;
    if (ensureExtendedCollections(parsed)) {
      const tmpFile = `${DB_FILE}.${process.pid}.${Date.now()}.tmp`;
      fs.writeFileSync(tmpFile, JSON.stringify(parsed, null, 2), { mode: 0o600 });
      fs.renameSync(tmpFile, DB_FILE);
    }
    return parsed;
  }
  const { db, creds } = createSeedDatabase();
  ensureExtendedCollections(db);
  const tmpFile = `${DB_FILE}.${process.pid}.${Date.now()}.tmp`;
  fs.writeFileSync(tmpFile, JSON.stringify(db, null, 2), { mode: 0o600 });
  fs.renameSync(tmpFile, DB_FILE);

  if (process.env.NODE_ENV !== "production") {
    const text = [
      "LOCAL DEV ADMIN CREDENTIALS (auto-generated, gitignored)",
      "Delete data/runtime-db.json to regenerate a fresh empty database.",
      "",
      `SUPER_ADMIN: ${creds.adminEmail} / ${creds.adminPassword}`,
      "",
    ].join("\n");
    fs.writeFileSync(DEV_CREDS_FILE, text, { mode: 0o600 });
  }
  return db;
}

export function readDb(): DatabaseSchema {
  // Always read fresh from disk so Next.js route workers stay consistent in local mode
  return ensureSeededFile();
}

export async function mutateDb<T>(mutator: (db: DatabaseSchema) => T | Promise<T>): Promise<T> {
  const run = writeChain.then(async () => {
    const db = ensureSeededFile();
    const result = await mutator(db);
    const tmpFile = `${DB_FILE}.${process.pid}.${Date.now()}.tmp`;
    fs.writeFileSync(tmpFile, JSON.stringify(db, null, 2), { mode: 0o600 });
    fs.renameSync(tmpFile, DB_FILE);
    return result;
  });
  writeChain = run.catch(() => undefined);
  return run;
}

export function addAuditLog(
  db: DatabaseSchema,
  actor: { id: string; ign: string; role: UserRole },
  action: string,
  targetType: string,
  targetId: string,
  summary: string
) {
  db.auditLogs.unshift({
    id: `aud-${generateToken(6)}`,
    timestamp: new Date().toISOString(),
    actorId: actor.id,
    actorIgn: actor.ign,
    actorRole: actor.role,
    action,
    targetType,
    targetId,
    summary,
  });
  if (db.auditLogs.length > 300) {
    db.auditLogs.length = 300;
  }
}

export function getTournamentStandings(db: DatabaseSchema, tournament: Tournament): StandingRow[] {
  return computeTournamentStandings(tournament, db.teams);
}

export function buildMatchesSummary(db: DatabaseSchema, tournament: Tournament) {
  return [...tournament.matches]
    .sort((a, b) => a.matchNumber - b.matchNumber)
    .map((m) => {
      const winnerRow = m.results.find((r) => r.placement === 1);
      const winTeam = winnerRow ? db.teams.find((tm) => tm.id === winnerRow.teamId) : undefined;
      return {
        matchNumber: m.matchNumber,
        map: m.map,
        status: m.status,
        winnerTag: winTeam?.tag,
        winnerName: winTeam?.name,
        winnerKills: winnerRow?.kills,
      };
    });
}

export function emitTournamentLiveSnapshot(db: DatabaseSchema, tournament: Tournament) {
  const standings = getTournamentStandings(db, tournament);
  broadcastTournamentUpdate({
    slug: tournament.slug,
    tournamentId: tournament.id,
    title: tournament.title,
    tier: tournament.tier,
    format: tournament.format,
    prizePoolInr: tournament.prizePoolInr,
    maps: tournament.maps,
    matchesSummary: buildMatchesSummary(db, tournament),
    isLive: tournament.isLive,
    status: tournament.status,
    activeMatchNumber: tournament.activeMatchNumber,
    streamUrl: tournament.streamUrl,
    standings,
    feed: tournament.feed.slice(0, 20),
    booyahBanner: tournament.booyahBanner ?? null,
    updatedAt: tournament.updatedAt,
  });
}

export function stripPrivateTournamentFields(tournament: Tournament) {
  const { roomCredentials, ...rest } = tournament;
  return {
    ...rest,
    roomReleased: roomCredentials.released,
    serverRegion: roomCredentials.serverRegion,
    checkInNote: roomCredentials.checkInNote,
  };
}
