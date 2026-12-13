import type { GameHistoryEntry } from "@/modules/history/types";
import type { TruthOrDareDatabase } from "../database";

export class HistoryRepository {
  constructor(private readonly db: TruthOrDareDatabase) {}

  async listBySession(sessionId: string): Promise<GameHistoryEntry[]> {
    const entries = await this.db.game_history.where("session_id").equals(sessionId).toArray();
    return entries.sort((a, b) => a.turn_number - b.turn_number || a.played_at.localeCompare(b.played_at));
  }

  list() {
    return this.db.game_history.toArray();
  }

  add(entry: GameHistoryEntry) {
    return this.db.game_history.add(entry);
  }
}
