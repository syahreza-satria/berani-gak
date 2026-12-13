import { AppError } from "@/lib/errors";
import type { Category } from "@/modules/categories/types";
import type { TruthOrDareDatabase } from "../database";

export class CategoryRepository {
  constructor(private readonly db: TruthOrDareDatabase) {}

  list() {
    return this.db.game_categories.orderBy("sort_order").toArray();
  }

  get(id: string) {
    return this.db.game_categories.get(id);
  }

  async require(id: string): Promise<Category> {
    const category = await this.get(id);
    if (!category) throw new AppError("NOT_FOUND", "Kategori itu sudah tidak ada.");
    return category;
  }

  add(category: Category) {
    return this.db.game_categories.add(category);
  }

  put(category: Category) {
    return this.db.game_categories.put(category);
  }

  delete(id: string) {
    return this.db.game_categories.delete(id);
  }
}
