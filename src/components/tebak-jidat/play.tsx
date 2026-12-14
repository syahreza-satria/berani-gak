"use client";

import { ArrowDown, ArrowUp, Check, Flag, Play, SkipForward } from "lucide-react";
import { useCallback, useState } from "react";
import { confirmAction } from "@/components/penyusup/alerts";
import { PageShell } from "@/components/layout/page-shell";
import { SoundToggle } from "@/components/shared/sound-toggle";
import { Button } from "@/components/ui/button";
import { Card, CardTitle } from "@/components/ui/card";
import { DECKS } from "@/data/tebak-jidat/words";
import { useAction } from "@/hooks/use-action";
import { cn } from "@/lib/utils";
import { roundOf, teamOf, type Match } from "@/modules/tebak-jidat/engine";
import { services } from "@/modules/services";
import { TebakJidatTurn, type Played } from "./turn";

/** iOS only sends tilt readings after asking, and only straight from a tap. */
async function allowTilt() {
  const orientation = globalThis.DeviceOrientationEvent as
    | { requestPermission?: () => Promise<string> }
    | undefined;
  // Refusing only loses the gesture: the buttons still work.
  await orientation?.requestPermission?.().catch(() => {});
}

function Scoreboard({ match, next }: { match: Match; next: number }) {
  const best = Math.max(...match.scores);
  return (
    <Card className="space-y-3">
      <CardTitle>Skor</CardTitle>
      <ol aria-label="Skor" className="space-y-2">
        {match.scores.map((score, team) => (
          <li
            key={team}
            className={cn("flex items-center gap-3 rounded-2xl bg-muted px-4 py-2 font-bold", team === next && "ring-4 ring-primary/40")}
          >
            <span className="flex-1">Tim {team + 1}</span>
            {best > 0 && score === best && <span className="text-sm text-muted-foreground">Memimpin</span>}
            <span className="text-2xl tabular-nums">{score}</span>
          </li>
        ))}
      </ol>
    </Card>
  );
}

export function TebakJidatPlay({ match }: { match: Match }) {
  const { run, busy } = useAction();
  const [queue, setQueue] = useState<string[] | null>(null);
  const [result, setResult] = useState<Played[] | null>(null);
  const team = teamOf(match);
  const deck = DECKS.find((d) => d.id === match.deck)!;

  const begin = async () => {
    await allowTilt();
    await run(async () => setQueue(await services.tebakJidat.draw()));
  };

  const done = useCallback((played: Played[]) => {
    setQueue(null);
    setResult(played);
  }, []);

  if (queue) {
    return <TebakJidatTurn queue={queue} seconds={match.seconds} onDone={done} onCancel={() => setQueue(null)} />;
  }

  const correct = result?.filter((p) => p.answer === "correct").length ?? 0;

  const save = async () => {
    const seen = result!.map((p) => p.word);
    if (await run(() => services.tebakJidat.finish(match.turn, correct, seen))) {
      setResult(null);
      window.scrollTo(0, 0);
    }
  };

  /** A misread tilt can be fixed before the score is saved. */
  const flip = (index: number) =>
    setResult(
      result!.map((p, i) => (i === index ? { ...p, answer: p.answer === "correct" ? "skip" : "correct" } : p)),
    );

  const quit = async () => {
    const sure = await confirmAction({
      title: "Akhiri permainan?",
      text: "Skor semua tim akan dihapus.",
      confirm: "Akhiri",
    });
    if (sure) await run(() => services.tebakJidat.quit());
  };

  return (
    <PageShell title="Guess It" actions={<SoundToggle />}>
      {result ? (
        <>
          <div className="text-center">
            <p className="text-sm font-bold text-muted-foreground">Waktu habis! Tim {team + 1}</p>
            <p className="font-display text-4xl font-bold">{correct} poin</p>
          </div>
          <Card className="space-y-3">
            <CardTitle>Kata tadi</CardTitle>
            {result.length === 0 ? (
              <p className="text-sm text-muted-foreground">Belum ada kata yang dijawab.</p>
            ) : (
              <>
                <p className="text-sm text-muted-foreground">Ketuk kata kalau penilaiannya salah.</p>
                <ul className="space-y-2">
                  {result.map(({ word, answer }, index) => (
                    <li key={word}>
                      <Button
                        data-sfx="select"
                        variant="outline"
                        className="w-full justify-between"
                        aria-label={`${word}: ${answer === "correct" ? "benar" : "dilewati"}`}
                        onClick={() => flip(index)}
                      >
                        <span className="truncate">{word}</span>
                        {answer === "correct" ? <Check className="text-success" /> : <SkipForward className="text-muted-foreground" />}
                      </Button>
                    </li>
                  ))}
                </ul>
              </>
            )}
          </Card>
          <Button size="lg" className="sticky bottom-3 w-full" onClick={save} disabled={busy}>
            <Check /> Simpan Skor
          </Button>
        </>
      ) : (
        <>
          <div className="text-center">
            <p className="text-sm font-bold text-muted-foreground">
              Ronde {roundOf(match)} · {deck.name} · {match.seconds} detik
            </p>
            <p className="font-display text-4xl font-bold">Giliran Tim {team + 1}</p>
            <p className="text-muted-foreground">Penebak yang bertanya. Tim cuma jawab Iya, Tidak, atau Hampir.</p>
          </div>
          <Button data-sfx="start" size="lg" className="w-full" onClick={begin} disabled={busy}>
            <Play /> Siap, Mulai!
          </Button>
          {/* The gestures, where the guesser sees them just before starting. */}
          <dl className="grid grid-cols-2 gap-3 text-center">
            <div className="rounded-3xl bg-success p-3 text-success-foreground">
              <dt className="flex items-center justify-center gap-2 font-bold">
                <ArrowDown aria-hidden className="size-5" /> Tunduk
              </dt>
              <dd className="text-sm">Tebakan benar</dd>
            </div>
            <div className="rounded-3xl bg-secondary p-3 text-secondary-foreground">
              <dt className="flex items-center justify-center gap-2 font-bold">
                <ArrowUp aria-hidden className="size-5" /> Dongak
              </dt>
              <dd className="text-sm">Lewati kata</dd>
            </div>
          </dl>
          <Scoreboard match={match} next={team} />
          <Button data-sfx="none" variant="outline" onClick={quit}>
            <Flag /> Akhiri Permainan
          </Button>
        </>
      )}
    </PageShell>
  );
}
