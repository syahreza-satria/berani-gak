"use client";

import { Minus, Play, Plus, UserPlus, X } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { useAction } from "@/hooks/use-action";
import { playSfx } from "@/infrastructure/audio/engine";
import { AppError, validate } from "@/lib/errors";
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
import { RoleCard } from "./role-card";

function Stepper({
  role,
  label,
  hint,
  value,
  min,
  max,
  onChange,
}: {
  role: Role;
  label: string;
  hint: string;
  value: number;
  min: number;
  max: number;
  onChange: (value: number) => void;
}) {
  return (
    <div className="flex items-center gap-3">
      <RoleCard role={role} decorative className="w-14" />
      <span className="min-w-0 flex-1">
        <span className="block font-bold">{label}</span>
        <span className="block text-xs text-muted-foreground">{hint}</span>
      </span>
      <Button variant="outline" size="icon" aria-label={`Kurangi ${label}`} disabled={value <= min} onClick={() => onChange(value - 1)}>
        <Minus />
      </Button>
      <output aria-label={label} className="w-6 text-center text-xl font-bold">
        {value}
      </output>
      <Button variant="outline" size="icon" aria-label={`Tambah ${label}`} disabled={value >= max} onClick={() => onChange(value + 1)}>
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

  const start = async () => {
    if (await run(() => services.penyusup.start(names, { penyusup, buta }))) playSfx("start");
  };

  return (
    <>
      <Card className="space-y-2 text-sm">
        <CardTitle>Cara main</CardTitle>
        <p>
          Semua <b>Civilian</b> dapat kata rahasia yang sama. Kata <b>Undercover</b> mirip tapi beda. <b>Mr. White</b> tidak
          dapat kata sama sekali. Bergiliran beri satu petunjuk, lalu voting siapa yang dikeluarkan.
        </p>
        <p>
          Civilian menang kalau semua Undercover dan Mr. White keluar. Undercover menang kalau tinggal satu Civilian. Mr. White juga menang
          sendirian kalau bisa menebak kata Civilian saat dikeluarkan.
        </p>
      </Card>

      <Card className="space-y-3">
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

      <Card className="space-y-3">
        <CardTitle>Peran</CardTitle>
        <Stepper
          role="penyusup"
          label="Undercover"
          hint="Kata mirip tapi beda"
          value={penyusup}
          min={1}
          max={limit - buta}
          onChange={(value) => setChosen({ penyusup: value, buta })}
        />
        <Stepper
          role="buta"
          label="Mr. White"
          hint="Tidak dapat kata"
          value={buta}
          min={0}
          max={limit - penyusup}
          onChange={(value) => setChosen({ penyusup, buta: value })}
        />
      </Card>

      <div className="sticky bottom-3 space-y-2">
        {missing > 0 && (
          <p className="mx-auto w-fit rounded-full bg-card px-4 py-1 text-sm font-bold shadow">
            Tambah {missing} pemain lagi untuk mulai.
          </p>
        )}
        <Button data-sfx="none" size="lg" className="w-full" onClick={start} disabled={busy || missing > 0}>
          <Play /> Bagikan Kata
        </Button>
      </div>
    </>
  );
}
