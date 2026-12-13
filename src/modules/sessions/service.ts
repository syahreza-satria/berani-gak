import type { TruthOrDareDatabase } from "@/infrastructure/database/database";
import { CategoryRepository } from "@/infrastructure/database/repositories/category-repository";
import { SessionRepository } from "@/infrastructure/database/repositories/session-repository";
import { OPT_IN_CATEGORY_IDS } from "@/infrastructure/database/seed";
import { AppError, validate } from "@/lib/errors";
import { createId, nowIso } from "@/lib/ids";
import type { SessionSettings } from "@/modules/game/types";
import { sessionNameSchema, sessionSettingsSchema } from "./schemas";
import type { GameSession } from "./types";

const PREFERENCES_KEY = "last_game_settings";

export function createSessionService(db: TruthOrDareDatabase) {
  const sessions = new SessionRepository(db);
  const categories = new CategoryRepository(db);

  /** Last used settings, minus categories that have since been removed. */
  async function initialSettings(): Promise<SessionSettings> {
    const activeIds = (await categories.list()).filter((c) => c.is_active).map((c) => c.id);
    const saved = sessionSettingsSchema.safeParse((await db.app_settings.get(PREFERENCES_KEY))?.value);
    const remembered = saved.success ? saved.data.category_ids.filter((id) => activeIds.includes(id)) : [];
    return {
      difficulty: saved.success ? saved.data.difficulty : "easy",
      category_ids: remembered.length > 0 ? remembered : activeIds.filter((id) => !OPT_IN_CATEGORY_IDS.has(id)),
    };
  }

  return {
    getSession: (id: string) => sessions.get(id),
    getOpenSession: () => sessions.findOpen(),
    getActiveSession: () => sessions.findPlaying(),

    /** Returns the draft or running game, creating a draft when there is neither. */
    async openDraft(): Promise<GameSession> {
      return db.transaction("rw", db.game_sessions, db.game_categories, db.app_settings, async () => {
        const open = await sessions.findOpen();
        if (open) return open;

        const now = nowIso();
        const date = new Date().toLocaleDateString("id-ID", { day: "numeric", month: "short" });
        const draft: GameSession = {
          id: createId(),
          name: `Malam Keakraban ${date}`,
          status: "setup",
          phase: null,
          current_player_id: null,
          previous_player_id: null,
          current_content_id: null,
          current_game_type: null,
          current_snapshot: null,
          last_result: null,
          turn_number: 0,
          settings: await initialSettings(),
          started_at: null,
          ended_at: null,
          created_at: now,
          updated_at: now,
        };
        await sessions.add(draft);
        return draft;
      });
    },

    async renameSession(id: string, name: string): Promise<void> {
      const value = validate(sessionNameSchema, name);
      await db.transaction("rw", db.game_sessions, async () => {
        await sessions.update(await sessions.require(id), { name: value });
      });
    },

    /** Allowed before and during a game. A card already on screen is unaffected. */
    async updateSettings(id: string, settings: SessionSettings): Promise<void> {
      const value = validate(sessionSettingsSchema, settings);
      await db.transaction("rw", db.game_sessions, db.app_settings, async () => {
        const session = await sessions.require(id);
        if (session.status === "completed") {
          throw new AppError("INVALID_STATE", "Permainan ini sudah selesai.");
        }
        await sessions.update(session, { settings: value });
        await db.app_settings.put({ key: PREFERENCES_KEY, value, updated_at: nowIso() });
      });
    },
  };
}
