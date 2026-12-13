"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import { useAudioPrefs } from "@/hooks/use-audio-prefs";
import { applyAudioPrefs, playSfx, setAudioSuspended, unlockAudio } from "@/infrastructure/audio/engine";
import { clickSfx, inputSfx } from "@/infrastructure/audio/interaction";

const GESTURES = ["pointerup", "touchend", "keydown", "click"] as const;

/**
 * Connects the saved preferences and the browser's autoplay rules to the engine,
 * and gives every tap, keystroke and page change its sound.
 */
export function AudioBridge() {
  const prefs = useAudioPrefs();
  const pathname = usePathname();
  const previousPath = useRef(pathname);

  useEffect(() => {
    if (previousPath.current === pathname) return;
    previousPath.current = pathname;
    playSfx("page");
  }, [pathname]);

  useEffect(() => {
    const onClick = (event: MouseEvent) => {
      const name = event.target instanceof Element ? clickSfx(event.target) : null;
      if (name) playSfx(name);
    };
    const onInput = (event: Event) => {
      const name = event.target ? inputSfx(event.target, (event as InputEvent).inputType) : null;
      if (name) playSfx(name);
    };
    const onChange = (event: Event) => {
      if (event.target instanceof HTMLSelectElement) playSfx("select");
    };
    // Capture, so controls are read before they update or unmount.
    document.addEventListener("click", onClick, true);
    document.addEventListener("input", onInput, true);
    document.addEventListener("change", onChange, true);
    return () => {
      document.removeEventListener("click", onClick, true);
      document.removeEventListener("input", onInput, true);
      document.removeEventListener("change", onChange, true);
    };
  }, []);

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
