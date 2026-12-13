"use client";

import { Card, CardTitle } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { useAction } from "@/hooks/use-action";
import { useAudioPrefs } from "@/hooks/use-audio-prefs";
import { playSfx } from "@/infrastructure/audio/engine";
import { AUDIO_PREFS_KEY, type AudioPrefs } from "@/modules/settings/audio";
import { services } from "@/modules/services";

export function AudioSettings() {
  const prefs = useAudioPrefs();
  const { run } = useAction();
  if (!prefs) return null;

  const save = (changes: Partial<AudioPrefs>) =>
    run(() => services.settings.set(AUDIO_PREFS_KEY, { ...prefs, ...changes }));

  return (
    <Card className="space-y-3">
      <CardTitle>Suara</CardTitle>
      <label className="flex items-center justify-between gap-3 font-bold">
        Musik latar
        <Switch checked={prefs.music} onCheckedChange={(music) => save({ music })} />
      </label>
      <label className="flex items-center justify-between gap-3 font-bold">
        Volume musik
        <input
          type="range"
          min={0}
          max={100}
          step={5}
          value={prefs.musicVolume}
          disabled={!prefs.music}
          onChange={(event) => save({ musicVolume: Number(event.target.value) })}
          className="h-11 w-44 accent-primary disabled:opacity-50"
        />
      </label>
      <label className="flex items-center justify-between gap-3 font-bold">
        Efek suara
        <Switch
          checked={prefs.sfx}
          onCheckedChange={async (sfx) => {
            await save({ sfx });
            if (sfx) setTimeout(() => playSfx("choose"), 100);
          }}
        />
      </label>
    </Card>
  );
}
