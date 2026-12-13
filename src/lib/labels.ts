import type { ChallengeResult, Difficulty, GameType } from "@/modules/game/types";

export const TYPE_LABEL: Record<GameType, string> = { truth: "Truth", dare: "Dare" };

export const DIFFICULTY_LABEL: Record<Difficulty, string> = {
  easy: "Mudah",
  medium: "Sedang",
  hard: "Sulit",
};

export const DIFFICULTY_HINT: Record<Difficulty, string> = {
  easy: "Santai dan nyaman",
  medium: "Lebih berani dan seru",
  hard: "Nekat tapi aman",
};

export const RESULT_LABEL: Record<ChallengeResult, string> = {
  completed: "Selesai",
  skipped: "Dilewati",
  abandoned: "Diganti",
};

export function formatDateTime(iso: string | null): string {
  if (!iso) return "—";
  return new Date(iso).toLocaleString("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}
