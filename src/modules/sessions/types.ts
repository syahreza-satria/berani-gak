import type {
  ChallengeResult,
  ChallengeSnapshot,
  GamePhase,
  GameType,
  SessionSettings,
  SessionStatus,
} from "@/modules/game/types";

export interface GameSession {
  id: string;
  name: string;
  status: SessionStatus;
  phase: GamePhase | null;
  current_player_id: string | null;
  previous_player_id: string | null;
  current_content_id: string | null;
  current_game_type: GameType | null;
  current_snapshot: ChallengeSnapshot | null;
  last_result: ChallengeResult | null;
  turn_number: number;
  settings: SessionSettings;
  started_at: string | null;
  ended_at: string | null;
  created_at: string;
  updated_at: string;
}
