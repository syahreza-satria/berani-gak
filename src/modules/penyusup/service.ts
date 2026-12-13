import { z } from "zod";
import { WORD_PAIRS } from "@/data/penyusup/words";
import type { TruthOrDareDatabase } from "@/infrastructure/database/database";
import { AppError, validate } from "@/lib/errors";
import { nowIso } from "@/lib/ids";
import { defaultRandom, pickRandom, type RandomSource } from "@/lib/random";
import {
  createRound,
  eliminate,
  guessWord,
  MAX_PLAYERS,
  maxInfiltrators,
  MIN_PLAYERS,
  type RoleCounts,
  type Round,
} from "./engine";

/** Stored in app settings, so a refresh returns to the same game. */
export const PENYUSUP_GAME_KEY = "penyusup_game";
const NAMES_KEY = "penyusup_names";
const USED_KEY = "penyusup_used";

const role = z.enum(["warga", "penyusup", "buta"]);
const roundSchema = z.object({
  seats: z.array(z.object({ name: z.string(), role, alive: z.boolean() })).min(MIN_PLAYERS),
  words: z.object({ warga: z.string(), penyusup: z.string() }),
  phase: z.enum(["dealing", "discussing", "guessing", "finished"]),
  dealIndex: z.number().int().min(0),
  round: z.number().int().min(1),
  starter: z.number().int().min(0),
  lastOut: z.number().int().min(0).nullable(),
  winner: role.nullable(),
});

export const nameSchema = z.string().trim().min(1, "Isi nama dulu.").max(40, "Nama paling banyak 40 huruf.");
const namesSchema = z
  .array(nameSchema)
  .min(MIN_PLAYERS, `Minimal ${MIN_PLAYERS} pemain.`)
  .max(MAX_PLAYERS, `Maksimal ${MAX_PLAYERS} pemain.`)
  .refine((names) => new Set(names.map((n) => n.toLowerCase())).size === names.length, "Nama pemain tidak boleh sama.");

export function createPenyusupService(db: TruthOrDareDatabase, random: RandomSource = defaultRandom) {
  const read = async (key: string) => (await db.app_settings.get(key))?.value;
  const write = (key: string, value: unknown) => db.app_settings.put({ key, value, updated_at: nowIso() });
  const inTransaction = <T>(work: () => Promise<T>) => db.transaction("rw", db.app_settings, work);

  async function load(): Promise<Round | null> {
    const parsed = roundSchema.safeParse(await read(PENYUSUP_GAME_KEY));
    return parsed.success ? parsed.data : null;
  }

  /** Re-reads inside the transaction, so a double tap fails instead of applying twice. */
  const update = (phase: Round["phase"], change: (game: Round) => Round) =>
    inTransaction(async () => {
      const game = await load();
      if (game?.phase !== phase) throw new AppError("INVALID_STATE", "Aksi itu belum bisa dilakukan sekarang.");
      const next = change(game);
      await write(PENYUSUP_GAME_KEY, next);
      return next;
    });

  return {
    getGame: load,

    async getNames(): Promise<string[]> {
      const parsed = z.array(z.string()).safeParse(await read(NAMES_KEY));
      return parsed.success ? parsed.data : [];
    },

    async saveNames(names: string[]): Promise<void> {
      await write(NAMES_KEY, names);
    },

    async start(names: string[], counts: RoleCounts): Promise<void> {
      const players = validate(namesSchema, names);
      const infiltrators = counts.penyusup + counts.buta;
      if (counts.penyusup < 1 || counts.buta < 0 || infiltrators > maxInfiltrators(players.length)) {
        throw new AppError("VALIDATION", "Jumlah Undercover dan Mr. White terlalu banyak untuk pemain sebanyak ini.");
      }

      await inTransaction(async () => {
        const saved = z.array(z.number()).safeParse(await read(USED_KEY));
        let used = saved.success ? saved.data : [];
        // Every pair comes up once before any repeats.
        if (used.length >= WORD_PAIRS.length) used = [];
        const unused = WORD_PAIRS.map((_, i) => i).filter((i) => !used.includes(i));
        const pick = pickRandom(unused, random)!;

        await write(PENYUSUP_GAME_KEY, createRound(players, counts, WORD_PAIRS[pick], random));
        await write(USED_KEY, [...used, pick]);
        await write(NAMES_KEY, players);
      });
    },

    /** The player at `index` has seen their word. A repeated tap changes nothing. */
    async nextDeal(index: number): Promise<void> {
      await update("dealing", (game) => {
        if (game.dealIndex !== index) return game;
        return index + 1 < game.seats.length
          ? { ...game, dealIndex: index + 1 }
          : { ...game, phase: "discussing" };
      });
    },

    eliminate: (index: number) =>
      update("discussing", (game) => {
        if (!game.seats[index]?.alive) throw new AppError("INVALID_STATE", "Pemain itu sudah keluar.");
        return eliminate(game, index, random);
      }),

    guess: (word: string) => update("guessing", (game) => guessWord(game, word, random)),

    async quit(): Promise<void> {
      await db.app_settings.delete(PENYUSUP_GAME_KEY);
    },
  };
}
