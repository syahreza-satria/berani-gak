import { z } from "zod";
import { DIFFICULTIES } from "@/modules/game/types";

export const sessionNameSchema = z
  .string()
  .trim()
  .min(1, "Beri nama permainan ini.")
  .max(60, "Nama permainan maksimal 60 karakter.");

export const sessionSettingsSchema = z.object({
  difficulty: z.enum(DIFFICULTIES),
  category_ids: z.array(z.uuid()),
});
