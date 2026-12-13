"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Play } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { GameOptions } from "@/components/game/game-options";
import { PageShell } from "@/components/layout/page-shell";
import { PlayerManager } from "@/components/players/player-manager";
import { EmptyState } from "@/components/shared/empty-state";
import { Loading } from "@/components/shared/loading";
import { Button } from "@/components/ui/button";
import { Card, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { APP_CONFIG } from "@/config/app";
import { useAction } from "@/hooks/use-action";
import { useCategories, useOpenSession, useSessionDetail } from "@/hooks/use-data";
import { sessionNameSchema } from "@/modules/sessions/schemas";
import { playSfx } from "@/infrastructure/audio/engine";
import { services } from "@/modules/services";
import type { GameSession } from "@/modules/sessions/types";

const nameFormSchema = z.object({ name: sessionNameSchema });

/** Saves the name as soon as the field is left, so a refresh never loses it. */
function GameNameForm({ session }: { session: GameSession }) {
  const { run } = useAction();
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm({ resolver: zodResolver(nameFormSchema), defaultValues: { name: session.name } });

  const save = handleSubmit(({ name }) => run(() => services.sessions.renameSession(session.id, name)));

  return (
    <form
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        void save();
      }}
      className="space-y-1"
    >
      <Label htmlFor="game-name">Nama permainan</Label>
      <Input id="game-name" maxLength={60} autoComplete="off" {...register("name", { onBlur: save })} />
      {errors.name && (
        <p role="alert" className="text-sm font-bold text-destructive">
          {errors.name.message}
        </p>
      )}
    </form>
  );
}

function SetupForm({ session, onStarting }: { session: GameSession; onStarting: (starting: boolean) => void }) {
  const router = useRouter();
  const { run, busy } = useAction();
  const detail = useSessionDetail(session.id);
  const categories = useCategories();

  const activePlayers = detail?.players.filter((p) => p.is_active).length ?? 0;
  const hasCategory = categories?.some((c) => c.is_active && session.settings.category_ids.includes(c.id));
  const missing = APP_CONFIG.minPlayersToStart - activePlayers;
  const blocker =
    missing > 0
      ? `Tambah ${missing} pemain lagi untuk mulai.`
      : !hasCategory
        ? "Pilih minimal satu kategori."
        : null;

  const start = async () => {
    onStarting(true);
    if (await run(() => services.game.startGame(session.id))) {
      playSfx("start");
      router.push("/game/");
    } else onStarting(false);
  };

  return (
    <>
      <Card>
        <GameNameForm session={session} />
      </Card>
      <Card className="space-y-3">
        <CardTitle>Pemain</CardTitle>
        <PlayerManager sessionId={session.id} />
      </Card>
      <Card>
        <GameOptions session={session} />
      </Card>
      <div className="sticky bottom-3 space-y-2">
        {blocker && (
          <p id="start-blocker" className="mx-auto w-fit rounded-full bg-card px-4 py-1 text-sm font-bold shadow">
            {blocker}
          </p>
        )}
        <Button
          data-sfx="none"
          size="lg"
          className="w-full"
          onClick={start}
          disabled={busy || blocker !== null}
          aria-describedby={blocker ? "start-blocker" : undefined}
        >
          <Play /> Mulai Main
        </Button>
      </div>
    </>
  );
}

export default function SetupPage() {
  const session = useOpenSession();
  const { run } = useAction();
  const [attempted, setAttempted] = useState(false);
  // Keeps the "already running" notice from flashing between start and navigation.
  const [starting, setStarting] = useState(false);

  // Creates the draft once. Not re-run when the draft later becomes a game.
  useEffect(() => {
    if (attempted) return;
    void run(() => services.sessions.openDraft()).then(() => setAttempted(true));
  }, [attempted, run]);

  return (
    <PageShell title="Persiapan" back="/truth-or-dare/">
      {!session || starting ? (
        <Loading />
      ) : session.status === "playing" ? (
        <EmptyState icon={Play} title="Permainan masih berjalan" description="Lanjutkan, atau akhiri dulu.">
          <Button asChild>
            <Link href="/game/">Lanjutkan</Link>
          </Button>
        </EmptyState>
      ) : (
        <SetupForm key={session.id} session={session} onStarting={setStarting} />
      )}
    </PageShell>
  );
}
