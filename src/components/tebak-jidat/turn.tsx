"use client";

import { Check, SkipForward, X } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { playSfx } from "@/infrastructure/audio/engine";
import { cn } from "@/lib/utils";
import { createTiltReader, screenUp, type Answer } from "@/modules/tebak-jidat/engine";

export interface Played {
  word: string;
  answer: Answer;
}

const COUNTDOWN = 3;

/** Keeps the screen on: nobody touches a phone held to a forehead. */
function useWakeLock() {
  useEffect(() => {
    let lock: WakeLockSentinel | undefined;
    let done = false;
    navigator.wakeLock
      ?.request("screen")
      .then((sentinel) => {
        if (done) void sentinel.release();
        else lock = sentinel;
      })
      .catch(() => {});
    return () => {
      done = true;
      void lock?.release();
    };
  }, []);
}

/** The full-screen turn: a short countdown, then words until the time is up. */
export function TebakJidatTurn({
  queue,
  seconds,
  onDone,
  onCancel,
}: {
  queue: string[];
  seconds: number;
  onDone: (played: Played[]) => void;
  onCancel: () => void;
}) {
  const [elapsed, setElapsed] = useState(0);
  const [played, setPlayed] = useState<Played[]>([]);
  const [flash, setFlash] = useState<Answer | null>(null);
  const counting = elapsed < COUNTDOWN;
  const left = Math.min(seconds, seconds + COUNTDOWN - elapsed);
  const word = queue[played.length];
  /** Long names shrink so no single word is wider than the screen. */
  const longest = Math.max(...(word ?? "").split(" ").map((part) => part.length), 1);
  const finished = left <= 0 || word === undefined;
  useWakeLock();

  useEffect(() => {
    const startedAt = Date.now();
    const timer = setInterval(() => setElapsed(Math.floor((Date.now() - startedAt) / 1000)), 200);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    if (finished) return;
    if (counting || left <= 5) playSfx("tick");
  }, [elapsed, counting, left, finished]);

  useEffect(() => {
    if (!finished) return;
    playSfx("end");
    onDone(played);
  }, [finished, played, onDone]);

  /** Ignores answers for a moment, so one gesture or double tap counts once. */
  const answeredAt = useRef(0);
  const answer = useCallback(
    (result: Answer) => {
      if (counting || word === undefined || Date.now() - answeredAt.current < 500) return;
      answeredAt.current = Date.now();
      setPlayed((list) => [...list, { word, answer: result }]);
      setFlash(result);
      playSfx(result === "correct" ? "success" : "skip");
      navigator.vibrate?.(result === "correct" ? 60 : [30, 40, 30]);
    },
    [counting, word],
  );

  useEffect(() => {
    if (!flash) return;
    const timer = setTimeout(() => setFlash(null), 450);
    return () => clearTimeout(timer);
  }, [flash, played.length]);

  // The reader and the latest `answer` live in refs, so the listener stays put
  // and remembers that the phone was upright.
  const answerRef = useRef(answer);
  useEffect(() => {
    answerRef.current = answer;
  }, [answer]);

  useEffect(() => {
    const read = createTiltReader();
    const onTilt = (event: DeviceOrientationEvent) => {
      if (event.beta === null || event.gamma === null) return;
      const result = read(screenUp(event.beta, event.gamma));
      if (result) answerRef.current(result);
    };
    window.addEventListener("deviceorientation", onTilt);
    return () => window.removeEventListener("deviceorientation", onTilt);
  }, []);

  return (
    <main
      className={cn(
        "fixed inset-0 z-40 flex flex-col gap-3 p-4 pt-[max(1rem,env(safe-area-inset-top))] pb-[max(1rem,env(safe-area-inset-bottom))] text-white transition-colors",
        flash === "correct" ? "bg-success" : flash === "skip" ? "bg-dare" : "bg-truth",
      )}
    >
      <div className="flex items-center justify-between">
        <Button variant="ghost" size="icon" className="text-white hover:bg-white/15" aria-label="Batalkan giliran" onClick={onCancel}>
          <X />
        </Button>
        {!counting && (
          <>
            <output aria-label="Sisa waktu" className="font-display text-4xl font-bold tabular-nums">
              {left}
            </output>
            <output aria-label="Benar" className="w-11 text-center text-2xl font-bold">
              {played.filter((p) => p.answer === "correct").length}
            </output>
          </>
        )}
      </div>

      {counting ? (
        <div className="m-auto text-center">
          <p className="text-2xl font-bold">Tempel HP di dahi!</p>
          <p className="font-display text-[30vmin] leading-none font-bold">{COUNTDOWN - elapsed}</p>
        </div>
      ) : (
        <>
          <p
            data-testid="jidat-word"
            className="my-auto text-center font-display leading-tight font-bold text-balance"
            style={{ fontSize: `min(16vw, 26vh, ${150 / longest}vw)` }}
          >
            {flash === "correct" ? "Benar!" : flash === "skip" ? "Lewat" : word}
          </p>
          <div className="grid grid-cols-2 gap-3">
            <Button data-sfx="none" size="lg" variant="secondary" onClick={() => answer("skip")}>
              <SkipForward /> Lewati
            </Button>
            <Button data-sfx="none" size="lg" variant="success" onClick={() => answer("correct")}>
              <Check /> Benar
            </Button>
          </div>
        </>
      )}
    </main>
  );
}
