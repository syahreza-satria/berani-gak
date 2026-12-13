import { describe, expect, it } from "vitest";
import { z } from "zod";
import { buildSeedCategories, buildSeedContents } from "@/infrastructure/database/seed";
import { DIFFICULTIES, GAME_TYPES } from "@/modules/game/types";

describe("built-in content", () => {
  const categories = buildSeedCategories();
  const contents = buildSeedContents();

  it("has valid, unique IDs", () => {
    const ids = [...categories, ...contents].map((row) => row.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(ids.every((id) => z.uuid().safeParse(id).success)).toBe(true);
  });

  it("covers every category, type and difficulty so no default setup is empty", () => {
    for (const category of categories) {
      for (const type of GAME_TYPES) {
        for (const difficulty of DIFFICULTIES) {
          const count = contents.filter(
            (c) => c.category_id === category.id && c.type === type && c.difficulty === difficulty,
          ).length;
          expect(count, `${category.slug}/${type}/${difficulty}`).toBeGreaterThanOrEqual(2);
        }
      }
    }
  });
});
