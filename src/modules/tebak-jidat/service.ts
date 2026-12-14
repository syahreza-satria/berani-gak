import { z } from "zod";
import { DECK_IDS, DECKS } from "@/data/tebak-jidat/words";
import type { TruthOrDareDatabase } from "@/infrastructure/database/database";
import { AppError } from "@/lib/errors";
import { nowIso } from "@/lib/ids";
import { defaultRandom, type RandomSource } from "@/lib/random";
import { createMatch, drawQueue, finishTurn, MAX_TEAMS, MIN_TEAMS, TURN_SECONDS, type Match } from "./engine";

/** Stored in app settings, so a refresh keeps the scores. */
export const JIDAT_GAME_KEY = "jidat_game";
const USED_KEY = "jidat_used";

const matchSchema = z.object({
  deck: z.enum(DECK_IDS),
  seconds: z.number().int().positive(),
  scores: z.array(z.number().int().min(0)).min(MIN_TEAMS).max(MAX_TEAMS),
  turn: z.number().int().min(0),
});

export function createTebakJidatService(db: TruthOrDareDatabase, random: RandomSource = defaultRandom) {
  const read = async (key: string) => (await db.app_settings.get(key))?.value;
  const write = (key: string, value: unknown) => db.app_settings.put({ key, value, updated_at: nowIso() });
  const inTransaction = <T>(work: () => Promise<T>) => db.transaction("rw", db.app_settings, work);

  async function load(): Promise<Match | null> {
    const parsed = matchSchema.safeParse(await read(JIDAT_GAME_KEY));
    return parsed.success ? parsed.data : null;
  }

  async function readUsed(): Promise<string[]> {
    const parsed = z.array(z.string()).safeParse(await read(USED_KEY));
    return parsed.success ? parsed.data : [];
  }

  return {
    getMatch: load,

    async start(deck: string, seconds: number, teams: number): Promise<void> {
      const id = DECK_IDS.find((known) => known === deck);
      if (!id || !TURN_SECONDS.some((s) => s === seconds) || teams < MIN_TEAMS || teams > MAX_TEAMS) {
        throw new AppError("VALIDATION", "Pengaturan permainan tidak valid.");
      }
      await write(JIDAT_GAME_KEY, createMatch(id, seconds, teams));
    },

    /** The words for the next turn, unseen ones only. */
    async draw(): Promise<string[]> {
      return inTransaction(async () => {
        const match = await load();
        if (!match) throw new AppError("INVALID_STATE", "Belum ada permainan.");
        const deck = DECKS.find((d) => d.id === match.deck)!;
        const { queue, used } = drawQueue(deck.words, await readUsed(), random);
        await write(USED_KEY, used);
        return queue;
      });
    },

    /** `turn` is the one just played: a repeated tap changes nothing. */
    async finish(turn: number, correct: number, seen: string[]): Promise<void> {
      await inTransaction(async () => {
        const match = await load();
        if (match?.turn !== turn) return;
        await write(JIDAT_GAME_KEY, finishTurn(match, correct));
        await write(USED_KEY, [...new Set([...(await readUsed()), ...seen])]);
      });
    },

    async quit(): Promise<void> {
      await db.app_settings.delete(JIDAT_GAME_KEY);
    },
  };
}
