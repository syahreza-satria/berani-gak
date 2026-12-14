/** Pure rules of Tebak Jidat: whose turn it is, the word order and the tilt gesture. */
import type { DeckId } from "@/data/tebak-jidat/words";
import type { RandomSource } from "@/lib/random";

export const MIN_TEAMS = 2;
export const MAX_TEAMS = 6;
export const TURN_SECONDS = [30, 60, 90] as const;
/** Below this many unused words the deck starts over, so a turn never runs dry. */
export const MIN_QUEUE = 20;

export interface Match {
  deck: DeckId;
  seconds: number;
  scores: number[];
  /** Turns already played. */
  turn: number;
}

export type Answer = "correct" | "skip";

export const createMatch = (deck: DeckId, seconds: number, teams: number): Match => ({
  deck,
  seconds,
  scores: Array.from({ length: teams }, () => 0),
  turn: 0,
});

export const teamOf = (match: Match) => match.turn % match.scores.length;
export const roundOf = (match: Match) => Math.floor(match.turn / match.scores.length) + 1;

export function finishTurn(match: Match, correct: number): Match {
  const team = teamOf(match);
  return {
    ...match,
    turn: match.turn + 1,
    scores: match.scores.map((score, i) => (i === team ? score + correct : score)),
  };
}

/**
 * The words for one turn, shuffled, leaving out those already seen. `used`
 * comes back emptied of this deck's words when too few were left.
 */
export function drawQueue(words: readonly string[], used: readonly string[], random: RandomSource) {
  const seen = new Set(used);
  let queue = words.filter((word) => !seen.has(word));
  let kept = [...used];
  if (queue.length < Math.min(MIN_QUEUE, words.length)) {
    queue = [...words];
    kept = used.filter((word) => !words.includes(word));
  }
  for (let i = queue.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [queue[i], queue[j]] = [queue[j], queue[i]];
  }
  return { queue, used: kept };
}

/**
 * How much the screen faces the ceiling: 1 flat on its back, -1 face down,
 * 0 upright. Portrait and landscape give the same value.
 */
export function screenUp(beta: number, gamma: number): number {
  const radians = Math.PI / 180;
  return Math.cos(beta * radians) * Math.cos(gamma * radians);
}

const UPRIGHT = 0.35;
const TILTED = 0.6;

/**
 * Turns readings into answers: tipping the screen to the floor is correct, to
 * the ceiling is a skip. The phone must come back upright between answers.
 */
export function createTiltReader() {
  let armed = false;
  return (facing: number): Answer | null => {
    if (Math.abs(facing) < UPRIGHT) {
      armed = true;
      return null;
    }
    if (!armed || Math.abs(facing) < TILTED) return null;
    armed = false;
    return facing < 0 ? "correct" : "skip";
  };
}
