import { AppError } from "@/lib/errors";
import type { GamePhase } from "@/modules/game/types";

export type GameAction =
  | "select_player"
  | "choose_type"
  | "reveal_content"
  | "change_content"
  | "record_result"
  | "reset_turn";

const TRANSITIONS: Record<GamePhase, Partial<Record<GameAction, GamePhase>>> = {
  selecting_player: { select_player: "choosing_type" },
  choosing_type: { choose_type: "revealing_content", reset_turn: "selecting_player" },
  revealing_content: {
    // The host may switch between truth and dare until a card is shown.
    choose_type: "revealing_content",
    reveal_content: "active_challenge",
    reset_turn: "selecting_player",
  },
  active_challenge: {
    change_content: "active_challenge",
    record_result: "recording_result",
    reset_turn: "selecting_player",
  },
  recording_result: { select_player: "choosing_type" },
};

export function canTransition(phase: GamePhase | null, action: GameAction): boolean {
  return phase !== null && TRANSITIONS[phase][action] !== undefined;
}

export function transition(phase: GamePhase | null, action: GameAction): GamePhase {
  const next = phase === null ? undefined : TRANSITIONS[phase][action];
  if (!next) {
    throw new AppError("INVALID_STATE", "Aksi itu belum bisa dilakukan sekarang.");
  }
  return next;
}
