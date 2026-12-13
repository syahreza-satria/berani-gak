import type { Difficulty } from "@/modules/game/types";

/** Built-in prompts keyed by category slug. Only ever append within a list. */
export type SeedPrompts = Record<string, Record<Difficulty, string[]>>;
