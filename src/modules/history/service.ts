import type { TruthOrDareDatabase } from "@/infrastructure/database/database";
import { HistoryRepository } from "@/infrastructure/database/repositories/history-repository";
import { PlayerRepository } from "@/infrastructure/database/repositories/player-repository";
import { SessionRepository } from "@/infrastructure/database/repositories/session-repository";
import type { GameSession } from "@/modules/sessions/types";
import { computePlayerStats, computeTotals, type Totals } from "./stats";

export interface SessionListItem {
  session: GameSession;
  playerCount: number;
  totals: Totals;
}

export function createHistoryService(db: TruthOrDareDatabase) {
  const sessions = new SessionRepository(db);
  const players = new PlayerRepository(db);
  const history = new HistoryRepository(db);

  return {
    /** Started games, newest first. Drafts are not history. */
    async getSessions(): Promise<SessionListItem[]> {
      const started = (await sessions.list()).filter((s) => s.status !== "setup");
      return Promise.all(
        started.map(async (session) => ({
          session,
          playerCount: (await players.listBySession(session.id)).length,
          totals: computeTotals(await history.listBySession(session.id)),
        })),
      );
    },

    async getSessionDetail(sessionId: string) {
      const session = await sessions.get(sessionId);
      if (!session) return null;
      const members = await players.listBySession(sessionId);
      const entries = await history.listBySession(sessionId);
      return {
        session,
        players: members,
        entries,
        totals: computeTotals(entries),
        playerStats: computePlayerStats(members, entries),
      };
    },
  };
}

export type SessionDetail = NonNullable<
  Awaited<ReturnType<ReturnType<typeof createHistoryService>["getSessionDetail"]>>
>;
