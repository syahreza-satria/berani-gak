import { z } from "zod";
import { hexColorSchema } from "@/modules/categories/schemas";
import {
  CHALLENGE_RESULTS,
  DIFFICULTIES,
  GAME_PHASES,
  GAME_TYPES,
  SESSION_STATUSES,
} from "@/modules/game/types";
import { sessionSettingsSchema } from "@/modules/sessions/schemas";

export const BACKUP_APP_ID = "truth-or-dare";
export const BACKUP_VERSION = 1;

const id = z.uuid();
const timestamp = z.iso.datetime();
const difficulty = z.enum(DIFFICULTIES);
const gameType = z.enum(GAME_TYPES);

const session = z.object({
  id,
  name: z.string().min(1).max(60),
  status: z.enum(SESSION_STATUSES),
  phase: z.enum(GAME_PHASES).nullable(),
  current_player_id: id.nullable(),
  previous_player_id: id.nullable(),
  current_content_id: id.nullable(),
  current_game_type: gameType.nullable(),
  current_snapshot: z
    .object({
      content_text: z.string(),
      category_name: z.string(),
      category_color: hexColorSchema,
      difficulty,
    })
    .nullable(),
  last_result: z.enum(CHALLENGE_RESULTS).nullable(),
  turn_number: z.number().int().min(0),
  settings: sessionSettingsSchema,
  started_at: timestamp.nullable(),
  ended_at: timestamp.nullable(),
  created_at: timestamp,
  updated_at: timestamp,
});

const player = z.object({
  id,
  session_id: id,
  name: z.string().min(1).max(40),
  is_active: z.boolean(),
  turn_count: z.number().int().min(0),
  created_at: timestamp,
  updated_at: timestamp,
  deleted_at: timestamp.nullable(),
});

const category = z.object({
  id,
  name: z.string().min(1).max(40),
  slug: z.string().min(1),
  description: z.string().max(160),
  color: hexColorSchema,
  is_default: z.boolean(),
  is_active: z.boolean(),
  sort_order: z.number(),
  created_at: timestamp,
  updated_at: timestamp,
});

const content = z.object({
  id,
  category_id: id,
  type: gameType,
  content: z.string().min(1).max(500),
  difficulty,
  is_default: z.boolean(),
  is_active: z.boolean(),
  created_at: timestamp,
  updated_at: timestamp,
  deleted_at: timestamp.nullable(),
});

const history = z.object({
  id,
  session_id: id,
  player_id: id,
  content_id: id.nullable(),
  content_text: z.string(),
  category_name: z.string(),
  game_type: gameType,
  difficulty,
  result: z.enum(CHALLENGE_RESULTS),
  turn_number: z.number().int().min(0),
  played_at: timestamp,
});

const setting = z.object({ key: z.string().min(1), value: z.unknown(), updated_at: timestamp });

export const backupSchema = z
  .object({
    app: z.literal(BACKUP_APP_ID, "Ini bukan file cadangan Berani Gak?"),
    version: z.literal(BACKUP_VERSION, "Cadangan ini dibuat oleh versi aplikasi yang tidak didukung."),
    exported_at: timestamp,
    /** Built-in card set the file was made with. Absent in files older than version 3. */
    seed_version: z.number().int().optional(),
    data: z.object({
      game_sessions: z.array(session),
      session_players: z.array(player),
      game_categories: z.array(category),
      game_contents: z.array(content),
      game_history: z.array(history),
      app_settings: z.array(setting),
    }),
  })
  .superRefine(({ data }, ctx) => {
    const fail = (message: string) => ctx.addIssue({ code: "custom", message });
    const sessions = new Set(data.game_sessions.map((s) => s.id));
    const players = new Set(data.session_players.map((p) => p.id));
    const categories = new Set(data.game_categories.map((c) => c.id));

    if (data.session_players.some((p) => !sessions.has(p.session_id))) {
      fail("Ada pemain dari permainan yang tidak ada di file.");
    }
    if (data.game_history.some((h) => !sessions.has(h.session_id) || !players.has(h.player_id))) {
      fail("Ada riwayat yang merujuk permainan atau pemain yang tidak ada.");
    }
    if (data.game_contents.some((c) => c.deleted_at === null && !categories.has(c.category_id))) {
      fail("Ada kartu dari kategori yang tidak ada di file.");
    }
    if (data.game_sessions.filter((s) => s.status !== "completed").length > 1) {
      fail("File berisi lebih dari satu permainan yang belum selesai.");
    }
  });

export type Backup = z.infer<typeof backupSchema>;
