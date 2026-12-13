import { pickRandom, type RandomSource } from "@/lib/random";
import type { Player } from "@/modules/players/types";

/**
 * Uniformly random among active players, never the previous one while somebody
 * else is available. Deliberately no round-robin or fairness weighting.
 */
export function selectPlayer(
  players: readonly Player[],
  previousPlayerId: string | null,
  random: RandomSource,
): Player | null {
  const active = players.filter((player) => player.is_active);
  const others = active.filter((player) => player.id !== previousPlayerId);
  return pickRandom(others.length > 0 ? others : active, random);
}
