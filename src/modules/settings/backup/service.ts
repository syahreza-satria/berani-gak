import type { TruthOrDareDatabase } from "@/infrastructure/database/database";
import { buildSeedContents, categoriesAddedSince, ensureSeeded, SEED_VERSION, SEED_VERSION_KEY } from "@/infrastructure/database/seed";
import { AppError, validate } from "@/lib/errors";
import { nowIso } from "@/lib/ids";
import { PENYUSUP_GAME_KEY } from "@/modules/penyusup/service";
import { JIDAT_GAME_KEY } from "@/modules/tebak-jidat/service";
import type { Content } from "@/modules/content/types";
import type { GameSession } from "@/modules/sessions/types";
import { BACKUP_APP_ID, BACKUP_VERSION, backupSchema, type Backup } from "./schema";

export const PRE_IMPORT_BACKUP_KEY = "pre_import_backup";
/** Device-local bookkeeping that never travels in a backup file. */
const LOCAL_KEYS = new Set([PRE_IMPORT_BACKUP_KEY, SEED_VERSION_KEY, PENYUSUP_GAME_KEY, JIDAT_GAME_KEY]);

export type ImportMode = "merge" | "replace";

export const BACKUP_TABLES = [
  "game_sessions",
  "session_players",
  "game_categories",
  "game_contents",
  "game_history",
  "app_settings",
] as const;
export type BackupTable = (typeof BACKUP_TABLES)[number];

export interface ImportPreview {
  exportedAt: string;
  tables: Record<BackupTable, { total: number; added: number; existing: number }>;
}

const isEdited = (content: Content) => content.updated_at !== content.created_at;

export function createBackupService(db: TruthOrDareDatabase) {
  const allTables = () => [
    db.game_sessions,
    db.session_players,
    db.game_categories,
    db.game_contents,
    db.game_history,
    db.app_settings,
    db.content_history,
  ];

  async function readAll(): Promise<Backup> {
    const contents = await db.game_contents.toArray();
    return {
      app: BACKUP_APP_ID,
      version: BACKUP_VERSION,
      exported_at: nowIso(),
      seed_version: SEED_VERSION,
      data: {
        game_sessions: await db.game_sessions.toArray(),
        session_players: await db.session_players.toArray(),
        game_categories: await db.game_categories.toArray(),
        // Custom cards, plus built-in ones the host changed. The rest ship with the app.
        game_contents: contents.filter((c) => !c.is_default || isEdited(c)),
        game_history: await db.game_history.toArray(),
        app_settings: (await db.app_settings.toArray()).filter((s) => !LOCAL_KEYS.has(s.key)),
      },
    };
  }

  const exportData = () => db.transaction("r", allTables(), readAll);

  function parseBackup(text: string): Backup {
    let json: unknown;
    try {
      json = JSON.parse(text);
    } catch {
      throw new AppError("VALIDATION", "File itu bukan JSON yang valid.");
    }
    return validate(backupSchema, json);
  }

  async function previewImport(backup: Backup): Promise<ImportPreview> {
    const tables = {} as ImportPreview["tables"];
    for (const name of BACKUP_TABLES) {
      const keys = backup.data[name].map((row) => ("key" in row ? row.key : row.id));
      const found = await db.table(name).bulkGet(keys);
      const existing = found.filter((row) => row !== undefined).length;
      tables[name] = { total: keys.length, existing, added: keys.length - existing };
    }
    return { exportedAt: backup.exported_at, tables };
  }

  /** Adds what is missing. Nothing already on this device is overwritten. */
  async function merge(backup: Backup) {
    const { data } = backup;
    const hasOpenGame = (await db.game_sessions.where("status").anyOf("setup", "playing").count()) > 0;

    const knownSessions = new Set(await db.game_sessions.toCollection().primaryKeys());
    const newSessions: GameSession[] = [];
    for (const session of data.game_sessions) {
      if (knownSessions.has(session.id)) continue;
      if (session.status !== "completed" && hasOpenGame) {
        // Only one game can be unfinished: an imported draft is dropped, an
        // imported running game is filed as finished.
        if (session.status === "setup") continue;
        newSessions.push({
          ...session,
          status: "completed",
          phase: null,
          current_player_id: null,
          current_content_id: null,
          current_game_type: null,
          current_snapshot: null,
          ended_at: session.updated_at,
        });
      } else {
        newSessions.push(session);
      }
      knownSessions.add(session.id);
    }
    await db.game_sessions.bulkAdd(newSessions);

    const knownPlayers = new Set(await db.session_players.toCollection().primaryKeys());
    const newPlayers = data.session_players.filter(
      (p) => !knownPlayers.has(p.id) && knownSessions.has(p.session_id),
    );
    await db.session_players.bulkAdd(newPlayers);
    newPlayers.forEach((p) => knownPlayers.add(p.id));

    // A category with the same slug is the same category, even with another ID.
    const local = await db.game_categories.toArray();
    const categoryIds = new Map<string, string>();
    for (const category of data.game_categories) {
      const match = local.find((c) => c.id === category.id) ?? local.find((c) => c.slug === category.slug);
      if (match) {
        categoryIds.set(category.id, match.id);
      } else {
        await db.game_categories.add(category);
        local.push(category);
        categoryIds.set(category.id, category.id);
      }
    }

    for (const incoming of data.game_contents) {
      const content = { ...incoming, category_id: categoryIds.get(incoming.category_id) ?? incoming.category_id };
      const current = await db.game_contents.get(content.id);
      if (!current) await db.game_contents.add(content);
      else if (current.is_default && !isEdited(current)) await db.game_contents.put(content);
    }

    const knownHistory = new Set(await db.game_history.toCollection().primaryKeys());
    await db.game_history.bulkAdd(
      data.game_history.filter(
        (h) => !knownHistory.has(h.id) && knownSessions.has(h.session_id) && knownPlayers.has(h.player_id),
      ),
    );

    const knownSettings = new Set(await db.app_settings.toCollection().primaryKeys());
    await db.app_settings.bulkAdd(
      data.app_settings.filter((s) => !knownSettings.has(s.key) && !LOCAL_KEYS.has(s.key)),
    );
  }

  async function replace(backup: Backup) {
    const { data } = backup;
    const snapshot = await readAll();

    await Promise.all([
      db.game_sessions.clear(),
      db.session_players.clear(),
      db.game_categories.clear(),
      db.game_contents.clear(),
      db.game_history.clear(),
      db.app_settings.clear(),
    ]);

    await db.game_sessions.bulkAdd(data.game_sessions);
    await db.session_players.bulkAdd(data.session_players);
    await db.game_categories.bulkAdd(data.game_categories);
    const categories = new Set(data.game_categories.map((c) => c.id));
    const newer = categoriesAddedSince(backup.seed_version ?? 2).filter((c) => !categories.has(c.id));
    await db.game_categories.bulkAdd(newer);
    newer.forEach((c) => categories.add(c.id));
    await db.game_contents.bulkPut(buildSeedContents().filter((c) => categories.has(c.category_id)));
    await db.game_contents.bulkPut(data.game_contents);
    await db.game_history.bulkAdd(data.game_history);
    await db.app_settings.bulkAdd(data.app_settings.filter((s) => !LOCAL_KEYS.has(s.key)));
    const now = nowIso();
    await db.app_settings.bulkPut([
      { key: SEED_VERSION_KEY, value: SEED_VERSION, updated_at: now },
      { key: PRE_IMPORT_BACKUP_KEY, value: snapshot, updated_at: now },
    ]);
  }

  return {
    exportData,
    parseBackup,
    previewImport,

    async importData(backup: Backup, mode: ImportMode): Promise<void> {
      const value = validate(backupSchema, backup);
      await db.transaction("rw", allTables(), () => (mode === "merge" ? merge(value) : replace(value)));
    },

    /** The automatic copy taken just before the last "replace" import. */
    async getPreImportBackup(): Promise<Backup | null> {
      const stored = backupSchema.safeParse((await db.app_settings.get(PRE_IMPORT_BACKUP_KEY))?.value);
      return stored.success ? stored.data : null;
    },

    /** Wipes this device and restores the built-in cards, all or nothing. */
    async clearAllData(): Promise<void> {
      await db.transaction("rw", allTables(), async () => {
        await Promise.all(allTables().map((table) => table.clear()));
        await ensureSeeded(db);
      });
    },
  };
}
