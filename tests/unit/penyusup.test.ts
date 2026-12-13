import { describe, expect, it } from "vitest";
import { WORD_PAIRS } from "@/data/penyusup/words";
import {
  createRound,
  eliminate,
  guessWord,
  maxInfiltrators,
  speakingOrder,
  suggestRoles,
  wordFor,
  type Role,
  type Round,
} from "@/modules/penyusup/engine";

const random = Math.random;
const NAMES = ["Ani", "Budi", "Citra", "Dedi", "Eka"];
const start = () => createRound(NAMES, { penyusup: 1, buta: 1 }, ["Kopi", "Teh"], random);
const seatOf = (game: Round, role: Role) => game.seats.findIndex((s) => s.role === role && s.alive);

describe("penyusup", () => {
  it("has distinct word pairs", () => {
    const words = WORD_PAIRS.map((pair) => [...pair].sort().join("|"));
    expect(new Set(words).size).toBe(words.length);
    expect(WORD_PAIRS.every(([a, b]) => a !== b)).toBe(true);
  });

  it("suggests roles that leave civilians in the majority", () => {
    for (let players = 3; players <= 20; players++) {
      const { penyusup, buta } = suggestRoles(players);
      expect(penyusup + buta).toBeLessThanOrEqual(maxInfiltrators(players));
    }
  });

  it("deals the roles and words, never starting with the blind player", () => {
    for (let n = 0; n < 50; n++) {
      const game = start();
      expect(game.seats.map((s) => s.role).sort()).toEqual(["buta", "penyusup", "warga", "warga", "warga"]);
      expect(wordFor(game, seatOf(game, "buta"))).toBeNull();
      expect(wordFor(game, seatOf(game, "warga"))).not.toBe(wordFor(game, seatOf(game, "penyusup")));
      expect(speakingOrder(game)[0]).not.toBe(seatOf(game, "buta"));
    }
  });

  it("lets civilians win once every infiltrator is out", () => {
    let game = start();
    game = eliminate(game, seatOf(game, "penyusup"), random);
    expect(game).toMatchObject({ phase: "discussing", round: 2 });

    game = eliminate(game, seatOf(game, "buta"), random);
    expect(game.phase).toBe("guessing");
    expect(guessWord(game, "salah", random)).toMatchObject({ phase: "finished", winner: "warga" });
  });

  it("lets the blind player win by guessing the civilians' word", () => {
    let game = start();
    game = eliminate(game, seatOf(game, "buta"), random);
    expect(guessWord(game, ` ${game.words.warga.toUpperCase()}! `, random)).toMatchObject({ winner: "buta" });
  });

  it("lets infiltrators win when one civilian is left", () => {
    let game = start();
    game = eliminate(game, seatOf(game, "warga"), random);
    game = eliminate(game, seatOf(game, "warga"), random);
    expect(game).toMatchObject({ phase: "finished", winner: "penyusup" });
  });
});
