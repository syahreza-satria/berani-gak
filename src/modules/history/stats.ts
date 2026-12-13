import type { Player } from "@/modules/players/types";
import type { GameHistoryEntry } from "./types";

export interface Totals {
  completed: number;
  skipped: number;
  abandoned: number;
  truth: number;
  dare: number;
}

export interface PlayerStats extends Totals {
  player: Player;
}

/** `truth` / `dare` count answered cards only (completed or skipped). */
export function computeTotals(entries: readonly GameHistoryEntry[]): Totals {
  const totals: Totals = { completed: 0, skipped: 0, abandoned: 0, truth: 0, dare: 0 };
  for (const entry of entries) {
    totals[entry.result] += 1;
    if (entry.result !== "abandoned") totals[entry.game_type] += 1;
  }
  return totals;
}

export function computePlayerStats(
  players: readonly Player[],
  entries: readonly GameHistoryEntry[],
): PlayerStats[] {
  return players
    .map((player) => ({
      player,
      ...computeTotals(entries.filter((entry) => entry.player_id === player.id)),
    }))
    .sort((a, b) => b.completed - a.completed || a.player.name.localeCompare(b.player.name));
}
