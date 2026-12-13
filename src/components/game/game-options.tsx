"use client";

import { Check } from "lucide-react";
import { readableTextColor } from "@/lib/color";
import { DIFFICULTY_HINT, DIFFICULTY_LABEL } from "@/lib/labels";
import { cn } from "@/lib/utils";
import { useAction } from "@/hooks/use-action";
import { useCategories } from "@/hooks/use-data";
import { DIFFICULTIES, type SessionSettings } from "@/modules/game/types";
import { services } from "@/modules/services";
import type { GameSession } from "@/modules/sessions/types";

/** Difficulty and category choice, used in setup and during a game. */
export function GameOptions({ session }: { session: GameSession }) {
  const categories = useCategories();
  const { run } = useAction();
  const { difficulty, category_ids } = session.settings;

  const save = (settings: SessionSettings) =>
    run(() => services.sessions.updateSettings(session.id, settings));

  const toggle = (id: string) =>
    save({
      difficulty,
      category_ids: category_ids.includes(id)
        ? category_ids.filter((other) => other !== id)
        : [...category_ids, id],
    });

  const enabled = categories?.filter((category) => category.is_active) ?? [];

  return (
    <div className="space-y-5">
      <fieldset>
        <legend className="mb-2 font-display text-lg font-semibold">Tingkat kesulitan</legend>
        <div className="grid grid-cols-3 gap-2">
          {DIFFICULTIES.map((level) => (
            <label
              key={level}
              className={cn(
                "flex cursor-pointer flex-col items-center rounded-2xl border-2 border-input bg-card p-2 text-center transition-colors has-focus-visible:ring-4 has-focus-visible:ring-ring/50",
                difficulty === level && "border-primary bg-primary text-primary-foreground",
              )}
            >
              <input
                data-sfx={level}
                type="radio"
                name="difficulty"
                value={level}
                checked={difficulty === level}
                onChange={() => save({ difficulty: level, category_ids })}
                className="sr-only"
              />
              <span className="font-bold">{DIFFICULTY_LABEL[level]}</span>
              <span className="text-xs opacity-85">{DIFFICULTY_HINT[level]}</span>
            </label>
          ))}
        </div>
      </fieldset>

      <fieldset>
        <legend className="mb-2 font-display text-lg font-semibold">Kategori</legend>
        <div className="flex flex-wrap gap-2">
          {enabled.map((category) => {
            const selected = category_ids.includes(category.id);
            return (
              <button
                key={category.id}
                type="button"
                aria-pressed={selected}
                onClick={() => toggle(category.id)}
                className="inline-flex min-h-11 items-center gap-2 rounded-full border-2 bg-card px-4 text-sm font-bold outline-none focus-visible:ring-4 focus-visible:ring-ring/50"
                style={
                  selected
                    ? {
                        backgroundColor: category.color,
                        borderColor: category.color,
                        color: readableTextColor(category.color),
                      }
                    : { borderColor: category.color }
                }
              >
                {selected && <Check aria-hidden className="size-4" />}
                {category.name}
              </button>
            );
          })}
        </div>
        {categories && !enabled.some((c) => category_ids.includes(c.id)) && (
          <p className="mt-2 text-sm font-bold text-destructive">Pilih minimal satu kategori.</p>
        )}
      </fieldset>
    </div>
  );
}
