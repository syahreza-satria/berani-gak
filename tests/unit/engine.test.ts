import { describe, expect, it } from "vitest";
import { eligibleContents, selectContent } from "@/modules/game/engine/select-content";
import { selectPlayer } from "@/modules/game/engine/select-player";
import { canTransition, transition } from "@/modules/game/engine/state-machine";
import { contentFixture, playerFixture } from "./fixtures";

/** Deterministic sweep over the whole [0, 1) range. */
const sweep = Array.from({ length: 50 }, (_, i) => i / 50);

describe("selectPlayer", () => {
  const players = [playerFixture("a"), playerFixture("b"), playerFixture("c")];

  it("can pick any active player on the first turn", () => {
    const picked = new Set(sweep.map((r) => selectPlayer(players, null, () => r)!.id));
    expect(picked).toEqual(new Set(["a", "b", "c"]));
  });

  it("never repeats the previous player while another is active", () => {
    const picked = new Set(sweep.map((r) => selectPlayer(players, "b", () => r)!.id));
    expect(picked).toEqual(new Set(["a", "c"]));
  });

  it("picks the only active player even if they just played", () => {
    const solo = [playerFixture("a"), playerFixture("b", { is_active: false })];
    expect(selectPlayer(solo, "a", () => 0.99)!.id).toBe("a");
  });

  it("ignores inactive players and returns null when none are left", () => {
    const inactive = [playerFixture("a", { is_active: false })];
    expect(selectPlayer(inactive, null, () => 0)).toBeNull();
  });

  it("stays in range if the random source returns 1", () => {
    expect(selectPlayer(players, null, () => 1)!.id).toBe("c");
  });
});

describe("selectContent", () => {
  const match = contentFixture("match");
  const pool = [
    match,
    contentFixture("other-type", { type: "dare" }),
    contentFixture("other-level", { difficulty: "hard" }),
    contentFixture("other-category", { category_id: "cat-2" }),
    contentFixture("disabled", { is_active: false }),
    contentFixture("deleted", { deleted_at: "2026-01-02T00:00:00.000Z" }),
  ];
  const filters = { type: "truth", difficulty: "easy", categoryIds: ["cat-1"] } as const;
  const mutable = { ...filters, categoryIds: [...filters.categoryIds] };

  it("only offers active cards matching type, difficulty and category", () => {
    expect(eligibleContents(pool, mutable).map((c) => c.id)).toEqual(["match"]);
  });

  it("allows the same card again", () => {
    expect(selectContent(pool, mutable, () => 0)).toBe(match);
    expect(selectContent(pool, mutable, () => 0)).toBe(match);
  });

  it("returns null instead of relaxing a filter", () => {
    expect(selectContent(pool, { ...mutable, difficulty: "medium" }, () => 0)).toBeNull();
    expect(selectContent(pool, { ...mutable, categoryIds: [] }, () => 0)).toBeNull();
  });
});

describe("state machine", () => {
  it("walks a full turn", () => {
    let phase = transition("selecting_player", "select_player");
    phase = transition(phase, "choose_type");
    phase = transition(phase, "reveal_content");
    phase = transition(phase, "record_result");
    expect(phase).toBe("recording_result");
    expect(transition(phase, "select_player")).toBe("choosing_type");
  });

  it("rejects out-of-order actions", () => {
    expect(() => transition("choosing_type", "record_result")).toThrow();
    expect(() => transition("active_challenge", "select_player")).toThrow();
    expect(() => transition(null, "select_player")).toThrow();
    expect(canTransition("active_challenge", "choose_type")).toBe(false);
  });
});
