/** Black-ish or white text, whichever reads better on a `#rrggbb` background. */
export function readableTextColor(hex: string): string {
  const channel = (offset: number) => {
    const value = parseInt(hex.slice(offset, offset + 2), 16) / 255;
    return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
  };
  const luminance = 0.2126 * channel(1) + 0.7152 * channel(3) + 0.0722 * channel(5);
  // Contrast against white versus against the app's deep plum ink.
  return 1.05 / (luminance + 0.05) >= (luminance + 0.05) / 0.063 ? "#ffffff" : "#1b0c3a";
}
