"use client";

import { History, Home, Play, Sparkles } from "lucide-react";
import Link from "next/link";
import { EmptyState } from "@/components/shared/empty-state";
import { Loading } from "@/components/shared/loading";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardTitle } from "@/components/ui/card";
import { useSessionDetail } from "@/hooks/use-data";
import { DIFFICULTY_LABEL, formatDateTime, RESULT_LABEL, TYPE_LABEL } from "@/lib/labels";
import type { ChallengeResult } from "@/modules/game/types";

const RESULT_VARIANT = { completed: "success", skipped: "warning", abandoned: "muted" } as const satisfies Record<
  ChallengeResult,
  string
>;

function Stat({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-2xl bg-muted p-3 text-center">
      <dd className="font-display text-3xl font-bold">{value}</dd>
      <dt className="text-xs font-bold text-muted-foreground">{label}</dt>
    </div>
  );
}

export function SessionReport({ sessionId }: { sessionId: string | null }) {
  const detail = useSessionDetail(sessionId);

  if (detail === undefined) return <Loading />;
  if (detail === null || detail.session.status === "setup") {
    return (
      <EmptyState icon={History} title="Permainan tidak ditemukan" description="Mungkin sudah dihapus dari perangkat ini.">
        <Button asChild>
          <Link href="/history/">Buka riwayat</Link>
        </Button>
      </EmptyState>
    );
  }

  const { session, entries, totals, playerStats } = detail;
  const names = new Map(detail.players.map((p) => [p.id, p.name]));

  return (
    <>
      <Card className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <CardTitle className="text-2xl break-words">{session.name}</CardTitle>
          <Badge variant={session.status === "playing" ? "success" : "muted"}>
            {session.status === "playing" ? "Berlangsung" : "Selesai"}
          </Badge>
        </div>
        <p className="text-sm text-muted-foreground">
          Mulai {formatDateTime(session.started_at)}
          {session.ended_at && <> · Berakhir {formatDateTime(session.ended_at)}</>}
        </p>
        <dl className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          <Stat label="Total giliran" value={session.turn_number} />
          <Stat label="Selesai" value={totals.completed} />
          <Stat label="Dilewati" value={totals.skipped} />
          <Stat label="Diganti" value={totals.abandoned} />
        </dl>
      </Card>

      <Card className="space-y-3">
        <CardTitle>Statistik pemain</CardTitle>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="text-muted-foreground">
                <th scope="col" className="py-2 pr-2">Pemain</th>
                <th scope="col" className="px-2 text-right">Selesai</th>
                <th scope="col" className="px-2 text-right">Lewat</th>
                <th scope="col" className="px-2 text-right">Truth</th>
                <th scope="col" className="pl-2 text-right">Dare</th>
              </tr>
            </thead>
            <tbody>
              {playerStats.map((stats) => (
                <tr key={stats.player.id} className="border-t">
                  <th scope="row" className="max-w-32 py-2 pr-2 font-bold break-words">
                    {stats.player.name}
                    {!stats.player.is_active && <span className="font-normal text-muted-foreground"> (keluar)</span>}
                  </th>
                  <td className="px-2 text-right">{stats.completed}</td>
                  <td className="px-2 text-right">{stats.skipped}</td>
                  <td className="px-2 text-right">{stats.truth}</td>
                  <td className="pl-2 text-right">{stats.dare}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      <Card className="space-y-3">
        <CardTitle>Riwayat kartu</CardTitle>
        {entries.length === 0 ? (
          <p className="text-muted-foreground">Belum ada kartu yang dimainkan.</p>
        ) : (
          <ol aria-label="Riwayat kartu" className="space-y-2">
            {entries.map((entry) => (
              <li key={entry.id} className="space-y-1 rounded-2xl bg-muted p-3">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs font-bold text-muted-foreground">Giliran {entry.turn_number}</span>
                  <span className="font-bold">{names.get(entry.player_id)}</span>
                  <Badge variant={entry.game_type}>{TYPE_LABEL[entry.game_type]}</Badge>
                  <Badge variant={RESULT_VARIANT[entry.result]}>{RESULT_LABEL[entry.result]}</Badge>
                </div>
                <p className="break-words">{entry.content_text}</p>
                <p className="text-xs text-muted-foreground">
                  {entry.category_name} · {DIFFICULTY_LABEL[entry.difficulty]}
                </p>
              </li>
            ))}
          </ol>
        )}
      </Card>

      <div className="grid grid-cols-2 gap-3">
        <Button asChild variant="outline">
          <Link href="/">
            <Home /> Beranda
          </Link>
        </Button>
        {session.status === "playing" ? (
          <Button asChild variant="success">
            <Link href="/game/">
              <Play /> Lanjutkan
            </Link>
          </Button>
        ) : (
          <Button asChild>
            <Link href="/setup/">
              <Sparkles /> Main Lagi
            </Link>
          </Button>
        )}
      </div>
    </>
  );
}
