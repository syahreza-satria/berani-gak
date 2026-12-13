"use client";

import { SpeedInsights } from "@vercel/speed-insights/next";
import { useOnline } from "@/hooks/use-online";

/**
 * Page speed measurements, only on a Vercel deployment: its script is served by
 * Vercel itself, so elsewhere (and offline) loading it would just fail.
 */
export function VercelSpeedInsights() {
  const online = useOnline();
  if (process.env.NEXT_PUBLIC_ON_VERCEL !== "1" || !online) return null;

  // Query strings carry game IDs, which the measurements do not need.
  return <SpeedInsights beforeSend={(event) => ({ ...event, url: event.url.split("?")[0] })} />;
}
