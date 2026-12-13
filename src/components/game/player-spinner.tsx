"use client";

import { motion } from "motion/react";
import { useEffect, useState } from "react";
import { playSfx } from "@/infrastructure/audio/engine";

const STEP_MS = 90;
const STEPS = 16;

/**
 * Purely decorative shuffle. The pick is already saved before this starts, so a
 * refresh mid-animation shows the same player.
 */
export function PlayerSpinner({ names, onDone }: { names: string[]; onDone: () => void }) {
  const [step, setStep] = useState(0);

  useEffect(() => {
    if (step >= STEPS) {
      onDone();
      return;
    }
    playSfx("tick");
    // Each step is a little slower than the last, like a wheel coming to rest.
    const timer = setTimeout(() => setStep((s) => s + 1), STEP_MS + step * 6);
    return () => clearTimeout(timer);
  }, [step, onDone]);

  return (
    <div role="status" className="flex flex-1 flex-col items-center justify-center gap-4 text-center">
      <p className="text-lg font-bold text-muted-foreground">Siapa berikutnya?</p>
      <motion.p
        key={step}
        aria-hidden
        initial={{ y: 24, opacity: 0.3 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ duration: 0.08 }}
        className="max-w-full font-display text-5xl font-bold break-words text-primary"
      >
        {names[step % Math.max(names.length, 1)]}
      </motion.p>
      <span className="sr-only">Sedang mengacak pemain…</span>
    </div>
  );
}
