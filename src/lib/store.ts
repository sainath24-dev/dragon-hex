import fs from "fs";
import path from "path";
import { createSeedDatabase } from "./seed-data";
import { ensureExtendedCollections } from "./extensions-seed";
import { computeTournamentStandings } from "./scoring";
import { broadcastTournamentUpdate } from "./realtime";
import { createSupabaseAdminClient } from "./supabase/server";
import type { DatabaseSchema, StandingRow, Tournament, UserRole } from "./types";
import { generateToken } from "./security";

const DATA_DIR = path.join(process.cwd(), "data");
const DB_FILE = path.join(DATA_DIR, "runtime-db.json");
const DEV_CREDS_FILE = path.join(DATA_DIR, ".dev-credentials.local");
const MAIN_STATE_ID = "main";
const MAX_CONFLICT_RETRIES = 6;

let writeChain: Promise<unknown> = Promise.resolve();

export function isSupabaseBackend(): boolean {
  return process.env.DATA_BACKEND === "supabase";
}

function getSupabaseClientOrThrow() {
  const client = createSupabaseAdminClient();
  if (!client) {
    throw new Error(
      "DATA_BACKEND=supabase requires NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY."
    );
  }
  return client;
}

function ensureLocalSeededFile(): DatabaseSchema {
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

async function ensureSupabaseStateRow(): Promise<{ db: DatabaseSchema; version: number }> {
  const client = getSupabaseClientOrThrow();
  const { data: row, error } = await client
    .from("app_state")
    .select("data, version")
    .eq("id", MAIN_STATE_ID)
    .maybeSingle();

  if (error) {
    throw new Error(`Supabase read failed: ${error.message}`);
  }

  if (row && row.data) {
    const parsed = row.data as DatabaseSchema;
    ensureExtendedCollections(parsed);
    return { db: parsed, version: Number(row.version) || 1 };
  }

  // First boot on an empty Supabase database — require explicit admin password in production
  if (
    process.env.NODE_ENV === "production" &&
    (!process.env.DEFAULT_ADMIN_EMAIL || !process.env.DEFAULT_ADMIN_PASSWORD)
  ) {
    throw new Error(
      "Set DEFAULT_ADMIN_EMAIL and DEFAULT_ADMIN_PASSWORD before booting an empty Supabase database."
    );
  }

  const { db } = createSeedDatabase();
  ensureExtendedCollections(db);

  const { error: insertErr } = await client
    .from("app_state")
    .insert({ id: MAIN_STATE_ID, data: db, version: 1, updated_at: new Date().toISOString() });

  if (!insertErr) {
    return { db, version: 1 };
  }

  // Another concurrent cold-start inserted first — read it back
  const { data: retryRow, error: retryErr } = await client
    .from("app_state")
    .select("data, version")
    .eq("id", MAIN_STATE_ID)
    .single();

  if (retryErr || !retryRow) {
    throw new Error(`Supabase init failed: ${insertErr.message}`);
  }
  const parsed = retryRow.data as DatabaseSchema;
  ensureExtendedCollections(parsed);
  return { db: parsed, version: Number(retryRow.version) || 1 };
}

export async function readDbVersion(): Promise<number> {
  if (!isSupabaseBackend()) return 0;
  const client = getSupabaseClientOrThrow();
  const { data, error } = await client
    .from("app_state")
    .select("version")
    .eq("id", MAIN_STATE_ID)
    .maybeSingle();
  if (error || !data) return 0;
  return Number(data.version) || 0;
}

export async function readDb(): Promise<DatabaseSchema> {
  if (isSupabaseBackend()) {
    const { db } = await ensureSupabaseStateRow();
    return db;
  }
  return ensureLocalSeededFile();
}

export async function mutateDb<T>(mutator: (db: DatabaseSchema) => T | Promise<T>): Promise<T> {
  if (isSupabaseBackend()) {
    const client = getSupabaseClientOrThrow();
    for (let attempt = 0; attempt < MAX_CONFLICT_RETRIES; attempt++) {
      const { db, version } = await ensureSupabaseStateRow();
      const result = await mutator(db);
      const { data: updated, error } = await client
        .from("app_state")
        .update({
          data: db,
          version: version + 1,
          updated_at: new Date().toISOString(),
        })
        .eq("id", MAIN_STATE_ID)
        .eq("version", version)
        .select("version")
        .maybeSingle();

      if (error) {
        throw new Error(`Supabase write failed: ${error.message}`);
      }
      if (updated) {
        return result;
      }
      // Optimistic lock mismatch — another writer incremented version; retry cleanly
    }
    throw new Error("Database write conflict after multiple retries. Please try again.");
  }

  const run = writeChain.then(async () => {
    const db = ensureLocalSeededFile();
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
