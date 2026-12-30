import { hashPassword, generateToken } from "./security";
import type { DatabaseSchema, User } from "./types";

export interface SeedCredentials {
  adminEmail: string;
  adminPassword: string;
}

/**
 * Clean empty database — ONLY creates the initial SUPER_ADMIN account so you can log in
 * and create real tournaments, scrim slots, players, and teams. Zero mock data.
 */
export function createSeedDatabase(): { db: DatabaseSchema; creds: SeedCredentials } {
  const adminEmail = (process.env.DEFAULT_ADMIN_EMAIL || "admin@rudrax.gg").toLowerCase();
  const adminPassword = process.env.DEFAULT_ADMIN_PASSWORD || `Admin!${generateToken(6)}`;
  const now = new Date().toISOString();

  const users: User[] = [
    {
      id: "usr-admin-1",
      email: adminEmail,
      passwordHash: hashPassword(adminPassword),
      ign: "ADMIN",
      fullName: "Admin",
      ffUid: "1000000000",
      phone: "9000000000",
      role: "SUPER_ADMIN",
      inGameRole: "IGL",
      verified: true,
      banned: false,
      lookingForTeam: false,
      bio: "",
      stats: { matchesPlayed: 0, kills: 0, booyahs: 0, earningsInr: 0, winRate: 0, kd: 0 },
      createdAt: now,
      updatedAt: now,
    },
  ];

  const db: DatabaseSchema = {
    users,
    sessions: [],
    authTokens: [],
    disputes: [],
    newsPosts: [],
    teams: [],
    tournaments: [],
    scrimSlots: [],
    matchChats: [],
    povSubmissions: [],
    voiceChannels: [],
    voiceMessages: [],
    auditLogs: [],
  };

  return {
    db,
    creds: { adminEmail, adminPassword },
  };
}
