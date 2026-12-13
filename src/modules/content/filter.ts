import type { Content, ContentFilters } from "./types";

/** Library view: deleted cards are hidden, disabled ones are listed. */
export function filterContents(contents: readonly Content[], filters: ContentFilters): Content[] {
  const search = filters.search?.trim().toLowerCase();
  return contents.filter(
    (item) =>
      item.deleted_at === null &&
      (filters.type === undefined || item.type === filters.type) &&
      (filters.difficulty === undefined || item.difficulty === filters.difficulty) &&
      (filters.categoryId === undefined || item.category_id === filters.categoryId) &&
      (filters.categoryIds === undefined || filters.categoryIds.includes(item.category_id)) &&
      (filters.isActive === undefined || item.is_active === filters.isActive) &&
      (!search || item.content.toLowerCase().includes(search)),
  );
}
