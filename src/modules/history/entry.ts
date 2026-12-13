import { AppError } from "@/lib/errors";
import { createId, nowIso } from "@/lib/ids";
import type { ChallengeResult } from "@/modules/game/types";
import type { GameSession } from "@/modules/sessions/types";
import type { GameHistoryEntry } from "./types";

/** Freezes the card on screen into an immutable history row. */
export function buildHistoryEntry(session: GameSession, result: ChallengeResult): GameHistoryEntry {
  const { current_player_id, current_snapshot, current_game_type } = session;
  if (!current_player_id || !current_snapshot || !current_game_type) {
    throw new AppError("INVALID_STATE", "Tidak ada kartu untuk dicatat.");
  }
  return {
    id: createId(),
    session_id: session.id,
    player_id: current_player_id,
    content_id: session.current_content_id,
    content_text: current_snapshot.content_text,
    category_name: current_snapshot.category_name,
    game_type: current_game_type,
    difficulty: current_snapshot.difficulty,
    result,
    turn_number: session.turn_number,
    played_at: nowIso(),
  };
}
