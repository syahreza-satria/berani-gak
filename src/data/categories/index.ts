export interface SeedCategory {
  slug: string;
  name: string;
  description: string;
  color: string;
  /** Seed version that introduced it, for categories added after the first release. */
  since?: number;
  /** Never preselected: the host has to choose it. */
  optIn?: boolean;
}

/** Order matters: it defines the built-in IDs. Only ever append. */
export const DEFAULT_CATEGORIES: SeedCategory[] = [
  { slug: "friendship", name: "Persahabatan", description: "Semua tentang geng ini.", color: "#2563eb" },
  { slug: "love-crush", name: "Cinta & Gebetan", description: "Baper dan pengakuan.", color: "#db2777" },
  { slug: "funny", name: "Lucu", description: "Buat ketawa bareng.", color: "#f59e0b" },
  { slug: "personal", name: "Pribadi", description: "Biar makin saling kenal.", color: "#7c3aed" },
  { slug: "embarrassing", name: "Memalukan", description: "Malu-maluin tapi seru.", color: "#ea580c" },
  { slug: "random", name: "Acak", description: "Apa saja bisa terjadi.", color: "#0d9488" },
  { slug: "challenge", name: "Tantangan", description: "Uji kemampuanmu.", color: "#dc2626" },
  { slug: "creativity", name: "Kreativitas", description: "Karang, peragakan, tampilkan.", color: "#16a34a" },
  {
    slug: "adult",
    name: "Dewasa (18+)",
    description: "Rayuan dan urusan hati. Pilih hanya kalau semua pemain sudah dewasa.",
    color: "#9f1239",
    since: 3,
    optIn: true,
  },
];
