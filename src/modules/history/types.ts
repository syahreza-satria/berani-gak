import type { ChallengeResult, Difficulty, GameType } from "@/modules/game/types";

export interface GameHistoryEntry {
  id: string;
  session_id: string;
  player_id: string;
  content_id: string | null;
  content_text: string;
  category_name: string;
  game_type: GameType;
  difficulty: Difficulty;
  result: ChallengeResult;
  turn_number: number;
  played_at: string;
}
