export type UserRole = "PLAYER" | "CAPTAIN" | "SCORER" | "ADMIN" | "SUPER_ADMIN";

export type PlayerInGameRole = "RUSHER" | "IGL" | "SNIPER" | "SUPPORT" | "FLEX";

export interface User {
  id: string;
  email: string;
  passwordHash: string; // scrypt salt:derivedHex
  ign: string;
  fullName: string;
  ffUid: string;
  phone: string;
  role: UserRole;
  inGameRole: PlayerInGameRole;
  verified: boolean;
  banned: boolean;
  banReason?: string;
  lookingForTeam: boolean;
  bio: string;
  phoneVerified?: boolean;
  emailVerified?: boolean;
  authProvider?: "LOCAL" | "GOOGLE";
  needsProfileSetup?: boolean;
  avatarUrl?: string;
  device?: string;
  guildName?: string;
  city?: string;
  favoriteGames?: string[];
  instagram?: string;
  youtube?: string;
  stats: {
    matchesPlayed: number;
    kills: number;
    booyahs: number;
    earningsInr: number;
    winRate: number;
    kd: number;
  };
  createdAt: string;
  updatedAt: string;
}

export interface PublicUser {
  id: string;
  ign: string;
  ffUid: string;
  role: UserRole;
  inGameRole: PlayerInGameRole;
  verified: boolean;
  lookingForTeam: boolean;
  bio: string;
  phoneVerified?: boolean;
  stats: User["stats"];
  maskedEmail?: string;
  maskedPhone?: string;
  email?: string;
  fullName?: string;
  phone?: string;
  banned?: boolean;
  emailVerified?: boolean;
  authProvider?: "LOCAL" | "GOOGLE";
  needsProfileSetup?: boolean;
  avatarUrl?: string;
  device?: string;
  guildName?: string;
  city?: string;
  favoriteGames?: string[];
  instagram?: string;
  youtube?: string;
  createdAt: string;
}

export interface Session {
  tokenHash: string; // SHA-256 of cookie value
  csrfToken: string;
  userId: string;
  createdAt: number;
  lastActiveAt: number;
  expiresAt: number;
}

export interface TeamMember {
  userId?: string;
  ign: string;
  ffUid: string;
  inGameRole: PlayerInGameRole;
  isSubstitute: boolean;
}

export interface Team {
  id: string;
  name: string;
  tag: string; // 2-4 uppercase chars
  logoAccent: string;
  captainUserId: string;
  inviteCode: string;
  verified: boolean;
  region: string;
  members: TeamMember[];
  createdAt: string;
}

export type TournamentStatus = "DRAFT" | "OPEN" | "LIVE" | "COMPLETED" | "CANCELLED";
export type TournamentFormat = "SQUAD" | "DUO" | "SOLO";

export interface PointsPreset {
  placement: Record<number, number>; // 1..12 -> points
  perKill: number;
}

export interface MatchResultRow {
  teamId: string;
  placement: number; // 1..12
  kills: number;
  bonus?: number;
}

export interface TournamentMatch {
  id: string;
  matchNumber: number;
  map: string;
  status: "SCHEDULED" | "LIVE" | "COMPLETED";
  startedAt?: string;
  completedAt?: string;
  results: MatchResultRow[];
}

export interface FeedEvent {
  id: string;
  timestamp: string;
  type: "BOOYAH" | "POINTS_UPDATE" | "KILL_SURGE" | "LIVE_STATUS" | "ROOM_RELEASE" | "ADMIN_NOTE";
  headline: string;
  teamTag?: string;
  detail?: string;
}

export interface RoomCredentials {
  roomId: string;
  roomPassword: string;
  released: boolean;
  releasedAt?: string;
  serverRegion: string;
  checkInNote: string;
}

export interface Tournament {
  id: string;
  slug: string;
  title: string;
  subtitle: string;
  tier: "CHAMPIONSHIP" | "PRO CUP" | "DAILY SCRIM" | "COMMUNITY";
  game: "Free Fire MAX" | "Free Fire";
  format: TournamentFormat;
  status: TournamentStatus;
  entryFeeInr: number; // 0 for free
  prizePoolInr: number;
  prizeBreakdown: { label: string; amountInr: number }[];
  maxSlots: number;
  startAt: string;
  endAt: string;
  coverImage: string;
  streamUrl: string;
  isLive: boolean;
  activeMatchNumber: number;
  pointsPreset: PointsPreset;
  rules: string[];
  maps: string[];
  roomCredentials: RoomCredentials;
  registeredTeamIds: string[];
  stage?: "OPEN" | "GROUP_A" | "GROUP_B" | "GROUP_C" | "SEMIS" | "FINALS";
  qualifyTopN?: number;
  rushTargetPts?: number;
  parentTournamentSlug?: string;
  stages?: TournamentStageGroup[];
  matches: TournamentMatch[];
  feed: FeedEvent[];
  booyahBanner?: {
    teamId: string;
    teamName: string;
    teamTag: string;
    matchNumber: number;
    kills: number;
    triggeredAt: string;
  } | null;
  createdAt: string;
  updatedAt: string;
}

export interface StandingRow {
  rank: number;
  previousRank?: number;
  deltaRank: number; // positive = moved up
  teamId: string;
  teamName: string;
  teamTag: string;
  logoAccent: string;
  matchesPlayed: number;
  booyahs: number;
  placementPts: number;
  killPts: number;
  bonusPts: number;
  totalPts: number;
  lastMatchPlacement: number;
  lastMatchPts: number;
  aliveInLive?: boolean;
  matchBreakdown: {
    matchNumber: number;
    map: string;
    placement: number;
    kills: number;
    points: number;
  }[];
}

export interface AuditLog {
  id: string;
  timestamp: string;
  actorId: string;
  actorIgn: string;
  actorRole: UserRole;
  action: string;
  targetType: string;
  targetId: string;
  summary: string;
}

export interface TournamentStageGroup {
  id: string;
  name: string;
  stage: "QUALIFIERS" | "QUARTER_FINALS" | "SEMI_FINALS" | "GRAND_FINALS";
  status: "PENDING" | "LIVE" | "COMPLETED";
  maxTeams: number;
  advanceCount: number;
  teamIds: string[];
}

export type LobbyCategory = "SCRIMS" | "CHAMPION_RUSH";
export type GameMode = "BR" | "CS";

export interface LobbyEntry {
  id: string;
  userId: string;
  entryType: "SOLO" | "TEAM";
  teamId?: string;
  displayName: string;
  tag?: string;
  roster: { ign: string; ffUid: string }[];
  joinedAt: string;
}

export interface ScrimSlot {
  id: string;
  slug: string;
  category?: LobbyCategory;
  gameMode?: GameMode;
  format?: TournamentFormat;
  title: string;
  dateLabel?: string;
  timeIst: string;
  mapRotation: string[];
  matchesCount: number;
  rushTargetPts?: number;
  entryFeeInr: number;
  prizePoolInr: number;
  maxSlots: number;
  bookedTeamIds: string[];
  entries?: LobbyEntry[];
  status: "OPEN" | "FULL" | "LIVE" | "COMPLETED";
  tier: "T1" | "T2" | "OPEN";
  roomReleaseNote?: string;
  rulesSummary?: string;
  gunAttributes?: "ON" | "OFF";
  characterSkills?: "ON" | "OFF";
  loadout?: string;
  coverImage?: string;
  tournamentSlug?: string;
}

export interface MatchChatMessage {
  id: string;
  tournamentSlug: string;
  senderId: string;
  senderIgn: string;
  senderRole: UserRole;
  senderAvatarUrl?: string;
  body: string;
  timestamp: string;
}

export interface PovSubmission {
  id: string;
  tournamentSlug: string;
  matchNumber: number;
  teamId: string;
  teamName: string;
  submittedById: string;
  submittedByIgn: string;
  videoUrl: string;
  note: string;
  status: "PENDING" | "VERIFIED" | "FLAGGED";
  adminNote?: string;
  createdAt: string;
  updatedAt: string;
}

export type VoiceChannelKind = "TEXT" | "VOICE";
export type VoiceChannelPreset = "DUO" | "TRIO" | "SQUAD" | "CUSTOM" | "COMMUNITY";
export type VoiceChannelCategory = "FIND_TEAM" | "CUSTOM_IDP" | "PLAYER_ROOMS";

export interface VoiceChannelMember {
  userId: string;
  ign: string;
  role: UserRole;
  avatarUrl?: string;
  muted: boolean;
  joinedAt: string;
  lastSeenAt: string;
}

export interface VoiceChannel {
  id: string;
  slug: string;
  name: string;
  kind: VoiceChannelKind;
  category: VoiceChannelCategory;
  preset: VoiceChannelPreset;
  description: string;
  maxUsers: number; // 0 = unlimited (for text channels)
  locked?: boolean;
  slowmodeSec?: number;
  isSystem: boolean;
  ownerId: string;
  ownerIgn: string;
  ownerRole?: UserRole;
  participants: VoiceChannelMember[];
  createdAt: string;
}

export interface VoiceServerRole {
  id: string;
  name: string;
  color: string; // hex
  priority: number; // higher displays first
}

export interface VoiceServerConfig {
  serverName: string;
  welcomeNote: string;
  roles: VoiceServerRole[];
  memberRoleIds: Record<string, string[]>; // userId -> roleId[]
}

export interface VoiceChannelMessage {
  id: string;
  channelId: string;
  senderId: string;
  senderIgn: string;
  senderRole: UserRole;
  senderAvatarUrl?: string;
  body: string;
  replyToId?: string;
  replyToIgn?: string;
  replyToSnippet?: string;
  editedAt?: string;
  timestamp: string;
}

export interface AuthActionToken {
  id: string;
  userId: string;
  email: string;
  purpose: "EMAIL_VERIFY" | "PASSWORD_RESET";
  tokenHash: string; // SHA-256 hex only
  expiresAt: number;
  usedAt?: string;
  createdAt: string;
}

export type DisputeType = "HACKER" | "EMULATOR" | "SCORE" | "OTHER";
export type DisputeStatus = "OPEN" | "REVIEWED" | "RESOLVED" | "DISMISSED";

export interface DisputeReport {
  id: string;
  type: DisputeType;
  subject: string;
  eventName: string;
  reportedIgn?: string;
  proofUrl?: string;
  details: string;
  reporterId: string;
  reporterIgn: string;
  status: DisputeStatus;
  adminNote?: string;
  createdAt: string;
  updatedAt: string;
}

export type NewsCategory = "CAFE" | "TOURNAMENT" | "UPDATE" | "LAN";

export interface NewsPost {
  id: string;
  slug: string;
  title: string;
  summary: string;
  body: string;
  category: NewsCategory;
  coverImage?: string;
  published: boolean;
  authorIgn: string;
  createdAt: string;
  updatedAt: string;
}

export interface DatabaseSchema {
  users: User[];
  sessions: Session[];
  authTokens?: AuthActionToken[];
  teams: Team[];
  tournaments: Tournament[];
  scrimSlots: ScrimSlot[];
  matchChats: MatchChatMessage[];
  povSubmissions: PovSubmission[];
  disputes?: DisputeReport[];
  newsPosts?: NewsPost[];
  cafePhotos?: {
    pcArena?: string;
    consoleLounge?: string;
  };
  voiceChannels: VoiceChannel[];
  voiceMessages: VoiceChannelMessage[];
  voiceServer?: VoiceServerConfig;
  auditLogs: AuditLog[];
}
