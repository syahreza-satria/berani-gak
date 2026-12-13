"use client";

import { Volume2, VolumeX } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useAction } from "@/hooks/use-action";
import { useAudioPrefs } from "@/hooks/use-audio-prefs";
import { AUDIO_PREFS_KEY } from "@/modules/settings/audio";
import { services } from "@/modules/services";

/** One tap to silence music and effects together, or bring both back. */
export function SoundToggle({ className }: { className?: string }) {
  const prefs = useAudioPrefs();
  const { run } = useAction();
  if (!prefs) return null;

  const on = prefs.music || prefs.sfx;
  return (
    <Button
      variant="outline"
      size="icon"
      className={className}
      aria-label={on ? "Matikan suara" : "Nyalakan suara"}
      onClick={() => run(() => services.settings.set(AUDIO_PREFS_KEY, { ...prefs, music: !on, sfx: !on }))}
    >
      {on ? <Volume2 /> : <VolumeX />}
    </Button>
  );
}
