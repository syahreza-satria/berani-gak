import { SearchX } from "lucide-react";
import Link from "next/link";
import { PageShell } from "@/components/layout/page-shell";
import { EmptyState } from "@/components/shared/empty-state";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <PageShell title="Halaman tidak ada">
      <EmptyState icon={SearchX} title="Ups, nyasar" description="Halaman yang kamu cari tidak ditemukan.">
        <Button asChild>
          <Link href="/">Ke beranda</Link>
        </Button>
      </EmptyState>
    </PageShell>
  );
}
