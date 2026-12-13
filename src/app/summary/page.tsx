"use client";

import { useSearchParams } from "next/navigation";
import { Suspense } from "react";
import { PageShell } from "@/components/layout/page-shell";
import { Loading } from "@/components/shared/loading";
import { SessionReport } from "@/components/game/session-report";

function Summary() {
  return <SessionReport sessionId={useSearchParams().get("id")} />;
}

export default function SummaryPage() {
  return (
    <PageShell title="Ringkasan" back="/history/">
      <Suspense fallback={<Loading />}>
        <Summary />
      </Suspense>
    </PageShell>
  );
}
