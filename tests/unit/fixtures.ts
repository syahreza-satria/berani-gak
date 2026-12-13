import type { Content } from "@/modules/content/types";
import type { Player } from "@/modules/players/types";

const DATE = "2026-01-01T00:00:00.000Z";

export function playerFixture(id: string, overrides: Partial<Player> = {}): Player {
  return {
    id,
    session_id: "session",
    name: id,
    is_active: true,
    turn_count: 0,
    created_at: DATE,
    updated_at: DATE,
    deleted_at: null,
    ...overrides,
  };
}

export function contentFixture(id: string, overrides: Partial<Content> = {}): Content {
  return {
    id,
    category_id: "cat-1",
    type: "truth",
    content: id,
    difficulty: "easy",
    is_default: false,
    is_active: true,
    created_at: DATE,
    updated_at: DATE,
    deleted_at: null,
    ...overrides,
  };
}
