"use client";

import { Flag, Play, SlidersHorizontal, Users } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { GameOptions } from "@/components/game/game-options";
import { TurnStage } from "@/components/game/turn-stage";
import { PageShell } from "@/components/layout/page-shell";
import { PlayerManager } from "@/components/players/player-manager";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { EmptyState } from "@/components/shared/empty-state";
import { SoundToggle } from "@/components/shared/sound-toggle";
import { Loading } from "@/components/shared/loading";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { useAction } from "@/hooks/use-action";
import { useActiveSession, useCategories, useSessionDetail } from "@/hooks/use-data";
import { APP_CONFIG } from "@/config/app";
import { playSfx } from "@/infrastructure/audio/engine";
import { DIFFICULTY_LABEL } from "@/lib/labels";
import { useUiStore } from "@/modules/game/stores/ui-store";
import { services } from "@/modules/services";
import type { GameSession } from "@/modules/sessions/types";

function ActiveGame({ session, onEnd }: { session: GameSession; onEnd: () => void }) {
  const detail = useSessionDetail(session.id);
  const categories = useCategories();
  const { run, busy } = useAction();
  const setSpinning = useUiStore((state) => state.setSpinning);
  const chosen = categories?.filter((c) => c.is_active && session.settings.category_ids.includes(c.id)) ?? [];

  useEffect(() => {
    void run(() => services.game.resumeGame(session.id));
    // Leaving the screen mid-shuffle must not replay it on return.
    return () => setSpinning(false);
  }, [session.id, run, setSpinning]);

  return (
    <>
      <div className="flex flex-wrap items-center gap-2">
        <Badge variant="warning">Giliran {Math.max(session.turn_number, 1)}</Badge>
        <Badge>{DIFFICULTY_LABEL[session.settings.difficulty]}</Badge>
        <Badge variant="muted" title={chosen.map((c) => c.name).join(", ")}>
          {chosen.length === 1 ? chosen[0].name : `${chosen.length} kategori`}
        </Badge>

        <span className="ml-auto flex gap-2">
          <Dialog>
            <DialogTrigger asChild>
              <Button variant="outline" size="icon" aria-label="Pemain">
                <Users />
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogTitle>Pemain</DialogTitle>
              <DialogDescription>Tambah, ganti nama, atau keluarkan pemain, dan lihat statistiknya.</DialogDescription>
              <PlayerManager sessionId={session.id} showStats />
            </DialogContent>
          </Dialog>
          <Dialog>
            <DialogTrigger asChild>
              <Button variant="outline" size="icon" aria-label="Pengaturan permainan">
                <SlidersHorizontal />
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogTitle>Pengaturan permainan</DialogTitle>
              <DialogDescription>Berlaku mulai kartu berikutnya yang dibuka.</DialogDescription>
              <GameOptions session={session} />
            </DialogContent>
          </Dialog>
          <ConfirmDialog
            trigger={
              <Button variant="outline" size="sm" className="h-11" disabled={busy}>
                <Flag /> Akhiri
              </Button>
            }
            title="Akhiri permainan ini?"
            description="Semua disimpan ke riwayat. Kartu yang masih terbuka dihitung sebagai diganti."
            confirmLabel="Akhiri Permainan"
            destructive
            onConfirm={onEnd}
          />
        </span>
      </div>

      {detail ? <TurnStage session={session} players={detail.players} /> : <Loading />}
    </>
  );
}

export default function GamePage() {
  const router = useRouter();
  const session = useActiveSession();
  const { run } = useAction();
  const [ending, setEnding] = useState(false);

  const end = async (id: string) => {
    setEnding(true);
    if (await run(() => services.game.endGame())) {
      playSfx("end");
      router.replace(`/summary/?id=${id}`);
    } else setEnding(false);
  };

  return (
    <PageShell back="/truth-or-dare/" title={session?.name ?? APP_CONFIG.name} actions={<SoundToggle />}>
      {ending || session === undefined ? (
        <Loading />
      ) : session === null ? (
        <EmptyState icon={Play} title="Belum ada permainan" description="Siapkan pemain dulu untuk mulai.">
          <Button asChild>
            <Link href="/setup/">Mulai Permainan Baru</Link>
          </Button>
        </EmptyState>
      ) : (
        <ActiveGame key={session.id} session={session} onEnd={() => end(session.id)} />
      )}
    </PageShell>
  );
}
