import { AppError } from "@/lib/errors";
import { nowIso } from "@/lib/ids";
import type { Player } from "@/modules/players/types";
import type { TruthOrDareDatabase } from "../database";

export class PlayerRepository {
  constructor(private readonly db: TruthOrDareDatabase) {}

  /** In the order they joined. */
  async listBySession(sessionId: string): Promise<Player[]> {
    const players = await this.db.session_players.where("session_id").equals(sessionId).toArray();
    return players.sort((a, b) => a.created_at.localeCompare(b.created_at) || a.id.localeCompare(b.id));
  }

  get(id: string) {
    return this.db.session_players.get(id);
  }

  async require(id: string): Promise<Player> {
    const player = await this.get(id);
    if (!player) throw new AppError("NOT_FOUND", "Pemain itu sudah tidak ada.");
    return player;
  }

  add(player: Player) {
    return this.db.session_players.add(player);
  }

  async update(player: Player, changes: Partial<Player>): Promise<void> {
    await this.db.session_players.put({ ...player, ...changes, updated_at: nowIso() });
  }
}
