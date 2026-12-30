import type { GameMode, LobbyCategory, ScrimSlot, TournamentFormat } from "./types";

export interface NormalizedLobby extends ScrimSlot {
  category: LobbyCategory;
  gameMode: GameMode;
  format: TournamentFormat;
  dateLabel: string;
  roomReleaseNote: string;
  rulesSummary: string;
  gunAttributes: "ON" | "OFF";
  characterSkills: "ON" | "OFF";
  loadout: string;
  entries: NonNullable<ScrimSlot["entries"]>;
  bookedCount: number;
}

export function normalizeLobby(slot: ScrimSlot): NormalizedLobby {
  const entries = slot.entries ?? [];
  const bookedCount = Math.max(slot.bookedTeamIds.length, entries.length);
  return {
    ...slot,
    category: slot.category === "CHAMPION_RUSH" ? "CHAMPION_RUSH" : "SCRIMS",
    gameMode: slot.gameMode === "CS" ? "CS" : "BR",
    format: slot.format === "DUO" || slot.format === "SOLO" ? slot.format : "SQUAD",
    dateLabel: slot.dateLabel || "Daily",
    roomReleaseNote: slot.roomReleaseNote || "Room ID & password release 10 min before match.",
    rulesSummary:
      slot.rulesSummary ||
      "Mobile only · No emulator or hacks · POV recording required on request.",
    gunAttributes: slot.gunAttributes === "ON" ? "ON" : "OFF",
    characterSkills: slot.characterSkills === "OFF" ? "OFF" : "ON",
    loadout: slot.loadout || (slot.gameMode === "CS" ? "Unlimited Ammo / Custom" : "Default BR"),
    entries,
    bookedCount,
  };
}

export function defaultSlotsForFormat(gameMode: GameMode, format: TournamentFormat): number {
  if (gameMode === "CS") return 2;
  if (format === "SOLO") return 48;
  if (format === "DUO") return 24;
  return 12;
}
