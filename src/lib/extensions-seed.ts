import type { DatabaseSchema } from "./types";
import { ensureSystemVoiceChannels } from "./voice-channels";

/**
 * Ensures new collections exist as empty arrays when migrating an existing runtime-db.json.
 * Never inserts mock or sample rows.
 */
export function ensureExtendedCollections(db: DatabaseSchema): boolean {
  let mutated = false;
  if (!db.scrimSlots) {
    db.scrimSlots = [];
    mutated = true;
  }
  if (!db.matchChats) {
    db.matchChats = [];
    mutated = true;
  }
  if (!db.povSubmissions) {
    db.povSubmissions = [];
    mutated = true;
  }
  if (!db.authTokens) {
    db.authTokens = [];
    mutated = true;
  }
  if (!db.disputes) {
    db.disputes = [];
    mutated = true;
  }
  if (!db.newsPosts) {
    db.newsPosts = [];
    mutated = true;
  }
  if (ensureSystemVoiceChannels(db)) {
    mutated = true;
  }
  return mutated;
}
