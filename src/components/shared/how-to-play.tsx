import type { ReactNode } from "react";
import { Card, CardTitle } from "@/components/ui/card";

/** Numbered rules, shown on the first screen of each game. */
export function HowToPlay({ steps }: { steps: ReactNode[] }) {
  return (
    <Card className="space-y-3">
      <CardTitle>Cara main</CardTitle>
      <ol className="space-y-2">
        {steps.map((step, index) => (
          <li key={index} className="flex gap-3 text-sm">
            <span className="grid size-6 shrink-0 place-items-center rounded-full bg-primary text-xs font-bold text-primary-foreground">
              {index + 1}
            </span>
            <span>{step}</span>
          </li>
        ))}
      </ol>
    </Card>
  );
}
