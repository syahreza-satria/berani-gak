"use client";

import { motion } from "motion/react";
import { CategoryChip } from "@/components/shared/category-chip";
import { Badge } from "@/components/ui/badge";
import { DIFFICULTY_LABEL, TYPE_LABEL } from "@/lib/labels";
import { cn } from "@/lib/utils";
import type { ChallengeSnapshot, GameType } from "@/modules/game/types";

export function ChallengeCard({ type, snapshot }: { type: GameType; snapshot: ChallengeSnapshot }) {
  return (
    <motion.article
      key={snapshot.content_text}
      initial={{ rotateY: 90, scale: 0.9 }}
      animate={{ rotateY: 0, scale: 1 }}
      transition={{ type: "spring", bounce: 0.3, duration: 0.5 }}
      style={{ transformPerspective: 1000 }}
      aria-label={`Kartu ${TYPE_LABEL[type]}`}
      aria-live="polite"
      className={cn("rounded-[2rem] p-3 shadow-xl", type === "truth" ? "bg-truth" : "bg-dare")}
    >
      <div className="flex min-h-64 flex-col items-center gap-4 rounded-3xl bg-card p-5 text-center">
        <div className="flex flex-wrap justify-center gap-2">
          <Badge variant={type}>{TYPE_LABEL[type]}</Badge>
          <CategoryChip name={snapshot.category_name} color={snapshot.category_color} />
          <Badge variant="muted">{DIFFICULTY_LABEL[snapshot.difficulty]}</Badge>
        </div>
        <p
          data-testid="challenge-text"
          className={cn(
            "my-auto font-display leading-snug font-semibold break-words",
            // Long prompts step down a size so the buttons stay on a small screen.
            snapshot.content_text.length > 60 ? "text-2xl sm:text-3xl" : "text-3xl sm:text-4xl",
          )}
        >
          {snapshot.content_text}
        </p>
      </div>
    </motion.article>
  );
}
