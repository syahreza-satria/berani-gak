import { describe, expect, it } from "vitest";
import { LOOP_STEPS, musicStep, SFX } from "@/infrastructure/audio/sounds";
import { DEFAULT_AUDIO_PREFS, parseAudioPrefs } from "@/modules/settings/audio";

describe("audio", () => {
  it("has a loop of whole bars with playable notes on every bar", () => {
    expect(LOOP_STEPS % 8).toBe(0);
    const all = Array.from({ length: LOOP_STEPS }, (_, step) => musicStep(step)).flat();
    for (const note of [...all, ...Object.values(SFX).flat()]) {
      // Exponential ramps reject zero, so every gain and duration must be positive.
      expect(note.gain).toBeGreaterThan(0);
      expect(note.duration).toBeGreaterThan(0.012);
      expect(Number.isFinite(note.midi)).toBe(true);
    }
  });

  it("falls back to the defaults for unknown stored values", () => {
    expect(parseAudioPrefs(undefined)).toEqual(DEFAULT_AUDIO_PREFS);
    expect(parseAudioPrefs({ music: "yes" })).toEqual(DEFAULT_AUDIO_PREFS);
    expect(parseAudioPrefs({ music: false, sfx: true, musicVolume: 10 }).music).toBe(false);
  });
});
