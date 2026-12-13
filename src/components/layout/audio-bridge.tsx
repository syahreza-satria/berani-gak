"use client";

import { useEffect } from "react";
import { useAudioPrefs } from "@/hooks/use-audio-prefs";
import { applyAudioPrefs, setAudioSuspended, unlockAudio } from "@/infrastructure/audio/engine";

const GESTURES = ["pointerup", "touchend", "keydown", "click"] as const;

/** Connects the saved preferences and the browser's autoplay rules to the engine. */
export function AudioBridge() {
  const prefs = useAudioPrefs();

  useEffect(() => {
    if (prefs) applyAudioPrefs(prefs);
  }, [prefs]);

  useEffect(() => {
    const onVisibility = () => setAudioSuspended(document.hidden);
    for (const event of GESTURES) window.addEventListener(event, unlockAudio, true);
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      for (const event of GESTURES) window.removeEventListener(event, unlockAudio, true);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, []);

  return null;
}
