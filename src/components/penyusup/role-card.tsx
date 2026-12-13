import Image from "next/image";
import type { Role } from "@/modules/penyusup/engine";
import { cn } from "@/lib/utils";

export const ROLE_LABEL: Record<Role, string> = { warga: "Civilian", penyusup: "Undercover", buta: "Mr. White" };

export const ROLE_ART: Record<Role, string> = {
  warga: "/roles/civilian.webp",
  penyusup: "/roles/undercover.webp",
  buta: "/roles/mr-white.webp",
};

export const WINNER_TEXT: Record<Role, string> = {
  warga: "Civilian menang! 🎉",
  penyusup: "Undercover menang! 🕵️",
  buta: "Mr. White menang! 🙈",
};

/** Pass `decorative` where the role is already written next to the card. */
export function RoleCard({ role, decorative, className }: { role: Role; decorative?: boolean; className?: string }) {
  return (
    <Image
      src={ROLE_ART[role]}
      alt={decorative ? "" : `Kartu ${ROLE_LABEL[role]}`}
      width={600}
      height={600}
      loading="eager"
      className={cn("h-auto shrink-0 drop-shadow-md", className)}
    />
  );
}
