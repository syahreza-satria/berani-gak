"use client";

import { ArrowRight, Minus, Play, Plus, UserPlus, Users, X } from "lucide-react";
import { motion } from "motion/react";
import { useState, type ReactNode } from "react";
import { HowToPlay } from "@/components/shared/how-to-play";
import { Button } from "@/components/ui/button";
import { Card, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { useAction } from "@/hooks/use-action";
import { playSfx } from "@/infrastructure/audio/engine";
import { AppError, validate } from "@/lib/errors";
import { cn } from "@/lib/utils";
import {
  MAX_PLAYERS,
  maxInfiltrators,
  MIN_PLAYERS,
  suggestRoles,
  type Role,
  type RoleCounts,
} from "@/modules/penyusup/engine";
import { nameSchema } from "@/modules/penyusup/service";
import { services } from "@/modules/services";
import { ROLE_LABEL, RoleCard } from "./role-card";

const HERO: { role: Role; tilt: number; lift: number }[] = [
  { role: "warga", tilt: -10, lift: 8 },
  { role: "penyusup", tilt: 0, lift: -6 },
  { role: "buta", tilt: 10, lift: 8 },
];

const STEPS: ReactNode[] = [
  <>
    Semua <b>Civilian</b> dapat kata rahasia yang sama. Kata <b>Undercover</b> mirip tapi beda. <b>Mr. White</b> tidak
    dapat kata sama sekali.
  </>,
  "Oper HP. Tiap pemain melihat katanya sendiri, lalu menyembunyikannya.",
  "Bergiliran beri satu petunjuk, diskusi, lalu voting siapa yang dikeluarkan.",
  "Civilian menang kalau semua Undercover dan Mr. White keluar. Undercover menang kalau tinggal satu Civilian.",
  "Mr. White juga menang sendirian kalau bisa menebak kata Civilian saat dikeluarkan.",
];

/** The three roles fanned out. Decoration only. */
function Hero() {
  return (
    <div aria-hidden className="flex justify-center py-3">
      {HERO.map(({ role, tilt, lift }) => (
        <motion.div
          key={role}
          initial={{ y: 24, rotate: 0 }}
          animate={{ y: lift, rotate: tilt }}
          transition={{ type: "spring", bounce: 0.5 }}
          className={role === "penyusup" ? "relative z-10 -mx-3 w-36" : "w-28"}
        >
          <RoleCard role={role} decorative className="w-full rounded-2xl border-4 border-white" />
        </motion.div>
      ))}
    </div>
  );
}

function RoleTile({ role, hint, children }: { role: Role; hint: string; children: ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-2 rounded-3xl border-2 bg-card p-0.5 pb-2 text-center shadow-sm sm:p-3">
      <RoleCard role={role} decorative className="w-full rounded-2xl" />
      <span className="text-sm leading-tight font-bold sm:text-lg">{ROLE_LABEL[role]}</span>
      <span className="text-xs text-muted-foreground sm:text-sm">{hint}</span>
      {/* Pushed to the bottom, so the counts line up whatever the hint's length. */}
      <div className="mt-auto flex h-11 items-center">{children}</div>
    </div>
  );
}

function Stepper({
  label,
  value,
  min,
  max,
  onChange,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  onChange: (value: number) => void;
}) {
  return (
    <div className="flex items-center sm:gap-1">
      <Button className="size-8 sm:size-11" variant="outline" size="icon" aria-label={`Kurangi ${label}`} disabled={value <= min} onClick={() => onChange(value - 1)}>
        <Minus />
      </Button>
      <output aria-label={label} className="w-5 text-center text-xl font-bold sm:w-8 sm:text-2xl">
        {value}
      </output>
      <Button className="size-8 sm:size-11" variant="outline" size="icon" aria-label={`Tambah ${label}`} disabled={value >= max} onClick={() => onChange(value + 1)}>
        <Plus />
      </Button>
    </div>
  );
}

export function PenyusupSetup({ initialNames }: { initialNames: string[] }) {
  const { run, busy } = useAction();
  const [names, setNames] = useState(initialNames);
  const [draft, setDraft] = useState("");
  /** `null` follows the suggestion for the current number of players. */
  const [chosen, setChosen] = useState<RoleCounts | null>(null);
  const [step, setStep] = useState<"players" | "roles">("players");

  const limit = Math.max(1, maxInfiltrators(names.length));
  const wanted = chosen ?? suggestRoles(names.length);
  const penyusup = Math.min(wanted.penyusup, limit);
  const buta = Math.min(wanted.buta, limit - penyusup);
  const missing = MIN_PLAYERS - names.length;

  const save = (next: string[]) => {
    setNames(next);
    void run(() => services.penyusup.saveNames(next));
  };

  const add = async () => {
    const added = await run(async () => {
      const name = validate(nameSchema, draft);
      if (names.some((n) => n.toLowerCase() === name.toLowerCase())) {
        throw new AppError("VALIDATION", "Nama itu sudah ada.");
      }
      save([...names, name]);
    });
    if (!added) return;
    playSfx("join");
    setDraft("");
  };

  const goTo = (next: typeof step) => {
    setStep(next);
    window.scrollTo(0, 0);
  };

  const start = async () => {
    if (await run(() => services.penyusup.start(names, { penyusup, buta }))) playSfx("start");
  };

  if (step === "roles") {
    return (
      <div className="my-auto flex flex-col gap-4">
        <div className="text-center">
          <p className="text-sm font-bold text-muted-foreground">Langkah 2 dari 2</p>
          <p className="font-display text-2xl font-semibold text-balance sm:text-3xl">Siapa saja yang menyamar?</p>
        </div>

        <div className="grid grid-cols-3 gap-1.5 sm:gap-3">
          <RoleTile role="warga" hint="Kata yang sama">
            {/* Whoever is left after the other two roles. */}
            <output aria-label="Civilian" className="text-2xl font-bold">
              {names.length - penyusup - buta}
            </output>
          </RoleTile>
          <RoleTile role="penyusup" hint="Kata mirip">
            <Stepper
              label="Undercover"
              value={penyusup}
              min={1}
              max={limit - buta}
              onChange={(value) => setChosen({ penyusup: value, buta })}
            />
          </RoleTile>
          <RoleTile role="buta" hint="Tanpa kata">
            <Stepper
              label="Mr. White"
              value={buta}
              min={0}
              max={limit - penyusup}
              onChange={(value) => setChosen({ penyusup, buta: value })}
            />
          </RoleTile>
        </div>

        <Card className="space-y-3">
          <div className="flex items-center justify-between gap-3">
            <CardTitle>{names.length} pemain</CardTitle>
            <Button data-sfx="page" variant="outline" size="sm" onClick={() => goTo("players")}>
              <Users /> Ubah pemain
            </Button>
          </div>
          <ul className="flex flex-wrap gap-2">
            {names.map((name) => (
              <li key={name} className="max-w-full truncate rounded-full bg-muted px-3 py-1 text-sm font-bold">
                {name}
              </li>
            ))}
          </ul>
          <p className="text-sm text-muted-foreground">Peran dibagikan secara acak. Tidak ada yang tahu siapa dapat apa.</p>
        </Card>

        <Button data-sfx="none" size="lg" className="w-full" onClick={start} disabled={busy || missing > 0}>
          <Play /> Bagikan Kata
        </Button>
      </div>
    );
  }

  return (
    <>
      <Hero />
      <p className="text-center font-display text-2xl font-semibold text-balance">
        Satu orang beda kata. Temukan sebelum terlambat!
      </p>

      <Card className="space-y-3">
        <p className="text-sm font-bold text-muted-foreground">Langkah 1 dari 2</p>
        <CardTitle>Pemain ({names.length})</CardTitle>
        <form
          className="flex gap-2"
          onSubmit={(event) => {
            event.preventDefault();
            void add();
          }}
        >
          <Input
            aria-label="Nama pemain"
            placeholder="Nama pemain"
            autoComplete="off"
            enterKeyHint="done"
            maxLength={40}
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
          />
          <Button type="submit" disabled={names.length >= MAX_PLAYERS}>
            <UserPlus /> Tambah
          </Button>
        </form>
        <ul aria-label="Pemain" className="space-y-2">
          {names.map((name) => (
            <li key={name} className="flex items-center gap-2 rounded-2xl bg-muted py-1.5 pr-1.5 pl-4">
              <span className="min-w-0 flex-1 truncate font-bold">{name}</span>
              <Button
                data-sfx="leave"
                variant="ghost"
                size="icon"
                aria-label={`Hapus ${name}`}
                onClick={() => save(names.filter((n) => n !== name))}
              >
                <X />
              </Button>
            </li>
          ))}
        </ul>
      </Card>


      <div className={cn("space-y-2", missing <= 0 && "sticky bottom-3")}>
        {missing > 0 && (
          <p className="mx-auto w-fit rounded-full bg-card px-4 py-1 text-sm font-bold shadow">
            Tambah {missing} pemain lagi untuk lanjut.
          </p>
        )}
        <Button data-sfx="page" size="lg" className="w-full" onClick={() => goTo("roles")} disabled={missing > 0}>
          Selanjutnya <ArrowRight />
        </Button>
      </div>

      <HowToPlay steps={STEPS} />
    </>
  );
}
