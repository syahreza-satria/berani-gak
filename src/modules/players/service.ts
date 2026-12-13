import type { TruthOrDareDatabase } from "@/infrastructure/database/database";
import { HistoryRepository } from "@/infrastructure/database/repositories/history-repository";
import { PlayerRepository } from "@/infrastructure/database/repositories/player-repository";
import { SessionRepository } from "@/infrastructure/database/repositories/session-repository";
import { AppError, validate } from "@/lib/errors";
import { createId, nowIso } from "@/lib/ids";
import { defaultRandom, type RandomSource } from "@/lib/random";
import { selectPlayer } from "@/modules/game/engine/select-player";
import { transition } from "@/modules/game/engine/state-machine";
import { buildHistoryEntry } from "@/modules/history/entry";
import type { GameSession } from "@/modules/sessions/types";
import { playerNameSchema } from "./schemas";
import type { Player } from "./types";

export function createPlayerService(db: TruthOrDareDatabase, random: RandomSource = defaultRandom) {
  const sessions = new SessionRepository(db);
  const players = new PlayerRepository(db);
  const history = new HistoryRepository(db);

  async function requireOpenSession(): Promise<GameSession> {
    const session = await sessions.findOpen();
    if (!session) throw new AppError("INVALID_STATE", "Buat permainan baru sebelum menambah pemain.");
    return session;
  }

  /**
   * The player whose turn it is just left. A revealed card is kept in history as
   * abandoned; a turn that never got a card is handed back.
   */
  async function releaseTurn(session: GameSession, player: Player) {
    const phase = transition(session.phase, "reset_turn");
    const hadCard = session.phase === "active_challenge";
    if (hadCard) await history.add(buildHistoryEntry(session, "abandoned"));

    await sessions.update(session, {
      phase,
      current_player_id: null,
      previous_player_id: player.id,
      current_content_id: null,
      current_game_type: null,
      current_snapshot: null,
      last_result: null,
      turn_number: hadCard ? session.turn_number : Math.max(0, session.turn_number - 1),
    });
  }

  return {
    async addPlayer(name: string): Promise<void> {
      const value = validate(playerNameSchema, name);
      await db.transaction("rw", db.game_sessions, db.session_players, async () => {
        const session = await requireOpenSession();
        const now = nowIso();
        await players.add({
          id: createId(),
          session_id: session.id,
          name: value,
          is_active: true,
          turn_count: 0,
          created_at: now,
          updated_at: now,
          deleted_at: null,
        });
      });
    },

    async updatePlayer(id: string, name: string): Promise<void> {
      const value = validate(playerNameSchema, name);
      await db.transaction("rw", db.session_players, async () => {
        await players.update(await players.require(id), { name: value });
      });
    },

    /** Soft removal: history keeps pointing at the same player ID. */
    async deactivatePlayer(id: string): Promise<void> {
      await db.transaction("rw", db.game_sessions, db.session_players, db.game_history, async () => {
        const player = await players.require(id);
        if (!player.is_active) return;
        await players.update(player, { is_active: false, deleted_at: nowIso() });

        const session = await sessions.require(player.session_id);
        const isTheirTurn =
          session.status === "playing" &&
          session.current_player_id === player.id &&
          session.phase !== "recording_result";
        if (isTheirTurn) await releaseTurn(session, player);
      });
    },

    async reactivatePlayer(id: string): Promise<void> {
      await db.transaction("rw", db.session_players, async () => {
        await players.update(await players.require(id), { is_active: true, deleted_at: null });
      });
    },

    /** Draws from the open game without changing it; `nextTurn` commits a pick. */
    async selectRandomPlayer(): Promise<Player> {
      const session = await requireOpenSession();
      const player = selectPlayer(await players.listBySession(session.id), session.current_player_id, random);
      if (!player) throw new AppError("NOT_ENOUGH_PLAYERS", "Tidak ada pemain aktif.");
      return player;
    },

    async getActivePlayers(): Promise<Player[]> {
      const session = await sessions.findOpen();
      if (!session) return [];
      return (await players.listBySession(session.id)).filter((player) => player.is_active);
    },

    getPlayers: (sessionId: string) => players.listBySession(sessionId),
  };
}
