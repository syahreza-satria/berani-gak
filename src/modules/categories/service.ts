import type { TruthOrDareDatabase } from "@/infrastructure/database/database";
import { CategoryRepository } from "@/infrastructure/database/repositories/category-repository";
import { ContentRepository } from "@/infrastructure/database/repositories/content-repository";
import { AppError, validate } from "@/lib/errors";
import { createId, nowIso } from "@/lib/ids";
import { categoryInputSchema, slugify, type CategoryInput } from "./schemas";
import type { Category } from "./types";

export function createCategoryService(db: TruthOrDareDatabase) {
  const categories = new CategoryRepository(db);
  const contents = new ContentRepository(db);

  function uniqueSlug(name: string, all: Category[], ownId?: string): string {
    const taken = new Set(all.filter((c) => c.id !== ownId).map((c) => c.slug));
    const base = slugify(name);
    let slug = base;
    for (let n = 2; taken.has(slug); n++) slug = `${base}-${n}`;
    return slug;
  }

  function assertUniqueName(name: string, all: Category[], ownId?: string) {
    if (all.some((c) => c.id !== ownId && c.name.toLowerCase() === name.toLowerCase())) {
      throw new AppError("VALIDATION", "Sudah ada kategori dengan nama itu.");
    }
  }

  return {
    getCategories: (): Promise<Category[]> => categories.list(),

    async createCategory(data: CategoryInput): Promise<void> {
      const value = validate(categoryInputSchema, data);
      await db.transaction("rw", db.game_categories, async () => {
        const all = await categories.list();
        assertUniqueName(value.name, all);
        const now = nowIso();
        await categories.add({
          ...value,
          id: createId(),
          slug: uniqueSlug(value.name, all),
          is_default: false,
          sort_order: Math.max(-1, ...all.map((c) => c.sort_order)) + 1,
          created_at: now,
          updated_at: now,
        });
      });
    },

    async updateCategory(id: string, data: CategoryInput): Promise<void> {
      const value = validate(categoryInputSchema, data);
      await db.transaction("rw", db.game_categories, async () => {
        const current = await categories.require(id);
        const all = await categories.list();
        assertUniqueName(value.name, all, id);
        await categories.put({
          ...current,
          ...value,
          slug: value.name === current.name ? current.slug : uniqueSlug(value.name, all, id),
          updated_at: nowIso(),
        });
      });
    },

    /**
     * Refused while cards still use the category, unless `reassignTo` names a
     * category to move them to first. Both happen in one transaction.
     */
    async deleteCategory(id: string, options: { reassignTo?: string } = {}): Promise<void> {
      await db.transaction("rw", db.game_categories, db.game_contents, db.content_history, async () => {
        await categories.require(id);
        const referencing = await contents.listByCategory(id);
        const live = referencing.filter((c) => c.deleted_at === null);

        if (live.length > 0) {
          const target = options.reassignTo;
          if (!target || target === id) {
            throw new AppError(
              "CATEGORY_IN_USE",
              `Masih ada ${live.length} kartu di kategori ini.`,
            );
          }
          await categories.require(target);
          for (const card of referencing) {
            const next = { ...card, category_id: target, updated_at: nowIso() };
            await contents.put(next);
            if (card.deleted_at === null) await contents.logChange("updated", card, next);
          }
        }
        await categories.delete(id);
      });
    },

    async toggleCategory(id: string): Promise<void> {
      await db.transaction("rw", db.game_categories, async () => {
        const current = await categories.require(id);
        await categories.put({ ...current, is_active: !current.is_active, updated_at: nowIso() });
      });
    },
  };
}
