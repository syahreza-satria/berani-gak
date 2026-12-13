export const GAME_TYPES = ["truth", "dare"] as const;
export type GameType = (typeof GAME_TYPES)[number];

export const DIFFICULTIES = ["easy", "medium", "hard"] as const;
export type Difficulty = (typeof DIFFICULTIES)[number];

export const SESSION_STATUSES = ["setup", "playing", "completed"] as const;
export type SessionStatus = (typeof SESSION_STATUSES)[number];

/** Durable step inside a `playing` session. Animation state is not stored here. */
export const GAME_PHASES = [
  "selecting_player",
  "choosing_type",
  "revealing_content",
  "active_challenge",
  "recording_result",
] as const;
export type GamePhase = (typeof GAME_PHASES)[number];

export const CHALLENGE_RESULTS = ["completed", "skipped", "abandoned"] as const;
export type ChallengeResult = (typeof CHALLENGE_RESULTS)[number];

export interface SessionSettings {
  difficulty: Difficulty;
  category_ids: string[];
}

/** The card exactly as it was revealed. Later edits to the content never touch it. */
export interface ChallengeSnapshot {
  content_text: string;
  category_name: string;
  category_color: string;
  difficulty: Difficulty;
}
