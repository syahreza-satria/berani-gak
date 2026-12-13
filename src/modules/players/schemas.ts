import { z } from "zod";

export const playerNameSchema = z
  .string()
  .trim()
  .min(1, "Isi nama pemain.")
  .max(40, "Nama maksimal 40 karakter.");

export const playerFormSchema = z.object({ name: playerNameSchema });
