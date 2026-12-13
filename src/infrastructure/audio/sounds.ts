/**
 * All audio is described here as notes and synthesized in the browser: nothing
 * to download, nothing to cache, no licensing. Pitches are MIDI numbers
 * (60 = middle C), times are in seconds.
 */
export interface Note {
  midi: number;
  at: number;
  duration: number;
  wave: OscillatorType;
  gain: number;
  /** Glide to this pitch over the note. */
  slideTo?: number;
}

const note = (
  midi: number,
  at: number,
  duration: number,
  wave: OscillatorType = "triangle",
  gain = 0.3,
  slideTo?: number,
): Note => ({ midi, at, duration, wave, gain, slideTo });

export const SFX = {
  tick: [note(84, 0, 0.05, "square", 0.08)],
  pick: [note(72, 0, 0.12), note(76, 0.08, 0.12), note(79, 0.16, 0.12), note(84, 0.24, 0.45)],
  choose: [note(67, 0, 0.08, "sine", 0.35), note(79, 0.06, 0.14, "sine", 0.35)],
  reveal: [note(55, 0, 0.3, "sine", 0.25, 79), note(84, 0.24, 0.35), note(88, 0.3, 0.45, "sine", 0.2)],
  complete: [
    note(72, 0, 0.14, "square", 0.12),
    note(76, 0.12, 0.14, "square", 0.12),
    note(79, 0.24, 0.14, "square", 0.12),
    note(84, 0.36, 0.6, "square", 0.14),
    note(76, 0.36, 0.6),
    note(79, 0.36, 0.6),
  ],
  skip: [note(64, 0, 0.18, "triangle", 0.3, 60), note(57, 0.18, 0.35, "triangle", 0.3, 52)],
  end: [note(79, 0, 0.2), note(76, 0.18, 0.2), note(72, 0.36, 0.2), note(84, 0.6, 0.8), note(76, 0.6, 0.8)],
} satisfies Record<string, Note[]>;

export type SfxName = keyof typeof SFX;

/** The background loop: eight bars of eighth notes, C–Am–F–G–C–Em–F–G. */
export const BPM = 108;
export const STEP_SECONDS = 60 / BPM / 2;
const STEPS_PER_BAR = 8;

const CHORDS = [
  { bass: 48, stab: [64, 67] },
  { bass: 45, stab: [60, 64] },
  { bass: 41, stab: [60, 65] },
  { bass: 43, stab: [59, 62] },
  { bass: 48, stab: [64, 67] },
  { bass: 40, stab: [59, 64] },
  { bass: 41, stab: [60, 65] },
  { bass: 43, stab: [59, 62] },
];

const _ = null;
const MELODY: (number | null)[] = [
  76, _, 79, _, 81, 79, _, 76, /* C  */ 72, _, 76, _, 74, _, _, _, /* Am */
  69, _, 72, _, 77, 76, _, 72, /* F  */ 74, _, _, 71, 67, _, _, _, /* G  */
  76, _, 79, _, 84, _, 81, 79, /* C  */ 76, _, 74, _, 76, _, _, _, /* Em */
  77, _, 76, 74, _, 72, _, 69, /* F  */ 71, _, 74, _, 79, _, _, _, /* G  */
];

export const LOOP_STEPS = MELODY.length;

/** Notes that start on one step of the loop, relative to that step. */
export function musicStep(step: number): Note[] {
  const chord = CHORDS[Math.floor(step / STEPS_PER_BAR)];
  const beat = step % STEPS_PER_BAR;
  const notes: Note[] = [];

  if (beat === 0 || beat === 4) notes.push(note(chord.bass, 0, STEP_SECONDS * 2.5, "triangle", 0.35));
  if (beat === 6) notes.push(note(chord.bass + 7, 0, STEP_SECONDS, "triangle", 0.25));
  if (beat === 2 || beat === 6) {
    notes.push(...chord.stab.map((midi) => note(midi, 0, STEP_SECONDS * 0.7, "sine", 0.14)));
  }
  const melody = MELODY[step];
  if (melody !== null) notes.push(note(melody, 0, STEP_SECONDS * 1.6, "triangle", 0.2));
  return notes;
}
