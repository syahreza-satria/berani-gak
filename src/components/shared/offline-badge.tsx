"use client";

import { CircleCheck, Loader2, TriangleAlert, WifiOff } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { useOnline } from "@/hooks/use-online";
import { usePwaStore } from "@/infrastructure/pwa/pwa-store";

export function OfflineBadge() {
  const online = useOnline();
  const status = usePwaStore((state) => state.offlineStatus);

  return (
    <span role="status" className="flex flex-wrap justify-center gap-2">
      {!online && (
        <Badge variant="warning">
          <WifiOff aria-hidden /> Sedang offline
        </Badge>
      )}
      {status === "ready" && (
        <Badge variant="success">
          <CircleCheck aria-hidden /> Siap Offline
        </Badge>
      )}
      {status === "preparing" && online && (
        <Badge variant="muted">
          <Loader2 aria-hidden className="animate-spin" /> Menyimpan untuk offline…
        </Badge>
      )}
      {status === "unavailable" && (
        <Badge variant="muted">
          <TriangleAlert aria-hidden /> Mode offline tidak tersedia di sini
        </Badge>
      )}
    </span>
  );
}
