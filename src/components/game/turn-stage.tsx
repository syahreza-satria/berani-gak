"use client";

import { ArrowRight, Check, Dice5, Hand, MessageCircleQuestion, RefreshCw, SearchX, SkipForward, Zap } from "lucide-react";
import { motion, useReducedMotion } from "motion/react";
import { useCallback, useEffect, useState } from "react";
import { EmptyState } from "@/components/shared/empty-state";
import { Button } from "@/components/ui/button";
import { APP_CONFIG } from "@/config/app";
import { useAction } from "@/hooks/use-action";
import { useSessionDetail } from "@/hooks/use-data";
import { playSfx } from "@/infrastructure/audio/engine";
import { isAppError } from "@/lib/errors";
import { DIFFICULTY_LABEL, TYPE_LABEL } from "@/lib/labels";
import { cn } from "@/lib/utils";
import { isTruthLocked } from "@/modules/game/engine/truth-limit";
import { useUiStore } from "@/modules/game/stores/ui-store";
import type { GameType } from "@/modules/game/types";
import type { Player } from "@/modules/players/types";
import { services } from "@/modules/services";
import type { GameSession } from "@/modules/sessions/types";
import { celebrate } from "./celebrate";
import { ChallengeCard } from "./challenge-card";
import { PlayerSpinner } from "./player-spinner";

function PlayerName({ name }: { name: string }) {
  return (
    <div className="text-center">
      <p className="text-sm font-bold tracking-wide text-muted-foreground uppercase">Giliran kamu</p>
      <motion.h2
        key={name}
        initial={{ scale: 0.6 }}
        animate={{ scale: 1 }}
        transition={{ type: "spring", bounce: 0.55 }}
        data-testid="current-player"
        className="text-5xl font-bold break-words text-primary sm:text-6xl"
      >
        {name}
      </motion.h2>
    </div>
  );
}

function TypeButton({ type, onClick, disabled }: { type: GameType; onClick: () => void; disabled: boolean }) {
  const Icon = type === "truth" ? MessageCircleQuestion : Zap;
  return (
    <Button
      data-sfx="none"
      variant={type}
      onClick={onClick}
      disabled={disabled}
      className="h-40 flex-col rounded-3xl font-display text-4xl [&_svg]:size-12"
    >
      <Icon /> {TYPE_LABEL[type]}
    </Button>
  );
}

export function TurnStage({ session, players }: { session: GameSession; players: Player[] }) {
  const { run, busy } = useAction();
  const reducedMotion = useReducedMotion();
  const spinning = useUiStore((state) => state.spinning);
  const setSpinning = useUiStore((state) => state.setSpinning);
  const stopSpinning = useCallback(() => {
    setSpinning(false);
    playSfx("pick");
  }, [setSpinning]);
  // Which type/difficulty/categories came up empty. Changing any of them clears it.
  const [emptyFor, setEmptyFor] = useState<string | null>(null);

  const entries = useSessionDetail(session.id)?.entries;
  const player = players.find((p) => p.id === session.current_player_id);
  const truthLocked = entries !== undefined && player !== undefined && isTruthLocked(entries, player.id);
  const activeNames = players.filter((p) => p.is_active).map((p) => p.name);
  const { phase, current_game_type: type, current_snapshot: snapshot } = session;
  const selectionKey = `${type}|${session.settings.difficulty}|${session.settings.category_ids.join()}`;

  const nextTurn = async () => {
    const spin = !reducedMotion && activeNames.length > 1;
    setSpinning(spin);
    if (!(await run(() => services.game.nextTurn(session.id)))) setSpinning(false);
    else if (!spin) playSfx("pick");
  };

  const choose = async (next: GameType) => {
    if (await run(() => services.game.chooseType(next))) playSfx(next);
  };

  const reveal = () =>
    run(async () => {
      try {
        await services.game.revealContent();
        playSfx("reveal");
      } catch (error) {
        if (!isAppError(error, "NO_CONTENT")) throw error;
        setEmptyFor(selectionKey);
      }
    });

  const complete = async () => {
    if (!(await run(() => services.game.completeChallenge()))) return;
    celebrate();
    playSfx("complete");
  };

  const skip = async () => {
    if (await run(() => services.game.skipChallenge())) playSfx("skip");
  };

  const change = async () => {
    if (await run(() => services.game.changeContent())) playSfx("shuffle");
  };

  const showsLock = truthLocked && phase === "choosing_type" && !spinning;
  useEffect(() => {
    if (showsLock) playSfx("locked");
  }, [showsLock]);

  if (spinning) return <PlayerSpinner names={activeNames} onDone={stopSpinning} />;

  if (phase === "selecting_player" || !player) {
    return (
      <div className="flex flex-1 flex-col items-center justify-center gap-5 text-center">
        <p className="font-display text-3xl font-semibold">Sudah siap semua?</p>
        <Button
          onClick={nextTurn}
          disabled={busy || activeNames.length === 0}
          className="h-48 w-48 flex-col rounded-full font-display text-2xl [&_svg]:size-14"
        >
          <Dice5 /> Acak pemain
        </Button>
        {activeNames.length === 0 && (
          <p className="font-bold text-destructive">Tidak ada pemain aktif. Tambah atau ajak lagi seseorang.</p>
        )}
      </div>
    );
  }

  return (
    <div className="flex flex-1 flex-col gap-5">
      <PlayerName name={player.name} />

      {phase === "choosing_type" && (
        <div className="my-auto space-y-3">
          <p className="text-center font-display text-2xl">Truth atau Dare?</p>
          <div className="grid grid-cols-2 gap-3">
            <TypeButton type="truth" onClick={() => choose("truth")} disabled={busy || truthLocked} />
            <TypeButton type="dare" onClick={() => choose("dare")} disabled={busy} />
          </div>
          {truthLocked && (
            <p role="status" className="text-center font-bold text-destructive">
              Sudah {APP_CONFIG.maxTruthsInARow} kali Truth berturut-turut. Sekarang harus Dare!
            </p>
          )}
        </div>
      )}

      {phase === "revealing_content" && type && (
        <div className="my-auto space-y-3">
          {emptyFor === selectionKey ? (
            <EmptyState
              icon={SearchX}
              title={`Tidak ada kartu ${TYPE_LABEL[type]} yang cocok`}
              description={`Tidak ada kartu ${TYPE_LABEL[type]} aktif tingkat ${DIFFICULTY_LABEL[session.settings.difficulty]} di kategori yang dipilih. Ubah pengaturan di atas, tambah kartu, atau ganti jenis.`}
            />
          ) : (
            <motion.button
              data-sfx="none"
              type="button"
              onClick={reveal}
              disabled={busy}
              whileTap={{ scale: 0.96 }}
              className={cn(
                "flex min-h-64 w-full flex-col items-center justify-center gap-4 rounded-[2rem] border-8 border-white text-white shadow-xl outline-none focus-visible:ring-4 focus-visible:ring-ring",
                type === "truth" ? "bg-truth" : "bg-dare",
              )}
            >
              <Hand aria-hidden className="size-14" />
              <span className="font-display text-3xl font-semibold">Ketuk untuk buka {TYPE_LABEL[type]}</span>
            </motion.button>
          )}
          <Button
            data-sfx="none"
            variant="outline"
            className="w-full"
            onClick={() => choose(type === "truth" ? "dare" : "truth")}
            disabled={busy || (type === "dare" && truthLocked)}
          >
            Ganti ke {TYPE_LABEL[type === "truth" ? "dare" : "truth"]}
          </Button>
        </div>
      )}

      {phase === "active_challenge" && type && snapshot && (
        <div className="my-auto space-y-4">
          <ChallengeCard type={type} snapshot={snapshot} />
          <div className="grid grid-cols-2 gap-3">
            <Button data-sfx="none" variant="success" size="lg" onClick={complete} disabled={busy}>
              <Check /> Selesai
            </Button>
            <Button data-sfx="none" variant="secondary" size="lg" onClick={skip} disabled={busy}>
              <SkipForward /> Skip
            </Button>
          </div>
          <Button data-sfx="none" variant="ghost" className="w-full" onClick={change} disabled={busy}>
            <RefreshCw /> Ganti kartu
          </Button>
        </div>
      )}

      {phase === "recording_result" && (
        <div className="my-auto flex flex-col items-center gap-5 text-center">
          <motion.p
            role="status"
            initial={{ scale: 0.5, rotate: -6 }}
            animate={{ scale: 1, rotate: 0 }}
            transition={{ type: "spring", bounce: 0.6 }}
            className="font-display text-4xl font-semibold"
          >
            {session.last_result === "completed" ? "Mantap! 🎉" : "Dilewati. Santai saja!"}
          </motion.p>
          <Button size="lg" className="w-full" onClick={nextTurn} disabled={busy || activeNames.length === 0}>
            Giliran Berikutnya <ArrowRight />
          </Button>
        </div>
      )}
    </div>
  );
}
