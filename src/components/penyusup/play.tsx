"use client";

import { Eye, EyeOff, RotateCcw, Vote } from "lucide-react";
import { useState } from "react";
import { celebrate } from "@/components/game/celebrate";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { Button } from "@/components/ui/button";
import { Card, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { useAction } from "@/hooks/use-action";
import { playSfx } from "@/infrastructure/audio/engine";
import { speakingOrder, wordFor, type Role, type Round } from "@/modules/penyusup/engine";
import { services } from "@/modules/services";
import { ROLE_LABEL, RoleCard } from "./role-card";

const WINNER_TEXT: Record<Role, string> = {
  warga: "Civilian menang! 🎉",
  penyusup: "Undercover menang! 🕵️",
  buta: "Mr. White menang! 🙈",
};

/** Keeps a word off the screen until its owner asks for it. */
function SecretWord({ name, word, onHide }: { name: string; word: string | null; onHide: () => void }) {
  const [shown, setShown] = useState(false);

  if (!shown) {
    return (
      <div className="space-y-4 text-center">
        <p className="text-sm font-bold text-muted-foreground uppercase">Berikan HP ke</p>
        <p className="font-display text-5xl font-bold break-words text-primary">{name}</p>
        <p>Pastikan cuma kamu yang lihat layar.</p>
        <Button
          data-sfx="none"
          size="lg"
          className="w-full"
          onClick={() => {
            setShown(true);
            playSfx("reveal");
          }}
        >
          <Eye /> Lihat kata
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-4 text-center">
      <p className="text-sm font-bold text-muted-foreground uppercase">{word ? "Kata rahasiamu" : "Kamu Mr. White"}</p>
      {word ? (
        <p data-testid="secret-word" className="font-display text-5xl font-bold break-words">
          {word}
        </p>
      ) : (
        <RoleCard role="buta" className="mx-auto w-60" />
      )}
      <p>
        {word
          ? "Ingat baik-baik. Jangan sebut kata ini."
          : "Kamu tidak dapat kata. Dengarkan petunjuk dan berpura-puralah tahu."}
      </p>
      <Button size="lg" className="w-full" onClick={onHide}>
        <EyeOff /> Sembunyikan
      </Button>
    </div>
  );
}

function Deal({ game }: { game: Round }) {
  const { run } = useAction();
  const { dealIndex, seats } = game;
  return (
    <Card className="my-auto space-y-3 py-8">
      <p className="text-center text-sm font-bold text-muted-foreground">
        Pemain {dealIndex + 1} dari {seats.length}
      </p>
      <SecretWord
        key={dealIndex}
        name={seats[dealIndex].name}
        word={wordFor(game, dealIndex)}
        onHide={() => run(() => services.penyusup.nextDeal(dealIndex))}
      />
    </Card>
  );
}

function PeekDialog({ game }: { game: Round }) {
  const [seat, setSeat] = useState<number | null>(null);
  return (
    <Dialog onOpenChange={() => setSeat(null)}>
      <DialogTrigger asChild>
        <Button variant="ghost" className="w-full">
          <Eye /> Lupa kata? Lihat lagi
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogTitle>Lihat kata lagi</DialogTitle>
        <DialogDescription>Pilih namamu sendiri.</DialogDescription>
        {seat === null ? (
          <div className="grid gap-2">
            {speakingOrder(game).map((i) => (
              <Button key={i} variant="outline" onClick={() => setSeat(i)}>
                {game.seats[i].name}
              </Button>
            ))}
          </div>
        ) : (
          <SecretWord key={seat} name={game.seats[seat].name} word={wordFor(game, seat)} onHide={() => setSeat(null)} />
        )}
      </DialogContent>
    </Dialog>
  );
}

/** Says who just left and what they were, so the table knows where it stands. */
function LastOut({ game }: { game: Round }) {
  if (game.lastOut === null) return null;
  const seat = game.seats[game.lastOut];
  return (
    <div className="flex flex-col items-center gap-3">
      <p role="status" className="w-full rounded-2xl bg-muted p-3 text-center font-bold">
        {seat.name} dikeluarkan. Ternyata dia <span className="text-primary">{ROLE_LABEL[seat.role]}</span>!
      </p>
      <RoleCard key={game.lastOut} role={seat.role} className="w-52" />
    </div>
  );
}

function announce(game: Round) {
  if (game.phase !== "finished") return;
  celebrate();
  playSfx("complete");
}

function Discussion({ game }: { game: Round }) {
  const { run, busy } = useAction();
  const vote = (index: number) =>
    run(async () => {
      const next = await services.penyusup.eliminate(index);
      playSfx("leave");
      announce(next);
    });

  return (
    <>
      <LastOut game={game} />
      <Card className="space-y-3">
        <CardTitle>Ronde {game.round}</CardTitle>
        <p className="text-sm">
          Beri satu petunjuk bergiliran sesuai urutan. Setelah itu diskusi, tunjuk bersamaan, lalu tekan <b>Pilih</b>{" "}
          pada nama dengan suara terbanyak.
        </p>
        <ol aria-label="Urutan bicara" className="space-y-2">
          {speakingOrder(game).map((i, position) => (
            <li key={i} className="flex items-center gap-2 rounded-2xl bg-muted py-1.5 pr-1.5 pl-4">
              <span className="min-w-0 flex-1 truncate font-bold">
                {position + 1}. {game.seats[i].name}
              </span>
              <ConfirmDialog
                trigger={
                  <Button variant="outline" size="sm" disabled={busy} aria-label={`Pilih ${game.seats[i].name}`}>
                    <Vote /> Pilih
                  </Button>
                }
                title={`Keluarkan ${game.seats[i].name}?`}
                description="Perannya akan diumumkan ke semua."
                confirmLabel="Keluarkan"
                destructive
                onConfirm={() => vote(i)}
              />
            </li>
          ))}
        </ol>
      </Card>
      <PeekDialog game={game} />
    </>
  );
}

function Guess({ game }: { game: Round }) {
  const { run, busy } = useAction();
  const [word, setWord] = useState("");
  return (
    <>
      <LastOut game={game} />
      <Card className="space-y-3">
        <CardTitle>Kesempatan terakhir</CardTitle>
        <p>Mr. White boleh menebak kata Civilian satu kali. Kalau benar, dia menang sendirian.</p>
        <form
          className="space-y-2"
          onSubmit={(event) => {
            event.preventDefault();
            void run(async () => announce(await services.penyusup.guess(word)));
          }}
        >
          <Input
            aria-label="Tebakan kata"
            placeholder="Tulis tebakanmu"
            autoComplete="off"
            maxLength={40}
            value={word}
            onChange={(event) => setWord(event.target.value)}
          />
          <Button type="submit" size="lg" className="w-full" disabled={busy || word.trim() === ""}>
            Tebak
          </Button>
        </form>
      </Card>
    </>
  );
}

function Result({ game }: { game: Round }) {
  const { run, busy } = useAction();
  return (
    <>
      <LastOut game={game} />
      <Card className="space-y-4 text-center">
        <p role="status" className="font-display text-4xl font-semibold">
          {WINNER_TEXT[game.winner!]}
        </p>
        <p>
          Kata Civilian: <b>{game.words.warga}</b>
          <br />
          Kata Undercover: <b>{game.words.penyusup}</b>
        </p>
        <ul className="space-y-1 text-left">
          {game.seats.map((seat) => (
            <li key={seat.name} className="flex items-center gap-3 rounded-xl bg-muted px-3 py-2">
              <RoleCard role={seat.role} decorative className="w-12" />
              <span className="min-w-0 flex-1 truncate font-bold">{seat.name}</span>
              <span>{ROLE_LABEL[seat.role]}</span>
            </li>
          ))}
        </ul>
      </Card>
      <Button size="lg" className="w-full" disabled={busy} onClick={() => run(() => services.penyusup.quit())}>
        <RotateCcw /> Main Lagi
      </Button>
    </>
  );
}

export function PenyusupPlay({ game }: { game: Round }) {
  const { run } = useAction();
  if (game.phase === "finished") return <Result game={game} />;

  return (
    <>
      {game.phase === "dealing" && <Deal game={game} />}
      {game.phase === "discussing" && <Discussion game={game} />}
      {game.phase === "guessing" && <Guess game={game} />}
      <ConfirmDialog
        trigger={
          <Button variant="ghost" className="w-full">
            Batalkan permainan
          </Button>
        }
        title="Batalkan permainan ini?"
        description="Kata dan peran dibuang. Daftar pemain tetap tersimpan."
        confirmLabel="Batalkan"
        destructive
        onConfirm={() => run(() => services.penyusup.quit())}
      />
    </>
  );
}
