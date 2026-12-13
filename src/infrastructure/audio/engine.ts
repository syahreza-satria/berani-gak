import type { AudioPrefs } from "@/modules/settings/audio";
import { LOOP_STEPS, musicStep, SFX, STEP_SECONDS, type Note, type SfxName } from "./sounds";

const SCHEDULE_EVERY_MS = 100;
const LOOK_AHEAD_SECONDS = 0.3;

let context: AudioContext | null = null;
let musicBus: GainNode | null = null;
let timer: ReturnType<typeof setInterval> | null = null;
let step = 0;
let nextStepAt = 0;
/** `null` until the saved preference is loaded, so a muted device stays silent. */
let prefs: AudioPrefs | null = null;

function playNote(output: AudioNode, ctx: AudioContext, note: Note, startAt: number) {
  const start = startAt + note.at;
  const end = start + note.duration;
  const hertz = (midi: number) => 440 * 2 ** ((midi - 69) / 12);

  const oscillator = ctx.createOscillator();
  oscillator.type = note.wave;
  oscillator.frequency.setValueAtTime(hertz(note.midi), start);
  if (note.slideTo !== undefined) oscillator.frequency.exponentialRampToValueAtTime(hertz(note.slideTo), end);

  // Short attack and a fade to near zero, so notes never click.
  const envelope = ctx.createGain();
  envelope.gain.setValueAtTime(0.0001, start);
  envelope.gain.exponentialRampToValueAtTime(note.gain, start + 0.012);
  envelope.gain.exponentialRampToValueAtTime(0.0001, end);

  oscillator.connect(envelope).connect(output);
  oscillator.start(start);
  oscillator.stop(end + 0.02);
}

const volume = (value: number) => (value / 100) * 0.5;

function schedule() {
  if (!context || !musicBus || context.state !== "running") return;
  // After a pause, carry on from now instead of replaying the missed notes.
  if (nextStepAt < context.currentTime) nextStepAt = context.currentTime + 0.05;
  while (nextStepAt < context.currentTime + LOOK_AHEAD_SECONDS) {
    for (const note of musicStep(step)) playNote(musicBus, context, note, nextStepAt);
    step = (step + 1) % LOOP_STEPS;
    nextStepAt += STEP_SECONDS;
  }
}

function syncMusic() {
  if (!context || !prefs) return;
  if (prefs.music && prefs.musicVolume > 0) {
    if (!musicBus) {
      musicBus = context.createGain();
      musicBus.connect(context.destination);
    }
    musicBus.gain.value = volume(prefs.musicVolume);
    timer ??= setInterval(schedule, SCHEDULE_EVERY_MS);
  } else {
    if (timer) clearInterval(timer);
    timer = null;
    // Dropping the bus also silences notes that were already scheduled.
    musicBus?.disconnect();
    musicBus = null;
    step = 0;
  }
}

export function applyAudioPrefs(next: AudioPrefs) {
  prefs = next;
  syncMusic();
}

/** Browsers only allow sound after a tap or key press: call this from one. */
export function unlockAudio() {
  if (typeof AudioContext === "undefined") return;
  context ??= new AudioContext();
  if (context.state === "suspended" && !document.hidden) void context.resume();
  syncMusic();
}

export function playSfx(name: SfxName) {
  if (!context || !prefs?.sfx) return;
  for (const note of SFX[name]) playNote(context.destination, context, note, context.currentTime + 0.01);
}

/** Keeps the phone quiet while the app is in the background. */
export function setAudioSuspended(suspended: boolean) {
  if (!context) return;
  void (suspended ? context.suspend() : context.resume());
}
