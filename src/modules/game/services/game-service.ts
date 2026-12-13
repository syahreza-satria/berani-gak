import { APP_CONFIG } from "@/config/app";
import type { TruthOrDareDatabase } from "@/infrastructure/database/database";
import { CategoryRepository } from "@/infrastructure/database/repositories/category-repository";
import { ContentRepository } from "@/infrastructure/database/repositories/content-repository";
import { HistoryRepository } from "@/infrastructure/database/repositories/history-repository";
import { PlayerRepository } from "@/infrastructure/database/repositories/player-repository";
import { SessionRepository } from "@/infrastructure/database/repositories/session-repository";
import { AppError } from "@/lib/errors";
import { nowIso } from "@/lib/ids";
import { defaultRandom, type RandomSource } from "@/lib/random";
import type { GameType } from "@/modules/game/types";
import { buildHistoryEntry } from "@/modules/history/entry";
import type { GameSession } from "@/modules/sessions/types";
import { selectContent } from "../engine/select-content";
import { selectPlayer } from "../engine/select-player";
import { transition } from "../engine/state-machine";
import { isTruthLocked } from "../engine/truth-limit";

const NO_CARD = {
  current_content_id: null,
  current_game_type: null,
  current_snapshot: null,
  last_result: null,
} as const;

/**
 * Coordinates the engine with persistence. Every method re-reads the session
 * inside its transaction, so a double tap fails the state check instead of
 * recording twice.
 */
export function createGameService(db: TruthOrDareDatabase, random: RandomSource = defaultRandom) {
  const sessions = new SessionRepository(db);
  const players = new PlayerRepository(db);
  const contents = new ContentRepository(db);
  const categories = new CategoryRepository(db);
  const history = new HistoryRepository(db);

  const inGameTransaction = <T>(work: () => Promise<T>) =>
    db.transaction(
      "rw",
      [db.game_sessions, db.session_players, db.game_contents, db.game_categories, db.game_history],
      work,
    );

  async function drawCard(session: GameSession, type: GameType, excludeId: string | null) {
    const { difficulty, category_ids } = session.settings;
    const enabled = (await categories.list()).filter((c) => c.is_active && category_ids.includes(c.id));
    const pool = (await contents.listByTypeAndDifficulty(type, difficulty)).filter((c) => c.id !== excludeId);
    const card = selectContent(pool, { type, difficulty, categoryIds: enabled.map((c) => c.id) }, random);
    if (!card) return null;

    const category = enabled.find((c) => c.id === card.category_id)!;
    return {
      current_content_id: card.id,
      current_snapshot: {
        content_text: card.content,
        category_name: category.name,
        category_color: category.color,
        difficulty: card.difficulty,
      },
    };
  }

  async function record(result: "completed" | "skipped") {
    await inGameTransaction(async () => {
      const session = await sessions.requirePlaying();
      const phase = transition(session.phase, "record_result");
      const entry = buildHistoryEntry(session, result);
      await history.add(entry);

      if (result === "completed") {
        const player = await players.require(entry.player_id);
        await players.update(player, { turn_count: player.turn_count + 1 });
      }
      await sessions.update(session, { phase, last_result: result });
    });
  }

  return {
    async startGame(sessionId: string): Promise<void> {
      await inGameTransaction(async () => {
        const session = await sessions.require(sessionId);
        if (session.status !== "setup") {
          throw new AppError("INVALID_STATE", "Permainan ini sudah dimulai.");
        }
        if (await sessions.findPlaying()) {
          throw new AppError("INVALID_STATE", "Masih ada permainan lain yang berjalan.");
        }
        const active = (await players.listBySession(sessionId)).filter((p) => p.is_active);
        if (active.length < APP_CONFIG.minPlayersToStart) {
          throw new AppError("NOT_ENOUGH_PLAYERS", "Tambahkan minimal dua pemain untuk mulai.");
        }
        const enabled = (await categories.list()).filter((c) => c.is_active);
        if (!enabled.some((c) => session.settings.category_ids.includes(c.id))) {
          throw new AppError("VALIDATION", "Pilih minimal satu kategori.");
        }
        await sessions.update(session, {
          ...NO_CARD,
          status: "playing",
          phase: "selecting_player",
          turn_number: 0,
          started_at: nowIso(),
        });
      });
    },

    async nextTurn(sessionId: string): Promise<void> {
      await inGameTransaction(async () => {
        const session = await sessions.require(sessionId);
        if (session.status !== "playing") {
          throw new AppError("INVALID_STATE", "Permainan ini tidak sedang berjalan.");
        }
        const phase = transition(session.phase, "select_player");
        const previous = session.current_player_id ?? session.previous_player_id;
        const player = selectPlayer(await players.listBySession(sessionId), previous, random);
        if (!player) {
          throw new AppError("NOT_ENOUGH_PLAYERS", "Tidak ada pemain aktif. Tambah atau aktifkan lagi.");
        }
        await sessions.update(session, {
          ...NO_CARD,
          phase,
          current_player_id: player.id,
          previous_player_id: previous,
          turn_number: session.turn_number + 1,
        });
      });
    },

    async chooseType(type: GameType): Promise<void> {
      await inGameTransaction(async () => {
        const session = await sessions.requirePlaying();
        const phase = transition(session.phase, "choose_type");
        if (type === "truth" && isTruthLocked(await history.listBySession(session.id), session.current_player_id!)) {
          throw new AppError("INVALID_STATE", "Kebanyakan Truth. Giliran ini harus Dare!");
        }
        await sessions.update(session, { phase, current_game_type: type });
      });
    },

    /** Throws `NO_CONTENT` and changes nothing when no card matches. */
    async revealContent(): Promise<void> {
      await inGameTransaction(async () => {
        const session = await sessions.requirePlaying();
        const phase = transition(session.phase, "reveal_content");
        const drawn = await drawCard(session, session.current_game_type!, null);
        if (!drawn) {
          throw new AppError("NO_CONTENT", "Tidak ada kartu yang cocok dengan jenis, tingkat, dan kategori ini.");
        }
        await sessions.update(session, { phase, ...drawn });
      });
    },

    completeChallenge: () => record("completed"),
    skipChallenge: () => record("skipped"),

    /** Swaps the revealed card, keeping the old one in history as abandoned. */
    async changeContent(): Promise<void> {
      await inGameTransaction(async () => {
        const session = await sessions.requirePlaying();
        const phase = transition(session.phase, "change_content");
        const drawn = await drawCard(session, session.current_game_type!, session.current_content_id);
        if (!drawn) {
          throw new AppError("NO_CONTENT", "Tidak ada kartu lain untuk ditukar dengan pengaturan ini.");
        }
        await history.add(buildHistoryEntry(session, "abandoned"));
        await sessions.update(session, { phase, ...drawn });
      });
    },

    async endGame(): Promise<void> {
      await inGameTransaction(async () => {
        const session = await sessions.requirePlaying();
        const unplayedTurn = session.phase === "choosing_type" || session.phase === "revealing_content";
        if (session.phase === "active_challenge") {
          await history.add(buildHistoryEntry(session, "abandoned"));
        }
        await sessions.update(session, {
          ...NO_CARD,
          status: "completed",
          phase: null,
          current_player_id: null,
          turn_number: unplayedTurn ? Math.max(0, session.turn_number - 1) : session.turn_number,
          ended_at: nowIso(),
        });
      });
    },

    /**
     * Checks a stored game after a reload and repairs a turn that can no longer
     * continue (for example after importing partial data).
     */
    async resumeGame(sessionId: string): Promise<void> {
      await inGameTransaction(async () => {
        const session = await sessions.require(sessionId);
        if (session.status !== "playing") {
          throw new AppError("INVALID_STATE", "Permainan ini tidak sedang berjalan.");
        }
        if (session.phase === "selecting_player" || session.phase === "recording_result") return;

        const player = session.current_player_id ? await players.get(session.current_player_id) : undefined;
        if (!session.phase || !player?.is_active) {
          await sessions.update(session, { ...NO_CARD, phase: "selecting_player", current_player_id: null });
        } else if (session.phase === "active_challenge" && !session.current_snapshot) {
          await sessions.update(session, { phase: "revealing_content" });
        }
      });
    },
  };
}
