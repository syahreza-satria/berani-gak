import { AppError } from "@/lib/errors";
import { nowIso } from "@/lib/ids";
import type { GameSession } from "@/modules/sessions/types";
import type { TruthOrDareDatabase } from "../database";

export class SessionRepository {
  constructor(private readonly db: TruthOrDareDatabase) {}

  get(id: string) {
    return this.db.game_sessions.get(id);
  }

  async require(id: string): Promise<GameSession> {
    const session = await this.get(id);
    if (!session) throw new AppError("NOT_FOUND", "Permainan itu sudah tidak ada.");
    return session;
  }

  /** The draft or running game. The services keep at most one of these. */
  findOpen() {
    return this.db.game_sessions.where("status").anyOf("setup", "playing").first();
  }

  findPlaying() {
    return this.db.game_sessions.where("status").equals("playing").first();
  }

  async requirePlaying(): Promise<GameSession> {
    const session = await this.findPlaying();
    if (!session) throw new AppError("INVALID_STATE", "Tidak ada permainan yang berjalan.");
    return session;
  }

  /** Newest first. */
  list() {
    return this.db.game_sessions.orderBy("created_at").reverse().toArray();
  }

  add(session: GameSession) {
    return this.db.game_sessions.add(session);
  }

  async update(session: GameSession, changes: Partial<GameSession>): Promise<GameSession> {
    const next = { ...session, ...changes, updated_at: nowIso() };
    await this.db.game_sessions.put(next);
    return next;
  }
}
