import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";
import { fieldStyles } from "./input";

export function Textarea({ className, ...props }: ComponentProps<"textarea">) {
  return <textarea data-slot="textarea" className={cn(fieldStyles, "min-h-28 py-3", className)} {...props} />;
}
