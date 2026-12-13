import { DARE_PROMPTS } from "@/data/dare";
import { DEFAULT_CATEGORIES, type SeedCategory } from "@/data/categories";
import { TRUTH_PROMPTS } from "@/data/truth";
import { nowIso } from "@/lib/ids";
import type { Category } from "@/modules/categories/types";
import type { Content } from "@/modules/content/types";
import { DIFFICULTIES, type GameType } from "@/modules/game/types";
import type { TruthOrDareDatabase } from "./database";
import { translateBuiltIns } from "./migrations/translate-built-ins";

/** Bump when built-in prompts are appended or reworded, so existing installs receive them. */
export const SEED_VERSION = 3;
export const SEED_VERSION_KEY = "seed_version";

/** Fixed timestamp: `updated_at !== created_at` then means "the host edited it". */
const SEED_DATE = "2026-01-01T00:00:00.000Z";

/**
 * Deterministic IDs keep built-in records identical on every device, so backups
 * merge cleanly. Kind 1 = category, 2 = content.
 */
function seedId(kind: 1 | 2, n: number): string {
  return `${kind}0000000-0000-4000-8000-${n.toString(16).padStart(12, "0")}`;
}

export function buildSeedCategories(): Category[] {
  return DEFAULT_CATEGORIES.map(({ slug, name, description, color }, index) => ({
    slug,
    name,
    description,
    color,
    id: seedId(1, index + 1),
    is_default: true,
    is_active: true,
    sort_order: index,
    created_at: SEED_DATE,
    updated_at: SEED_DATE,
  }));
}

const seedCategoryIds = (matches: (category: SeedCategory) => boolean) =>
  new Set(DEFAULT_CATEGORIES.flatMap((category, index) => (matches(category) ? [seedId(1, index + 1)] : [])));

/** Built-in categories that a new game must not select on its own. */
export const OPT_IN_CATEGORY_IDS = seedCategoryIds((category) => category.optIn === true);

/** Built-in categories that data from an older seed version cannot know about. */
export function categoriesAddedSince(version: number): Category[] {
  const ids = seedCategoryIds((category) => (category.since ?? 1) > version);
  return buildSeedCategories().filter((category) => ids.has(category.id));
}

export function buildSeedContents(): Content[] {
  const sources: [GameType, typeof TRUTH_PROMPTS][] = [
    ["truth", TRUTH_PROMPTS],
    ["dare", DARE_PROMPTS],
  ];

  return sources.flatMap(([type, prompts], typeIndex) =>
    DEFAULT_CATEGORIES.flatMap((category, categoryIndex) =>
      DIFFICULTIES.flatMap((difficulty, difficultyIndex) =>
        (prompts[category.slug]?.[difficulty] ?? []).map((content, index) => ({
          // Position-encoded: type, category, difficulty, index.
          id: seedId(
            2,
            (typeIndex + 1) * 0x1000000 + (categoryIndex + 1) * 0x10000 + (difficultyIndex + 1) * 0x100 + index,
          ),
          category_id: seedId(1, categoryIndex + 1),
          type,
          content,
          difficulty,
          is_default: true,
          is_active: true,
          created_at: SEED_DATE,
          updated_at: SEED_DATE,
          deleted_at: null,
        })),
      ),
    ),
  );
}

/**
 * Inserts missing built-in records. Wording the host changed is never overwritten, so
 * edits survive app updates. Safe to call on every start.
 */
export async function ensureSeeded(db: TruthOrDareDatabase): Promise<void> {
  const tables = [db.game_categories, db.game_contents, db.app_settings, db.content_history];
  await db.transaction("rw", tables, async () => {
    const current = await db.app_settings.get(SEED_VERSION_KEY);
    if (typeof current?.value === "number" && current.value >= SEED_VERSION) return;

    const isFirstRun = current === undefined;
    const installed = typeof current?.value === "number" ? current.value : 0;
    const categories = buildSeedCategories();
    const existingCategories = new Set(await db.game_categories.toCollection().primaryKeys());

    // Only categories this install has never had, so deleted ones are not revived.
    const introduced = isFirstRun ? categories : categoriesAddedSince(installed);
    await db.game_categories.bulkPut(introduced.filter((c) => !existingCategories.has(c.id)));

    if (installed === 1) await translateBuiltIns(db, categories, buildSeedContents());

    // A category the host deleted stays deleted, along with any new prompts for it.
    const availableCategories = new Set(await db.game_categories.toCollection().primaryKeys());
    const existingContents = new Set(await db.game_contents.toCollection().primaryKeys());
    await db.game_contents.bulkAdd(
      buildSeedContents().filter(
        (c) => !existingContents.has(c.id) && availableCategories.has(c.category_id),
      ),
    );

    await db.app_settings.put({ key: SEED_VERSION_KEY, value: SEED_VERSION, updated_at: nowIso() });
  });
}
