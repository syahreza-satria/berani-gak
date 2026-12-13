import type { Category } from "@/modules/categories/types";
import type { Content } from "@/modules/content/types";
import type { TruthOrDareDatabase } from "../database";

/** Built-in category wording as shipped in seed version 1. */
const ENGLISH_CATEGORIES: Record<string, { name: string; description: string }> = {
  friendship: { name: "Friendship", description: "All about this crew." },
  "love-crush": { name: "Love & Crush", description: "Butterflies and confessions." },
  funny: { name: "Funny", description: "Here for the laughs." },
  personal: { name: "Personal", description: "Get to know each other." },
  embarrassing: { name: "Embarrassing", description: "Cringe, but make it fun." },
  random: { name: "Random", description: "Anything can happen." },
  challenge: { name: "Challenge", description: "Test your skills." },
  creativity: { name: "Creativity", description: "Invent, act, perform." },
};

/**
 * Seed version 1 → 2: English to Indonesian. Wording the host changed is kept,
 * as are on/off states, colors and game history. Runs inside the seed transaction.
 */
export async function translateBuiltIns(
  db: TruthOrDareDatabase,
  categories: Category[],
  contents: Content[],
): Promise<void> {
  for (const next of categories) {
    const current = await db.game_categories.get(next.id);
    const english = ENGLISH_CATEGORIES[next.slug];
    if (!current || !english) continue;
    await db.game_categories.put({
      ...current,
      name: current.name === english.name ? next.name : current.name,
      description: current.description === english.description ? next.description : current.description,
    });
  }

  for (const next of contents) {
    const current = await db.game_contents.get(next.id);
    if (!current) continue;
    const log = await db.content_history.where("content_id").equals(next.id).toArray();
    // Toggling a card also moves `updated_at`, so the audit log decides then.
    const textUntouched =
      current.updated_at === current.created_at ||
      (log.length > 0 && log.every((e) => e.old_value?.content === e.new_value?.content));
    if (textUntouched) await db.game_contents.put({ ...current, content: next.content });
  }
}
