import { z } from "zod";
import { FREE_FIRE_MAPS } from "./site-config";

export const registerSchema = z.object({
  email: z.string().trim().email().max(160),
  password: z.string().min(8, "Password must be at least 8 characters").max(128),
  fullName: z.string().trim().min(2).max(100),
  ign: z
    .string()
    .trim()
    .min(2)
    .max(24)
    .regex(/^[a-zA-Z0-9._\-\s]+$/, "IGN may only contain letters, numbers, spaces, ._ and -"),
  ffUid: z
    .string()
    .trim()
    .regex(/^\d{7,14}$/, "Free Fire UID must be 7 to 14 digits"),
  phone: z
    .string()
    .trim()
    .regex(/^[6-9]\d{9}$/, "Enter a valid 10-digit Indian mobile number"),
  inGameRole: z.enum(["RUSHER", "IGL", "SNIPER", "SUPPORT", "FLEX"]).default("RUSHER"),
});

export const loginSchema = z.object({
  identifier: z.string().trim().min(3).max(160).optional(),
  email: z.string().trim().email().max(160).optional(),
  password: z.string().min(1).max(128),
}).refine((d) => Boolean(d.identifier || d.email), {
  message: "Enter your email or 10-digit WhatsApp/mobile number.",
});

export const quickTeamSchema = z.object({
  name: z.string().trim().min(2).max(40),
  tag: z
    .string()
    .trim()
    .min(2)
    .max(4)
    .regex(/^[a-zA-Z0-9]+$/)
    .transform((v) => v.toUpperCase()),
  region: z.string().trim().min(2).max(32).default("India"),
  teammates: z
    .array(
      z.object({
        ign: z.string().trim().min(2).max(24),
        ffUid: z.string().trim().regex(/^\d{7,14}$/, "Teammate FF UID must be 7–14 digits"),
      })
    )
    .max(4)
    .default([]),
});

export const scrimBookSchema = z.object({
  slotId: z.string().trim().min(2).max(64),
  entryType: z.enum(["SOLO", "TEAM"]).optional(),
  teamId: z.string().trim().min(2).max(64).optional(),
  quickTeam: quickTeamSchema.optional(),
});

export const tournamentRegisterSchema = z.object({
  entryType: z.enum(["SOLO", "TEAM"]).optional(),
  teamId: z.string().trim().min(2).max(64).optional(),
  quickTeam: quickTeamSchema.optional(),
});

export const optionalCoverImageSchema = z
  .string()
  .trim()
  .max(250_000, "Image is too large (max ~180 KB after compression).")
  .refine(
    (v) =>
      v === "" ||
      v.startsWith("/images/") ||
      v.startsWith("https://") ||
      /^data:image\/(jpeg|jpg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(v),
    "Use an uploaded PNG/JPG/WebP image or an https:// URL."
  );

export const lobbyCreateSchema = z.object({
  category: z.enum(["SCRIMS", "CHAMPION_RUSH"]).default("SCRIMS"),
  gameMode: z.enum(["BR", "CS"]).default("BR"),
  format: z.enum(["SQUAD", "DUO", "SOLO"]).default("SQUAD"),
  title: z.string().trim().min(3).max(80),
  dateLabel: z.string().trim().min(2).max(32).default("Daily"),
  timeIst: z.string().trim().min(3).max(24).default("08:00 PM"),
  mapRotation: z.array(z.string().trim().min(2).max(24)).min(1).max(6).default(["Bermuda"]),
  matchesCount: z.number().int().min(1).max(15).default(3),
  rushTargetPts: z.number().int().min(10).max(500).optional(),
  entryFeeInr: z.number().int().min(0).max(50000).default(0),
  prizePoolInr: z.number().int().min(0).max(10000000).default(0),
  maxSlots: z.number().int().min(2).max(64).default(12),
  status: z.enum(["OPEN", "FULL", "LIVE", "COMPLETED"]).default("OPEN"),
  tier: z.enum(["T1", "T2", "OPEN"]).default("OPEN"),
  roomReleaseNote: z.string().trim().max(180).default("Room ID & password release 10 min before match."),
  rulesSummary: z.string().trim().max(260).default("Mobile only · No emulator or hacks · POV required."),
  gunAttributes: z.enum(["ON", "OFF"]).default("OFF"),
  characterSkills: z.enum(["ON", "OFF"]).default("ON"),
  loadout: z.string().trim().max(48).default("Default"),
  coverImage: optionalCoverImageSchema.optional(),
});

export const lobbyUpdateSchema = lobbyCreateSchema.partial();

export const chatMessageSchema = z.object({
  body: z.string().trim().min(1, "Message cannot be empty").max(400),
});

export const povSubmissionSchema = z.object({
  matchNumber: z.number().int().min(1).max(20),
  teamId: z.string().trim().min(2).max(64),
  videoUrl: z
    .string()
    .trim()
    .url("Enter a valid https:// video link (YouTube / Google Drive)")
    .refine((u) => u.startsWith("https://"), "Only https:// links are allowed"),
  note: z.string().trim().max(240).default(""),
});

export const povReviewSchema = z.object({
  status: z.enum(["PENDING", "VERIFIED", "FLAGGED"]),
  adminNote: z.string().trim().max(240).optional(),
});

export const profileUpdateSchema = z.object({
  fullName: z.string().trim().min(2).max(100).optional(),
  ign: z
    .string()
    .trim()
    .min(2)
    .max(24)
    .regex(/^[a-zA-Z0-9._\-\s]+$/)
    .optional(),
  ffUid: z
    .string()
    .trim()
    .regex(/^\d{7,14}$/)
    .optional(),
  inGameRole: z.enum(["RUSHER", "IGL", "SNIPER", "SUPPORT", "FLEX"]).optional(),
  lookingForTeam: z.boolean().optional(),
  bio: z.string().trim().max(240).optional(),
  avatarUrl: optionalCoverImageSchema.optional(),
  device: z.string().trim().max(48).optional(),
  guildName: z.string().trim().max(40).optional(),
  city: z.string().trim().max(40).optional(),
  favoriteGames: z.array(z.string().trim().min(1).max(32)).max(8).optional(),
  instagram: z.string().trim().max(120).optional(),
  youtube: z.string().trim().max(120).optional(),
});

export const accountSecuritySchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("change_email"),
    newEmail: z.string().trim().email("Enter a valid email address").max(160),
    currentPassword: z.string().min(1, "Enter your current password").max(128),
  }),
  z.object({
    action: z.literal("change_password"),
    currentPassword: z.string().max(128).optional(),
    newPassword: z.string().min(8, "New password must be at least 8 characters").max(128),
  }),
  z.object({
    action: z.literal("change_phone"),
    newPhone: z
      .string()
      .trim()
      .regex(/^[6-9]\d{9}$/, "Enter a valid 10-digit Indian mobile number"),
    currentPassword: z.string().min(1, "Enter your current password").max(128),
  }),
]);

export const teamMemberSchema = z.object({
  ign: z.string().trim().min(2).max(24),
  ffUid: z.string().trim().regex(/^\d{7,14}$/),
  inGameRole: z.enum(["RUSHER", "IGL", "SNIPER", "SUPPORT", "FLEX"]),
  isSubstitute: z.boolean().default(false),
});

export const createTeamSchema = z.object({
  name: z.string().trim().min(3).max(40),
  tag: z
    .string()
    .trim()
    .min(2)
    .max(4)
    .regex(/^[a-zA-Z0-9]+$/)
    .transform((v) => v.toUpperCase()),
  logoAccent: z
    .string()
    .regex(/^#[0-9a-fA-F]{6}$/)
    .default("#7759c2"),
  region: z.string().trim().min(2).max(32).default("India"),
  members: z.array(teamMemberSchema).min(1).max(5),
});

export const createTournamentSchema = z.object({
  title: z.string().trim().min(4).max(80),
  subtitle: z.string().trim().min(4).max(160),
  tier: z.enum(["CHAMPIONSHIP", "PRO CUP", "DAILY SCRIM", "COMMUNITY"]).default("DAILY SCRIM"),
  game: z.enum(["Free Fire MAX", "Free Fire"]).default("Free Fire MAX"),
  format: z.enum(["SQUAD", "DUO", "SOLO"]).default("SQUAD"),
  entryFeeInr: z.number().int().min(0).max(50000),
  prizePoolInr: z.number().int().min(0).max(10000000),
  maxSlots: z.number().int().min(4).max(48).default(12),
  startAt: z.string().datetime(),
  endAt: z.string().datetime(),
  streamUrl: z.string().trim().max(300).default(""),
  coverImage: optionalCoverImageSchema.optional(),
  stage: z.enum(["OPEN", "GROUP_A", "GROUP_B", "GROUP_C", "SEMIS", "FINALS"]).optional(),
  qualifyTopN: z.number().int().min(0).max(24).optional(),
  rushTargetPts: z.number().int().min(0).max(500).optional(),
  maps: z.array(z.enum(FREE_FIRE_MAPS)).min(1).max(6).default(["Bermuda", "Purgatory", "Kalahari"]),
  rules: z.array(z.string().trim().min(3).max(240)).min(1).max(20).optional(),
});

export const matchResultsPayloadSchema = z.object({
  matchNumber: z.number().int().min(1).max(20),
  map: z.string().trim().min(2).max(32),
  status: z.enum(["SCHEDULED", "LIVE", "COMPLETED"]).default("COMPLETED"),
  triggerBooyahBanner: z.boolean().default(true),
  results: z
    .array(
      z.object({
        teamId: z.string().trim().min(2).max(64),
        placement: z.number().int().min(1).max(12),
        kills: z.number().int().min(0).max(60),
        bonus: z.number().int().min(-10).max(20).optional(),
      })
    )
    .min(1)
    .max(12),
});

export const liveControlSchema = z.object({
  isLive: z.boolean().optional(),
  status: z.enum(["DRAFT", "OPEN", "LIVE", "COMPLETED", "CANCELLED"]).optional(),
  streamUrl: z.string().trim().max(300).optional(),
  activeMatchNumber: z.number().int().min(1).max(20).optional(),
  clearBooyahBanner: z.boolean().optional(),
  announcement: z.string().trim().max(180).optional(),
  // Optional admin-only metadata updates
  title: z.string().trim().min(4).max(80).optional(),
  subtitle: z.string().trim().min(4).max(160).optional(),
  tier: z.enum(["CHAMPIONSHIP", "PRO CUP", "DAILY SCRIM", "COMMUNITY"]).optional(),
  game: z.enum(["Free Fire MAX", "Free Fire"]).optional(),
  format: z.enum(["SQUAD", "DUO", "SOLO"]).optional(),
  entryFeeInr: z.number().int().min(0).max(50000).optional(),
  prizePoolInr: z.number().int().min(0).max(10000000).optional(),
  maxSlots: z.number().int().min(4).max(48).optional(),
  coverImage: optionalCoverImageSchema.optional(),
  stage: z.enum(["OPEN", "GROUP_A", "GROUP_B", "GROUP_C", "SEMIS", "FINALS"]).optional(),
  qualifyTopN: z.number().int().min(0).max(24).optional(),
  rushTargetPts: z.number().int().min(0).max(500).optional(),
  maps: z.array(z.enum(FREE_FIRE_MAPS)).min(1).max(6).optional(),
});

export const roomCredentialsSchema = z.object({
  roomId: z.string().trim().min(3).max(32),
  roomPassword: z.string().trim().min(1).max(32),
  released: z.boolean(),
  serverRegion: z.string().trim().min(2).max(24).default("India"),
  checkInNote: z.string().trim().max(180).default("Join 10 minutes before match lock."),
});

export const voiceTokenRequestSchema = z.object({
  roomSlug: z
    .string()
    .trim()
    .min(3)
    .max(80)
    .regex(/^[a-z0-9-]+$/),
  scope: z.enum(["squad", "lobby", "admin"]),
  teamId: z.string().trim().max(64).optional(),
});

export const createVoiceChannelSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Channel name must be at least 2 characters")
    .max(36, "Channel name max 36 characters")
    .regex(/^[a-zA-Z0-9\s._\-|]+$/, "Use letters, numbers, spaces, -, _, or |"),
  kind: z.enum(["VOICE", "TEXT"]).default("VOICE"),
  preset: z.enum(["DUO", "TRIO", "SQUAD", "CUSTOM"]).default("SQUAD"),
  description: z.string().trim().max(120).default(""),
  maxUsers: z.number().int().min(2).max(24).default(4),
});

export const voiceChannelMessageSchema = z.object({
  body: z.string().trim().min(1, "Message cannot be empty").max(500),
  replyToId: z.string().trim().max(64).optional(),
  replyToIgn: z.string().trim().max(32).optional(),
  replyToSnippet: z.string().trim().max(120).optional(),
});

export const voiceChannelMessageEditSchema = z.object({
  body: z.string().trim().min(1, "Message cannot be empty").max(500),
});

export const voicePresenceSchema = z.object({
  action: z.enum(["join", "heartbeat", "mute"]).default("join"),
  muted: z.boolean().optional(),
});

export const forgotPasswordSchema = z.object({
  email: z.string().trim().email("Enter a valid email address").max(160),
});

export const resetPasswordSchema = z.object({
  token: z.string().trim().min(32, "Invalid or expired reset link").max(200),
  password: z.string().min(8, "Password must be at least 8 characters").max(128),
});

export const verifyEmailSchema = z.object({
  token: z.string().trim().min(32, "Invalid or expired verification link").max(200),
});

export const advanceStageSchema = z.object({
  nextStage: z.enum(["SEMIS", "FINALS"]).default("FINALS"),
  topN: z.number().int().min(1).max(24).default(4),
  nextTitle: z.string().trim().min(4).max(80).optional(),
  targetSlug: z.string().trim().min(2).max(80).optional(),
});

export const joinTeamByCodeSchema = z.object({
  inviteCode: z.string().trim().min(3).max(24),
});

export const disputeCreateSchema = z.object({
  type: z.enum(["HACKER", "EMULATOR", "SCORE", "OTHER"]),
  subject: z.string().trim().min(4, "Enter a short title").max(100),
  eventName: z.string().trim().min(2, "Enter tournament or scrim name").max(80),
  reportedIgn: z.string().trim().max(40).optional(),
  proofUrl: z
    .string()
    .trim()
    .max(300)
    .optional()
    .refine(
      (v) => !v || v.startsWith("https://"),
      "Proof link must start with https://"
    ),
  details: z.string().trim().min(10, "Add a short description").max(800),
});

export const disputeUpdateSchema = z.object({
  status: z.enum(["OPEN", "REVIEWED", "RESOLVED", "DISMISSED"]),
  adminNote: z.string().trim().max(300).optional(),
});

export const newsCreateSchema = z.object({
  title: z.string().trim().min(4, "Title must be at least 4 characters").max(100),
  summary: z.string().trim().min(8, "Add a short summary").max(240),
  body: z.string().trim().min(15, "Write the full post").max(4000),
  category: z.enum(["CAFE", "TOURNAMENT", "UPDATE", "LAN"]).default("UPDATE"),
  coverImage: optionalCoverImageSchema.optional(),
  published: z.boolean().default(true),
});

export const newsUpdateSchema = newsCreateSchema.partial();
