"use client";

import { Settings, Smartphone, Sparkles, VenetianMask } from "lucide-react";
import { motion } from "motion/react";
import Image from "next/image";
import Link from "next/link";
import { OfflineBadge } from "@/components/shared/offline-badge";
import { SoundToggle } from "@/components/shared/sound-toggle";
import { Button } from "@/components/ui/button";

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
  return (
    <main className="page-enter mx-auto flex w-full max-w-md flex-1 flex-col justify-center gap-6 px-4 py-8">
      <SoundToggle className="fixed top-[max(0.75rem,env(safe-area-inset-top))] right-3" />
      <Logo />

      <nav aria-label="Menu utama" className="flex flex-col gap-3">
        <Button asChild size="lg">
          <Link href="/truth-or-dare/">
            <Sparkles /> Truth or Dare
          </Link>
        </Button>
        <Button asChild size="lg" variant="secondary">
          <Link href="/penyusup/">
            <VenetianMask /> Undercover
          </Link>
        </Button>
        <Button asChild size="lg" variant="truth">
          <Link href="/tebak-jidat/">
            <Smartphone /> Tebak Jidat
          </Link>
        </Button>
        <Button asChild variant="outline">
          <Link href="/settings/">
            <Settings /> Pengaturan
          </Link>
        </Button>
      </nav>

      <OfflineBadge />
    </main>
  );
}
