"use client";

import { Minus, Play, Plus } from "lucide-react";
import { motion } from "motion/react";
import { useState, type ReactNode } from "react";
import { HowToPlay } from "@/components/shared/how-to-play";
import { Button } from "@/components/ui/button";
import { Card, CardTitle } from "@/components/ui/card";
import { DECKS, type DeckId } from "@/data/tebak-jidat/words";
import { useAction } from "@/hooks/use-action";
import { playSfx } from "@/infrastructure/audio/engine";
import { cn } from "@/lib/utils";
import { MAX_TEAMS, MIN_TEAMS, TURN_SECONDS } from "@/modules/tebak-jidat/engine";
import { services } from "@/modules/services";

const STEPS: ReactNode[] = [
  "Satu orang dari tim yang dapat giliran menempelkan HP di dahi, layarnya menghadap teman-teman.",
  "Penebak bertanya untuk mencari tahu kata di dahinya, misalnya \"Aku manusia?\"",
  <>
    Teman satu tim hanya boleh menjawab <b>Iya</b>, <b>Tidak</b>, atau <b>Hampir</b>. Dilarang menyebut katanya.
  </>,
  <>
    Tebakan benar: <b>tundukkan</b> HP. Mau lewati: <b>dongakkan</b> HP. Tombol di layar juga bisa diketuk.
  </>,
  "Setiap kata yang tertebak satu poin. Skor tertinggi menang.",
];

export function TebakJidatSetup() {
  const { run, busy } = useAction();
  const [deck, setDeck] = useState<DeckId>(DECKS[0].id);
  const [seconds, setSeconds] = useState<number>(60);
  const [teams, setTeams] = useState(MIN_TEAMS);

  const start = async () => {
    if (await run(() => services.tebakJidat.start(deck, seconds, teams))) playSfx("start");
  };

  return (
    <>
      <div aria-hidden className="flex justify-center py-2">
        <motion.div
          initial={{ rotate: 0, y: 16 }}
          animate={{ rotate: -6, y: 0 }}
          transition={{ type: "spring", bounce: 0.6 }}
          className="rounded-3xl border-4 border-white bg-truth px-10 py-6 text-center font-display text-4xl font-bold text-white shadow-lg"
        >
          Gajah?
        </motion.div>
      </div>
      <p className="text-center font-display text-2xl font-semibold text-balance">
        Katanya ada di jidatmu. Bisa tebak?
      </p>

      <Card className="space-y-3">
        <CardTitle>Pilih kategori</CardTitle>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
          {DECKS.map(({ id, name, hint }) => (
            <button
              key={id}
              type="button"
              aria-pressed={deck === id}
              onClick={() => setDeck(id)}
              className={cn(
                "rounded-2xl border-2 p-3 text-left last:odd:col-span-2 sm:last:odd:col-span-1 transition-colors outline-none focus-visible:ring-4 focus-visible:ring-ring/50",
                deck === id ? "border-primary bg-primary text-primary-foreground" : "border-input bg-card",
              )}
            >
              <span className="block font-bold">{name}</span>
              <span className="block text-xs opacity-80">{hint}</span>
            </button>
          ))}
        </div>
      </Card>

      <Card className="space-y-4">
        <div className="space-y-2">
          <CardTitle>Waktu per giliran</CardTitle>
          <div className="grid grid-cols-3 gap-2">
            {TURN_SECONDS.map((option) => (
              <Button
                key={option}
                variant={seconds === option ? "default" : "outline"}
                raised={false}
                aria-pressed={seconds === option}
                onClick={() => setSeconds(option)}
              >
                {option} detik
              </Button>
            ))}
          </div>
        </div>
        <div className="flex items-center justify-between gap-3">
          <CardTitle>Jumlah tim</CardTitle>
          <div className="flex items-center gap-2">
            <Button variant="outline" size="icon" aria-label="Kurangi tim" disabled={teams <= MIN_TEAMS} onClick={() => setTeams(teams - 1)}>
              <Minus />
            </Button>
            <output aria-label="Jumlah tim" className="w-8 text-center text-2xl font-bold">
              {teams}
            </output>
            <Button variant="outline" size="icon" aria-label="Tambah tim" disabled={teams >= MAX_TEAMS} onClick={() => setTeams(teams + 1)}>
              <Plus />
            </Button>
          </div>
        </div>
      </Card>

      <Button data-sfx="none" size="lg" className="w-full" onClick={start} disabled={busy}>
        <Play /> Mulai Main
      </Button>

      <HowToPlay steps={STEPS} />
    </>
  );
}
