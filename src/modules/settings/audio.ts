import { z } from "zod";

export const AUDIO_PREFS_KEY = "audio_prefs";

const audioPrefsSchema = z.object({
  music: z.boolean(),
  sfx: z.boolean(),
  musicVolume: z.number().int().min(0).max(100),
});

export type AudioPrefs = z.infer<typeof audioPrefsSchema>;

export const DEFAULT_AUDIO_PREFS: AudioPrefs = { music: true, sfx: true, musicVolume: 40 };

/** Stored or imported values are untrusted; anything odd falls back to the defaults. */
export function parseAudioPrefs(value: unknown): AudioPrefs {
  const parsed = audioPrefsSchema.safeParse(value);
  return parsed.success ? parsed.data : DEFAULT_AUDIO_PREFS;
}
