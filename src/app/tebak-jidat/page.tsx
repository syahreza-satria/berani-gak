"use client";

import { useLiveQuery } from "dexie-react-hooks";
import { useEffect } from "react";
import { closeAlerts } from "@/components/penyusup/alerts";
import { PageShell } from "@/components/layout/page-shell";
import { Loading } from "@/components/shared/loading";
import { SoundToggle } from "@/components/shared/sound-toggle";
import { TebakJidatPlay } from "@/components/tebak-jidat/play";
import { TebakJidatSetup } from "@/components/tebak-jidat/setup";
import { services } from "@/modules/services";

export default function TebakJidatPage() {
  const data = useLiveQuery(async () => ({ match: await services.tebakJidat.getMatch() }));
  useEffect(() => () => closeAlerts(), []);

  // The match view brings its own shell, so a running turn can fill the screen.
  if (data?.match) return <TebakJidatPlay match={data.match} />;

  return (
    <PageShell title="Tebak Jidat" actions={<SoundToggle />}>
      {data === undefined ? <Loading /> : <TebakJidatSetup />}
    </PageShell>
  );
}
