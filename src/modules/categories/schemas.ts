import { z } from "zod";

export const hexColorSchema = z.string().regex(/^#[0-9a-fA-F]{6}$/, "Pilih warna.");

export const categoryInputSchema = z.object({
  name: z.string().trim().min(1, "Isi nama kategori.").max(40, "Maksimal 40 karakter."),
  description: z.string().trim().max(160, "Maksimal 160 karakter."),
  color: hexColorSchema,
  is_active: z.boolean(),
});

export type CategoryInput = z.infer<typeof categoryInputSchema>;

export function slugify(name: string): string {
  const slug = name
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return slug || "category";
}
