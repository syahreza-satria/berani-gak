"use client";

import { useLiveQuery } from "dexie-react-hooks";
import { useEffect } from "react";
import { closeAlerts } from "@/components/penyusup/alerts";
import { PageShell } from "@/components/layout/page-shell";
import { PenyusupPlay } from "@/components/penyusup/play";
import { PenyusupSetup } from "@/components/penyusup/setup";
import { Loading } from "@/components/shared/loading";
import { SoundToggle } from "@/components/shared/sound-toggle";
import { services } from "@/modules/services";

export default function PenyusupPage() {
  const data = useLiveQuery(async () => ({
    game: await services.penyusup.getGame(),
    names: await services.penyusup.getNames(),
  }));
  useEffect(() => () => closeAlerts(), []);

  return (
    <PageShell title="Undercover" actions={<SoundToggle />}>
      {data === undefined ? (
        <Loading />
      ) : data.game ? (
        <PenyusupPlay game={data.game} />
      ) : (
        <PenyusupSetup initialNames={data.names} />
      )}
    </PageShell>
  );
}
