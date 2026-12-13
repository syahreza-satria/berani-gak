import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";

export function EmptyState({
  icon: Icon,
  title,
  description,
  children,
}: {
  icon: LucideIcon;
  title: string;
  description?: string;
  children?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center gap-3 rounded-3xl border-2 border-dashed border-input bg-card/70 p-6 text-center">
      <span className="grid size-14 place-items-center rounded-2xl bg-secondary">
        <Icon aria-hidden className="size-7" />
      </span>
      <h2 className="text-xl font-semibold">{title}</h2>
      {description && <p className="max-w-sm text-muted-foreground">{description}</p>}
      {children}
    </div>
  );
}
