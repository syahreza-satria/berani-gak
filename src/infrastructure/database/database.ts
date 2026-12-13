import Dexie, { type EntityTable } from "dexie";
import type { Category } from "@/modules/categories/types";
import type { Content, ContentHistoryEntry } from "@/modules/content/types";
import type { GameHistoryEntry } from "@/modules/history/types";
import type { Player } from "@/modules/players/types";
import type { GameSession } from "@/modules/sessions/types";
import type { AppSetting } from "@/modules/settings/types";
import { applyMigrations } from "./migrations";

export const DATABASE_NAME = "truth-or-dare";

export class TruthOrDareDatabase extends Dexie {
  game_sessions!: EntityTable<GameSession, "id">;
  session_players!: EntityTable<Player, "id">;
  game_categories!: EntityTable<Category, "id">;
  game_contents!: EntityTable<Content, "id">;
  game_history!: EntityTable<GameHistoryEntry, "id">;
  app_settings!: EntityTable<AppSetting, "key">;
  content_history!: EntityTable<ContentHistoryEntry, "id">;

  constructor(name: string = DATABASE_NAME) {
    super(name);
    applyMigrations(this);
  }
}

export const db = new TruthOrDareDatabase();
