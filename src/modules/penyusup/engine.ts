import { pickRandom, type RandomSource } from "@/lib/random";

export const MIN_PLAYERS = 3;
export const MAX_PLAYERS = 20;

/** Shown to players as Civilian ("warga"), Undercover ("penyusup") and Mr. White ("buta", no word). */
export type Role = "warga" | "penyusup" | "buta";

export interface Seat {
  name: string;
  role: Role;
  alive: boolean;
}

export interface Round {
  seats: Seat[];
  words: { warga: string; penyusup: string };
  phase: "dealing" | "discussing" | "guessing" | "finished";
  /** Who is looking at their word while dealing. */
  dealIndex: number;
  round: number;
  /** Who gives the first clue this round. */
  starter: number;
  /** The seat voted out last, if any. */
  lastOut: number | null;
  winner: Role | null;
}

export interface RoleCounts {
  penyusup: number;
  buta: number;
}

/** Civilians must always outnumber everyone else at the start. */
export const maxInfiltrators = (players: number) => Math.floor((players - 1) / 2);

export function suggestRoles(players: number): RoleCounts {
  if (players >= 10) return { penyusup: 3, buta: 1 };
  if (players >= 7) return { penyusup: 2, buta: 1 };
  if (players >= 5) return { penyusup: 1, buta: 1 };
  return { penyusup: 1, buta: 0 };
}

function shuffle<T>(items: readonly T[], random: RandomSource): T[] {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.min(Math.floor(random() * (i + 1)), i);
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

/** The blind player never starts: with no word there is nothing to copy. */
function pickStarter(seats: Seat[], random: RandomSource): number {
  const candidates = seats.flatMap((seat, i) => (seat.alive && seat.role !== "buta" ? [i] : []));
  return pickRandom(candidates, random) ?? 0;
}

export function createRound(
  names: string[],
  counts: RoleCounts,
  pair: readonly [string, string],
  random: RandomSource,
): Round {
  const roles = shuffle<Role>(
    names.map((_, i) => (i < counts.penyusup ? "penyusup" : i < counts.penyusup + counts.buta ? "buta" : "warga")),
    random,
  );
  const seats = names.map((name, i) => ({ name, role: roles[i], alive: true }));
  const [warga, penyusup] = shuffle(pair, random);
  return {
    seats,
    words: { warga, penyusup },
    phase: "dealing",
    dealIndex: 0,
    round: 1,
    starter: pickStarter(seats, random),
    lastOut: null,
    winner: null,
  };
}

/** The word a seat is shown, or `null` for the blind player. */
export function wordFor(game: Round, index: number): string | null {
  const { role } = game.seats[index];
  return role === "buta" ? null : game.words[role];
}

/** Seats still in, in the order they give clues. */
export function speakingOrder(game: Round): number[] {
  return game.seats
    .map((_, offset) => (game.starter + offset) % game.seats.length)
    .filter((i) => game.seats[i].alive);
}

/** Ends the game if one side has won, otherwise opens the next round. */
function settle(game: Round, random: RandomSource): Round {
  const alive = game.seats.filter((seat) => seat.alive);
  const civilians = alive.filter((seat) => seat.role === "warga").length;
  if (civilians === alive.length) return { ...game, phase: "finished", winner: "warga" };
  if (civilians <= 1) return { ...game, phase: "finished", winner: "penyusup" };
  return { ...game, phase: "discussing", round: game.round + 1, starter: pickStarter(game.seats, random) };
}

export function eliminate(game: Round, index: number, random: RandomSource): Round {
  const seats = game.seats.map((seat, i) => (i === index ? { ...seat, alive: false } : seat));
  const next: Round = { ...game, seats, lastOut: index };
  // The blind player gets one guess before the votes are counted.
  return seats[index].role === "buta" ? { ...next, phase: "guessing" } : settle(next, random);
}

const normalize = (text: string) => text.toLocaleLowerCase("id-ID").replace(/[^\p{L}\p{N}]/gu, "");

export function guessWord(game: Round, guess: string, random: RandomSource): Round {
  if (normalize(guess) === normalize(game.words.warga)) return { ...game, phase: "finished", winner: "buta" };
  return settle(game, random);
}
