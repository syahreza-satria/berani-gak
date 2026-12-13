"use client";

import { ChevronRight, History } from "lucide-react";
import Link from "next/link";
import { PageShell } from "@/components/layout/page-shell";
import { EmptyState } from "@/components/shared/empty-state";
import { Loading } from "@/components/shared/loading";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useSessionList } from "@/hooks/use-data";
import { formatDateTime } from "@/lib/labels";

export default function HistoryPage() {
  const sessions = useSessionList();

  return (
    <PageShell title="Riwayat Permainan" back="/truth-or-dare/">
      {!sessions ? (
        <Loading />
      ) : sessions.length === 0 ? (
        <EmptyState icon={History} title="Belum ada permainan" description="Permainan yang selesai muncul di sini.">
          <Button asChild>
            <Link href="/setup/">Mulai Permainan Baru</Link>
          </Button>
        </EmptyState>
      ) : (
        <ul className="space-y-3">
          {sessions.map(({ session, playerCount, totals }) => (
            <li key={session.id}>
              <Link
                href={`/summary/?id=${session.id}`}
                className="flex items-center gap-3 rounded-3xl border-2 bg-card p-4 outline-none hover:bg-accent focus-visible:ring-4 focus-visible:ring-ring/50"
              >
                <span className="min-w-0 flex-1 space-y-1">
                  <span className="flex flex-wrap items-center gap-2">
                    <span className="font-display text-xl font-semibold break-words">{session.name}</span>
                    {session.status === "playing" && <Badge variant="success">Berlangsung</Badge>}
                  </span>
                  <span className="block text-sm text-muted-foreground">{formatDateTime(session.started_at)}</span>
                  <span className="block text-sm">
                    {playerCount} pemain · {session.turn_number} giliran · {totals.completed} selesai ·{" "}
                    {totals.skipped} dilewati
                  </span>
                </span>
                <ChevronRight aria-hidden className="size-5 shrink-0" />
              </Link>
            </li>
          ))}
        </ul>
      )}
    </PageShell>
  );
}
