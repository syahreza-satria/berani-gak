"use client";

import { History, Layers, Play, Sparkles, Tags } from "lucide-react";
import { motion } from "motion/react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { PageShell } from "@/components/layout/page-shell";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { HowToPlay } from "@/components/shared/how-to-play";
import { SoundToggle } from "@/components/shared/sound-toggle";
import { Button } from "@/components/ui/button";
import { APP_CONFIG } from "@/config/app";
import { useAction } from "@/hooks/use-action";
import { useCategories, useContents, useOpenSession, useSessionList } from "@/hooks/use-data";
import { cn } from "@/lib/utils";
import { services } from "@/modules/services";

const HERO = [
  { label: "Truth", mark: "?", color: "bg-truth", tilt: -8 },
  { label: "Dare", mark: "!", color: "bg-dare", tilt: 8 },
];

const STEPS = [
  "Masukkan nama pemain, lalu pilih tingkat dan kategori kartu.",
  "Acak pemain. Yang terpilih menentukan Truth atau Dare.",
  "Buka kartunya, jawab atau lakukan. Boleh Skip atau ganti kartu.",
  `Paling banyak ${APP_CONFIG.maxTruthsInARow} kali Truth berturut-turut, setelah itu wajib Dare.`,
];

/** Two cards that stand in for the two choices. Decoration only. */
function Hero() {
  return (
    <div aria-hidden className="flex justify-center py-2">
      {HERO.map(({ label, mark, color, tilt }) => (
        <motion.div
          key={label}
          initial={{ y: 24, rotate: 0 }}
          animate={{ y: 0, rotate: tilt }}
          transition={{ type: "spring", bounce: 0.5 }}
          className={cn(
            "-mx-1 flex h-44 w-32 flex-col items-center justify-center rounded-3xl border-4 border-white text-white shadow-xl",
            color,
          )}
        >
          <span className="font-display text-7xl font-bold">{mark}</span>
          <span className="font-display text-xl font-semibold">{label}</span>
        </motion.div>
      ))}
    </div>
  );
}

/** Everything that belongs to Truth or Dare and not to the other games. */
export default function TruthOrDarePage() {
  const router = useRouter();
  const session = useOpenSession();
  const contents = useContents();
  const categories = useCategories();
  const games = useSessionList();
  const { run, busy } = useAction();
  const playing = session?.status === "playing";

  const replaceGame = async () => {
    if (await run(() => services.game.endGame())) router.push("/setup/");
  };

  const menu = [
    { href: "/history/", label: "Riwayat", icon: History, count: games?.length, unit: "permainan" },
    { href: "/content/", label: "Kartu", icon: Layers, count: contents?.filter((c) => c.is_active).length, unit: "aktif" },
    {
      href: "/categories/",
      label: "Kategori",
      icon: Tags,
      count: categories?.filter((c) => c.is_active).length,
      unit: "aktif",
    },
  ];

  return (
    <PageShell title="Truth or Dare" actions={<SoundToggle />}>
      <div className="mx-auto my-auto flex w-full max-w-md flex-col gap-5">
        <Hero />
        <p className="text-center font-display text-2xl font-semibold text-balance">
          Jujur atau berani? Pilih salah satu, gak boleh kabur.
        </p>

        <nav aria-label="Menu Truth or Dare" className="flex flex-col gap-3">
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
            {menu.map(({ href, label, icon: Icon, count, unit }) => (
              <Button key={href} asChild variant="outline" className="h-24 flex-col gap-0.5 px-2">
                <Link href={href}>
                  <Icon /> {label}
                  {/* Keeps its height while loading, so the buttons do not jump. */}
                  <span className="h-4 text-xs font-normal text-muted-foreground">
                    {count === undefined ? "" : `${count} ${unit}`}
                  </span>
                </Link>
              </Button>
            ))}
          </div>
        </nav>

        <HowToPlay steps={STEPS} />
      </div>
    </PageShell>
  );
}
