import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";

export const fieldStyles =
  "w-full min-w-0 rounded-2xl border-2 border-input bg-card px-4 text-base text-foreground outline-none transition-[box-shadow,border-color] placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-4 focus-visible:ring-ring/30 disabled:opacity-50 aria-invalid:border-destructive";

export function Input({ className, ...props }: ComponentProps<"input">) {
  return <input data-slot="input" className={cn(fieldStyles, "h-12", className)} {...props} />;
}
