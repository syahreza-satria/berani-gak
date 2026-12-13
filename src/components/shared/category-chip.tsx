import { readableTextColor } from "@/lib/color";
import { cn } from "@/lib/utils";

export function CategoryChip({ name, color, className }: { name: string; color: string; className?: string }) {
  return (
    <span
      className={cn("inline-flex w-fit items-center rounded-full px-3 py-1 text-xs font-bold", className)}
      style={{ backgroundColor: color, color: readableTextColor(color) }}
    >
      {name}
    </span>
  );
}
