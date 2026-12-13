import { pickRandom, type RandomSource } from "@/lib/random";
import type { Content, ContentFilters } from "@/modules/content/types";

/**
 * Strict matching: every given filter must hold. There is no fallback to another
 * category or difficulty; an empty result is the caller's empty state.
 */
export function eligibleContents(contents: readonly Content[], filters: ContentFilters): Content[] {
  return contents.filter(
    (item) =>
      item.is_active &&
      item.deleted_at === null &&
      (filters.type === undefined || item.type === filters.type) &&
      (filters.difficulty === undefined || item.difficulty === filters.difficulty) &&
      (filters.categoryId === undefined || item.category_id === filters.categoryId) &&
      (filters.categoryIds === undefined || filters.categoryIds.includes(item.category_id)),
  );
}

/** Repeats are allowed: no memory of what was already played. */
export function selectContent(
  contents: readonly Content[],
  filters: ContentFilters,
  random: RandomSource,
): Content | null {
  return pickRandom(eligibleContents(contents, filters), random);
}
