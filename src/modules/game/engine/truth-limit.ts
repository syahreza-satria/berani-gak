import { APP_CONFIG } from "@/config/app";
import type { GameHistoryEntry } from "@/modules/history/types";

/**
 * Whether the player has used up their truths in a row and must take a dare.
 * `entries` are one session's history in turn order. Skipped truths count, or
 * skipping would get around the rule. A changed card shares its turn number, so
 * each turn counts once.
 */
export function isTruthLocked(entries: GameHistoryEntry[], playerId: string): boolean {
  const turns = new Map<number, GameHistoryEntry["game_type"]>();
  for (const entry of entries) {
    if (entry.player_id === playerId) turns.set(entry.turn_number, entry.game_type);
  }
  const recent = [...turns.values()].slice(-APP_CONFIG.maxTruthsInARow);
  return recent.length === APP_CONFIG.maxTruthsInARow && recent.every((type) => type === "truth");
}
