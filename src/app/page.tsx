"use client";

import { History, Layers, Play, Settings, Sparkles, Tags, VenetianMask } from "lucide-react";
import { motion } from "motion/react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { OfflineBadge } from "@/components/shared/offline-badge";
import { SoundToggle } from "@/components/shared/sound-toggle";
import { Button } from "@/components/ui/button";
import { useAction } from "@/hooks/use-action";
import { useOpenSession } from "@/hooks/use-data";
import { services } from "@/modules/services";

const MENU = [
  { href: "/history/", label: "Riwayat", icon: History },
  { href: "/content/", label: "Kartu", icon: Layers },
  { href: "/categories/", label: "Kategori", icon: Tags },
  { href: "/settings/", label: "Pengaturan", icon: Settings },
];

function Logo() {
  return (
    <div className="flex flex-col items-center gap-3 text-center">
      <motion.h1
        initial={{ scale: 0.85, rotate: -3 }}
        animate={{ scale: 1, rotate: 0 }}
        transition={{ type: "spring", bounce: 0.5 }}
        className="w-full max-w-72"
      >
        {/* Intrinsic size reserves the space, so the menu does not jump as it loads. */}
        <Image src="/logo.webp" alt="Berani Gak? Truth or Dare" width={800} height={613} loading="eager" fetchPriority="high" className="h-auto w-full" />
      </motion.h1>
      <p className="max-w-xs text-muted-foreground">Satu perangkat, satu lingkaran teman, tanpa internet.</p>
    </div>
  );
}

export default function HomePage() {
  const router = useRouter();
  const session = useOpenSession();
  const { run, busy } = useAction();
  const playing = session?.status === "playing";

  const replaceGame = async () => {
    if (await run(() => services.game.endGame())) router.push("/setup/");
  };

  return (
    <main className="page-enter mx-auto flex w-full max-w-md flex-1 flex-col justify-center gap-6 px-4 py-8">
      <SoundToggle className="fixed top-[max(0.75rem,env(safe-area-inset-top))] right-3" />
      <Logo />

      <nav aria-label="Menu utama" className="flex flex-col gap-3">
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

        <Button asChild size="lg" variant="secondary">
          <Link href="/penyusup/">
            <VenetianMask /> Main Penyusup
          </Link>
        </Button>

        <div className="grid grid-cols-2 gap-3">
          {MENU.map(({ href, label, icon: Icon }) => (
            <Button key={href} asChild variant="outline" className="h-20 flex-col gap-1">
              <Link href={href}>
                <Icon /> {label}
              </Link>
            </Button>
          ))}
        </div>
      </nav>

      <OfflineBadge />
    </main>
  );
}
