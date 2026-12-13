import { AppError } from "@/lib/errors";
import { createId, nowIso } from "@/lib/ids";
import type { Content, ContentAction } from "@/modules/content/types";
import type { Difficulty, GameType } from "@/modules/game/types";
import type { TruthOrDareDatabase } from "../database";

export class ContentRepository {
  constructor(private readonly db: TruthOrDareDatabase) {}

  list() {
    return this.db.game_contents.orderBy("created_at").toArray();
  }

  listByTypeAndDifficulty(type: GameType, difficulty: Difficulty) {
    return this.db.game_contents.where("[type+difficulty]").equals([type, difficulty]).toArray();
  }

  listByCategory(categoryId: string) {
    return this.db.game_contents.where("category_id").equals(categoryId).toArray();
  }

  async require(id: string): Promise<Content> {
    const content = await this.db.game_contents.get(id);
    if (!content || content.deleted_at !== null) {
      throw new AppError("NOT_FOUND", "Kartu itu sudah tidak ada.");
    }
    return content;
  }

  add(content: Content) {
    return this.db.game_contents.add(content);
  }

  put(content: Content) {
    return this.db.game_contents.put(content);
  }

  logChange(action: ContentAction, oldValue: Content | null, newValue: Content | null) {
    return this.db.content_history.add({
      id: createId(),
      content_id: (newValue ?? oldValue)!.id,
      action,
      old_value: oldValue,
      new_value: newValue,
      created_at: nowIso(),
    });
  }
}
