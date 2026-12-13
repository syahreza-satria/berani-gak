import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export function PageShell({
  title,
  back = "/",
  actions,
  className,
  children,
}: {
  title: string;
  back?: string;
  actions?: ReactNode;
  className?: string;
  children: ReactNode;
}) {
  return (
    <div
      className={cn(
        "mx-auto flex w-full max-w-3xl flex-1 flex-col gap-4 px-4 pt-[max(1rem,env(safe-area-inset-top))] pb-[max(2rem,env(safe-area-inset-bottom))] sm:gap-6 sm:px-6",
        className,
      )}
    >
      <header className="flex items-center gap-3">
        <Button asChild variant="outline" size="icon">
          <Link href={back} aria-label="Kembali">
            <ArrowLeft />
          </Link>
        </Button>
        <h1 className="min-w-0 flex-1 truncate text-2xl font-semibold sm:text-3xl">{title}</h1>
        {actions}
      </header>
      <main className="page-enter flex flex-1 flex-col gap-4 sm:gap-6">{children}</main>
    </div>
  );
}
