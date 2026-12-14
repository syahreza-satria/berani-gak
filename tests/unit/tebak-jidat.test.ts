import { describe, expect, it } from "vitest";
import { DECKS } from "@/data/tebak-jidat/words";
import {
  createMatch,
  createTiltReader,
  drawQueue,
  finishTurn,
  MIN_QUEUE,
  roundOf,
  screenUp,
  teamOf,
} from "@/modules/tebak-jidat/engine";

describe("tebak jidat", () => {
  it("has full decks without repeats", () => {
    for (const deck of DECKS) {
      expect(new Set(deck.words).size).toBe(deck.words.length);
      expect(deck.words.length).toBeGreaterThanOrEqual(MIN_QUEUE * 2);
      expect(deck.words.every(Boolean)).toBe(true);
    }
  });

  it("passes the turn around and adds up each team's score", () => {
    let match = createMatch("hewan", 60, 3);
    match = finishTurn(finishTurn(finishTurn(match, 4), 2), 0);
    expect(match.scores).toEqual([4, 2, 0]);
    expect(teamOf(match)).toBe(0);
    expect(roundOf(match)).toBe(2);
    expect(finishTurn(match, 1).scores).toEqual([5, 2, 0]);
  });

  it("leaves out seen words until the deck runs low", () => {
    const words = DECKS[0].words;
    const some = drawQueue(words, ["Gajah", "Sate"], Math.random);
    expect(some.queue).toHaveLength(words.length - 1);
    expect(some.queue).not.toContain("Gajah");

    const restart = drawQueue(words, [...words.slice(0, -1), "Sate"], Math.random);
    expect(restart.queue).toHaveLength(words.length);
    // Another deck's history is kept.
    expect(restart.used).toEqual(["Sate"]);
  });

  it("reads tipping down as correct and up as a skip, once per movement", () => {
    // Upright in portrait and in landscape.
    expect(screenUp(90, 0)).toBeCloseTo(0);
    expect(screenUp(0, 90)).toBeCloseTo(0);

    const read = createTiltReader();
    expect(read(-1)).toBeNull(); // not upright yet
    expect(read(0)).toBeNull();
    expect(read(screenUp(135, 0))).toBe("correct");
    expect(read(-0.9)).toBeNull();
    expect(read(0.1)).toBeNull();
    expect(read(screenUp(45, 0))).toBe("skip");
  });
});
