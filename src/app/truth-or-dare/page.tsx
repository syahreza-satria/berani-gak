"use client";

import { History, Layers, Play, Sparkles, Tags } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { PageShell } from "@/components/layout/page-shell";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { SoundToggle } from "@/components/shared/sound-toggle";
import { Button } from "@/components/ui/button";
import { useAction } from "@/hooks/use-action";
import { useOpenSession } from "@/hooks/use-data";
import { services } from "@/modules/services";

const MENU = [
  { href: "/history/", label: "Riwayat", icon: History },
  { href: "/content/", label: "Kartu", icon: Layers },
  { href: "/categories/", label: "Kategori", icon: Tags },
];

/** Everything that belongs to Truth or Dare and not to the other games. */
export default function TruthOrDarePage() {
  const router = useRouter();
  const session = useOpenSession();
  const { run, busy } = useAction();
  const playing = session?.status === "playing";

  const replaceGame = async () => {
    if (await run(() => services.game.endGame())) router.push("/setup/");
  };

  return (
    <PageShell title="Truth or Dare" actions={<SoundToggle />}>
      <nav aria-label="Menu Truth or Dare" className="mx-auto my-auto flex w-full max-w-md flex-col gap-3">
        {playing && (
          <Button asChild size="lg" variant="success">
            <Link href="/game/">
              <Play /> Lanjutkan Permainan
            </Link>
          </Button>
        )}

        {playing ? (
          <ConfirmDialog
            trigger={
              <Button size="lg" disabled={busy}>
                <Sparkles /> Mulai Permainan Baru
              </Button>
            }
            title="Akhiri permainan sekarang?"
            description={`“${session.name}” akan disimpan ke riwayat, lalu kamu bisa menyiapkan yang baru.`}
            confirmLabel="Akhiri dan mulai baru"
            onConfirm={replaceGame}
          />
        ) : (
          <Button asChild size="lg">
            <Link href="/setup/">
              <Sparkles /> Mulai Permainan Baru
            </Link>
          </Button>
        )}

        <div className="grid grid-cols-3 gap-3">
          {MENU.map(({ href, label, icon: Icon }) => (
            <Button key={href} asChild variant="outline" className="h-20 flex-col gap-1 px-2">
              <Link href={href}>
                <Icon /> {label}
              </Link>
            </Button>
          ))}
        </div>
      </nav>
    </PageShell>
  );
}
