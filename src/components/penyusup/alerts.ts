import Swal from "sweetalert2";
import { celebrate } from "@/components/game/celebrate";
import { playSfx } from "@/infrastructure/audio/engine";
import type { Round } from "@/modules/penyusup/engine";
import { ROLE_ART, ROLE_LABEL, WINNER_TEXT } from "./role-card";

/**
 * Player names go in through `titleText` and `text` only: `title` and `html`
 * would treat a name as markup.
 */
const Alert = Swal.mixin({
  buttonsStyling: false,
  reverseButtons: true,
  customClass: {
    popup: "swal-app",
    image: "swal-app-card",
    confirmButton: "swal-app-button swal-app-confirm",
    cancelButton: "swal-app-button swal-app-cancel",
  },
  didOpen: () => playSfx("open"),
});

export async function confirmAction(options: { title: string; text: string; confirm: string }): Promise<boolean> {
  const { isConfirmed } = await Alert.fire({
    titleText: options.title,
    text: options.text,
    icon: "warning",
    showCancelButton: true,
    confirmButtonText: options.confirm,
    cancelButtonText: "Batal",
    focusCancel: true,
  });
  return isConfirmed;
}

/** Announces who just left, their role card, and the winner if that ended the game. */
export function announceElimination(game: Round) {
  const seat = game.seats[game.lastOut!];
  const sentence = `${seat.name} dikeluarkan. Ternyata dia ${ROLE_LABEL[seat.role]}!`;
  if (game.winner) celebrate();
  void Alert.fire({
    titleText: game.winner ? WINNER_TEXT[game.winner] : ROLE_LABEL[seat.role],
    text: sentence,
    imageUrl: ROLE_ART[seat.role],
    imageAlt: `Kartu ${ROLE_LABEL[seat.role]}`,
    confirmButtonText: game.phase === "guessing" ? "Tebak kata" : "Oke",
  });
}

/** The outcome of Mr. White's one guess. */
export function announceGuess(game: Round) {
  if (game.winner) celebrate();
  void Alert.fire({
    titleText: game.winner ? WINNER_TEXT[game.winner] : "Tebakan salah!",
    text: game.winner ? undefined : "Permainan berlanjut.",
    icon: game.winner ? "success" : "error",
    confirmButtonText: "Oke",
  });
}

/** For leaving the screen, so a popup does not follow to another page. */
export const closeAlerts = () => Swal.close();
