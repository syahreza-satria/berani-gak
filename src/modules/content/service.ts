import type { TruthOrDareDatabase } from "@/infrastructure/database/database";
import { CategoryRepository } from "@/infrastructure/database/repositories/category-repository";
import { ContentRepository } from "@/infrastructure/database/repositories/content-repository";
import { AppError, validate } from "@/lib/errors";
import { createId, nowIso } from "@/lib/ids";
import { defaultRandom, type RandomSource } from "@/lib/random";
import { selectContent } from "@/modules/game/engine/select-content";
import { filterContents } from "./filter";
import { contentInputSchema, type ContentInput } from "./schemas";
import type { Content, ContentFilters } from "./types";

export function createContentService(db: TruthOrDareDatabase, random: RandomSource = defaultRandom) {
  const contents = new ContentRepository(db);
  const categories = new CategoryRepository(db);

  /** Content changes and their audit row always commit together. */
  const inContentTransaction = (work: () => Promise<void>) =>
    db.transaction("rw", db.game_contents, db.game_categories, db.content_history, work);

  return {
    async getContents(filters: ContentFilters = {}): Promise<Content[]> {
      return filterContents(await contents.list(), filters);
    },

    async createContent(data: ContentInput): Promise<void> {
      const value = validate(contentInputSchema, data);
      await inContentTransaction(async () => {
        await categories.require(value.category_id);
        const now = nowIso();
        const content: Content = {
          ...value,
          id: createId(),
          is_default: false,
          created_at: now,
          updated_at: now,
          deleted_at: null,
        };
        await contents.add(content);
        await contents.logChange("created", null, content);
      });
    },

    async updateContent(id: string, data: ContentInput): Promise<void> {
      const value = validate(contentInputSchema, data);
      await inContentTransaction(async () => {
        const current = await contents.require(id);
        await categories.require(value.category_id);
        const next = { ...current, ...value, updated_at: nowIso() };
        await contents.put(next);
        await contents.logChange("updated", current, next);
      });
    },

    async deleteContent(id: string): Promise<void> {
      await inContentTransaction(async () => {
        const current = await contents.require(id);
        if (current.is_default) {
          throw new AppError("BUILT_IN", "Kartu bawaan tidak bisa dihapus. Nonaktifkan saja.");
        }
        const now = nowIso();
        const next = { ...current, deleted_at: now, updated_at: now };
        await contents.put(next);
        await contents.logChange("deleted", current, next);
      });
    },

    async toggleContent(id: string): Promise<void> {
      await inContentTransaction(async () => {
        const current = await contents.require(id);
        const next = { ...current, is_active: !current.is_active, updated_at: nowIso() };
        await contents.put(next);
        await contents.logChange(next.is_active ? "enabled" : "disabled", current, next);
      });
    },

    /** Cards in disabled categories are never drawn. */
    async getRandomContent(filters: ContentFilters): Promise<Content | null> {
      const enabled = new Set((await categories.list()).filter((c) => c.is_active).map((c) => c.id));
      const pool = (await contents.list()).filter((c) => enabled.has(c.category_id));
      return selectContent(pool, filters, random);
    },
  };
}
