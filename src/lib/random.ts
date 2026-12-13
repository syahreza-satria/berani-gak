/** Returns a number in [0, 1). Injected so the engine can be tested. */
export type RandomSource = () => number;

export const defaultRandom: RandomSource = () => Math.random();

export function pickRandom<T>(items: readonly T[], random: RandomSource): T | null {
  if (items.length === 0) return null;
  const index = Math.min(Math.floor(random() * items.length), items.length - 1);
  return items[index];
}
