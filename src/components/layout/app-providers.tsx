"use client";

import { MotionConfig } from "motion/react";
import { useEffect, useState, type ReactNode } from "react";
import { toast, Toaster } from "sonner";
import { db } from "@/infrastructure/database/database";
import { ensureSeeded } from "@/infrastructure/database/seed";
import { usePwaStore } from "@/infrastructure/pwa/pwa-store";
import { applyUpdate, registerServiceWorker } from "@/infrastructure/pwa/register";
import { requestPersistentStorage } from "@/infrastructure/storage/download";
import { errorMessage } from "@/lib/errors";
import { Button } from "@/components/ui/button";
import { AudioBridge } from "./audio-bridge";

type DatabaseState = { status: "loading" } | { status: "ready" } | { status: "error"; message: string };

/** Screens render only once the local database is open and seeded. */
function DatabaseGate({ children }: { children: ReactNode }) {
  const [state, setState] = useState<DatabaseState>({ status: "loading" });

  useEffect(() => {
    ensureSeeded(db).then(
      () => setState({ status: "ready" }),
      (error) => setState({ status: "error", message: errorMessage(error) }),
    );
  }, []);

  if (state.status === "ready") return children;

  return (
    <main className="grid flex-1 place-items-center p-6 text-center">
      {state.status === "loading" ? (
        <p role="status" className="animate-pulse font-display text-2xl">
          Mengocok kartu…
        </p>
      ) : (
        <div className="max-w-sm space-y-4">
          <h1 className="text-2xl font-semibold">Penyimpanan lokal tidak tersedia</h1>
          <p className="text-muted-foreground">
            Permainan ini menyimpan semuanya di perangkatmu. Mode penyamaran atau penyimpanan yang diblokir bisa menghalanginya.
          </p>
          <p className="text-sm text-muted-foreground">{state.message}</p>
          <Button onClick={() => window.location.reload()}>Coba lagi</Button>
        </div>
      )}
    </main>
  );
}

function ServiceWorkerBridge() {
  const updateWaiting = usePwaStore((state) => state.updateWaiting);

  useEffect(() => {
    void registerServiceWorker();
    void requestPersistentStorage();
  }, []);

  useEffect(() => {
    if (!updateWaiting) return;
    toast("Versi baru sudah siap", {
      id: "app-update",
      duration: Infinity,
      description: "Permainan dan kartumu tetap aman.",
      action: { label: "Perbarui", onClick: () => applyUpdate(updateWaiting) },
    });
  }, [updateWaiting]);

  return null;
}

export function AppProviders({ children }: { children: ReactNode }) {
  return (
    <MotionConfig reducedMotion="user">
      <DatabaseGate>
        <AudioBridge />
        {children}
      </DatabaseGate>
      <ServiceWorkerBridge />
      <Toaster
        position="top-center"
        richColors
        closeButton
        containerAriaLabel="Notifikasi"
        toastOptions={{ closeButtonAriaLabel: "Tutup notifikasi" }}
      />
    </MotionConfig>
  );
}
