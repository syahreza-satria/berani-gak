import { z } from "zod";
import { DIFFICULTIES, GAME_TYPES } from "@/modules/game/types";

export const contentInputSchema = z.object({
  content: z
    .string()
    .trim()
    .min(3, "Tulis minimal 3 karakter.")
    .max(500, "Maksimal 500 karakter."),
  type: z.enum(GAME_TYPES, "Pilih Truth atau Dare."),
  category_id: z.uuid("Pilih kategori."),
  difficulty: z.enum(DIFFICULTIES, "Pilih tingkat kesulitan."),
  is_active: z.boolean(),
});

export type ContentInput = z.infer<typeof contentInputSchema>;
