import confetti from "canvas-confetti";

export function celebrate() {
  void confetti({
    particleCount: 120,
    zIndex: 2000,
    spread: 80,
    origin: { y: 0.65 },
    colors: ["#6425d0", "#cc2b52", "#0b6e99", "#ffd84d", "#22c55e"],
    disableForReducedMotion: true,
  });
}
