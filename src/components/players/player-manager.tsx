"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Check, Pencil, RotateCcw, UserMinus, UserPlus, X } from "lucide-react";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useAction } from "@/hooks/use-action";
import { useSessionDetail } from "@/hooks/use-data";
import { playSfx } from "@/infrastructure/audio/engine";
import type { PlayerStats } from "@/modules/history/stats";
import { playerFormSchema } from "@/modules/players/schemas";
import { services } from "@/modules/services";

function AddPlayerForm() {
  const { run } = useAction();
  const {
    register,
    handleSubmit,
    reset,
    setFocus,
    formState: { errors },
  } = useForm({ resolver: zodResolver(playerFormSchema), defaultValues: { name: "" } });

  const submit = handleSubmit(async ({ name }) => {
    if (await run(() => services.players.addPlayer(name))) {
      playSfx("join");
      reset();
      setFocus("name");
    }
  }, () => playSfx("error"));

  return (
    <form onSubmit={submit} noValidate>
      <div className="flex gap-2">
        <Input
          {...register("name")}
          aria-label="Nama pemain"
          aria-invalid={errors.name !== undefined}
          aria-describedby={errors.name ? "player-name-error" : undefined}
          placeholder="Nama pemain"
          autoComplete="off"
          enterKeyHint="done"
        />
        <Button type="submit">
          <UserPlus /> Tambah
        </Button>
      </div>
      {errors.name && (
        <p id="player-name-error" role="alert" className="mt-1 text-sm font-bold text-destructive">
          {errors.name.message}
        </p>
      )}
    </form>
  );
}

function PlayerRow({ stats, showStats }: { stats: PlayerStats; showStats: boolean }) {
  const { player } = stats;
  const { run } = useAction();
  const [draft, setDraft] = useState<string | null>(null);

  if (draft !== null) {
    return (
      <li>
        <form
          className="flex gap-2"
          onSubmit={async (event) => {
            event.preventDefault();
            if (await run(() => services.players.updatePlayer(player.id, draft))) setDraft(null);
          }}
        >
          <Input
            autoFocus
            aria-label={`Nama baru untuk ${player.name}`}
            value={draft}
            maxLength={40}
            onChange={(event) => setDraft(event.target.value)}
          />
          <Button type="submit" size="icon" aria-label="Simpan nama">
            <Check />
          </Button>
          <Button variant="outline" size="icon" aria-label="Batal ganti nama" onClick={() => setDraft(null)}>
            <X />
          </Button>
        </form>
      </li>
    );
  }

  return (
    <li className="flex items-center gap-2 rounded-2xl bg-muted py-1.5 pr-1.5 pl-4">
      <span className="min-w-0 flex-1">
        <span className="block truncate font-bold">{player.name}</span>
        {showStats && (
          <span className="block text-xs text-muted-foreground">
            {stats.completed} selesai · {stats.skipped} dilewati · {stats.truth} truth · {stats.dare} dare
          </span>
        )}
      </span>
      {player.is_active ? (
        <>
          <Button variant="ghost" size="icon" aria-label={`Ganti nama ${player.name}`} onClick={() => setDraft(player.name)}>
            <Pencil />
          </Button>
          <ConfirmDialog
            trigger={
              <Button variant="ghost" size="icon" aria-label={`Keluarkan ${player.name}`}>
                <UserMinus />
              </Button>
            }
            title={`Keluarkan ${player.name}?`}
            description="Dia tidak ikut diacak lagi. Riwayatnya tetap tersimpan dan bisa dimasukkan kembali."
            confirmLabel="Keluarkan"
            destructive
            onConfirm={async () => {
              if (await run(() => services.players.deactivatePlayer(player.id))) playSfx("leave");
            }}
          />
        </>
      ) : (
        <Button
          data-sfx="none"
          variant="outline"
          size="sm"
          onClick={async () => {
            if (await run(() => services.players.reactivatePlayer(player.id))) playSfx("join");
          }}
        >
          <RotateCcw /> Ajak lagi
        </Button>
      )}
    </li>
  );
}

export function PlayerManager({ sessionId, showStats = false }: { sessionId: string; showStats?: boolean }) {
  const detail = useSessionDetail(sessionId);
  // Stats are ranked; the roster reads better in the order people joined.
  const byId = new Map(detail?.playerStats.map((stats) => [stats.player.id, stats]));
  const roster = detail?.players.map((player) => byId.get(player.id)!) ?? [];
  const active = roster.filter((stats) => stats.player.is_active);
  const removed = roster.filter((stats) => !stats.player.is_active);

  return (
    <div className="space-y-3">
      <AddPlayerForm />
      <p className="text-sm font-bold text-muted-foreground">
        {active.length} pemain aktif
      </p>
      <ul aria-label="Pemain aktif" className="space-y-2">
        {active.map((stats) => (
          <PlayerRow key={stats.player.id} stats={stats} showStats={showStats} />
        ))}
      </ul>
      {removed.length > 0 && (
        <details>
          <summary className="rounded-lg py-2 text-sm font-bold">Pemain yang keluar ({removed.length})</summary>
          <ul className="mt-2 space-y-2">
            {removed.map((stats) => (
              <PlayerRow key={stats.player.id} stats={stats} showStats={showStats} />
            ))}
          </ul>
        </details>
      )}
    </div>
  );
}
