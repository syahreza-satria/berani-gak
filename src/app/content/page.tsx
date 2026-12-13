"use client";

import { Eye, Pencil, Plus, SearchX, Trash2 } from "lucide-react";
import { useState, type ReactNode } from "react";
import { ContentForm } from "@/components/content/content-form";
import { PageShell } from "@/components/layout/page-shell";
import { CategoryChip } from "@/components/shared/category-chip";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { EmptyState } from "@/components/shared/empty-state";
import { Loading } from "@/components/shared/loading";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { NativeSelect } from "@/components/ui/native-select";
import { Switch } from "@/components/ui/switch";
import { useAction } from "@/hooks/use-action";
import { useCategories, useContents } from "@/hooks/use-data";
import { DIFFICULTY_LABEL, formatDateTime, TYPE_LABEL } from "@/lib/labels";
import { cn } from "@/lib/utils";
import type { Category } from "@/modules/categories/types";
import { filterContents } from "@/modules/content/filter";
import type { Content, ContentFilters } from "@/modules/content/types";
import { DIFFICULTIES, GAME_TYPES, type Difficulty, type GameType } from "@/modules/game/types";
import { services } from "@/modules/services";

const PAGE_SIZE = 40;

type DialogState = { kind: "closed" } | { kind: "create" } | { kind: "edit" | "view"; content: Content };

function Filter({
  label,
  value,
  onChange,
  children,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  children: ReactNode;
}) {
  return (
    <NativeSelect aria-label={label} value={value} onChange={(event) => onChange(event.target.value)}>
      {children}
    </NativeSelect>
  );
}

function ContentRow({
  content,
  category,
  onOpen,
}: {
  content: Content;
  category: Category | undefined;
  onOpen: (kind: "edit" | "view") => void;
}) {
  const { run } = useAction();

  return (
    <li className={cn("space-y-3 rounded-3xl border-2 bg-card p-4", !content.is_active && "border-dashed bg-muted")}>
      <div className="flex flex-wrap items-center gap-2">
        <Badge variant={content.type}>{TYPE_LABEL[content.type]}</Badge>
        {category && <CategoryChip name={category.name} color={category.color} />}
        <Badge variant="muted">{DIFFICULTY_LABEL[content.difficulty]}</Badge>
        <Badge variant="outline">{content.is_default ? "Bawaan" : "Buatan sendiri"}</Badge>
      </div>
      <p className="break-words">{content.content}</p>
      <div className="flex items-center gap-1">
        <label className="mr-auto flex items-center gap-2 text-sm font-bold">
          <Switch
            checked={content.is_active}
            onCheckedChange={() => run(() => services.content.toggleContent(content.id))}
            aria-label={`Aktif: ${content.content}`}
          />
          {content.is_active ? "Aktif" : "Nonaktif"}
        </label>
        <Button variant="ghost" size="icon" aria-label="Lihat detail" onClick={() => onOpen("view")}>
          <Eye />
        </Button>
        <Button variant="ghost" size="icon" aria-label="Ubah kartu" onClick={() => onOpen("edit")}>
          <Pencil />
        </Button>
        {!content.is_default && (
          <ConfirmDialog
            trigger={
              <Button variant="ghost" size="icon" aria-label="Hapus kartu">
                <Trash2 />
              </Button>
            }
            title="Hapus kartu ini?"
            description="Kartu dihapus dari koleksi. Riwayat permainan lama tetap menyimpan teksnya."
            confirmLabel="Hapus"
            destructive
            onConfirm={() => run(() => services.content.deleteContent(content.id), "Kartu dihapus.")}
          />
        )}
      </div>
    </li>
  );
}

function Details({ content, category }: { content: Content; category: Category | undefined }) {
  const rows: [string, string][] = [
    ["Jenis", TYPE_LABEL[content.type]],
    ["Kategori", category?.name ?? "—"],
    ["Kesulitan", DIFFICULTY_LABEL[content.difficulty]],
    ["Status", content.is_active ? "Aktif" : "Nonaktif"],
    ["Sumber", content.is_default ? "Bawaan" : "Buatan sendiri"],
    ["Dibuat", formatDateTime(content.created_at)],
    ["Diubah", formatDateTime(content.updated_at)],
    ["ID", content.id],
  ];
  return (
    <div className="space-y-4">
      <p className="rounded-2xl bg-muted p-4 text-lg break-words">{content.content}</p>
      <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-sm">
        {rows.map(([term, value]) => (
          <div key={term} className="contents">
            <dt className="font-bold">{term}</dt>
            <dd className="break-all">{value}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

export default function ContentPage() {
  const contents = useContents();
  const categories = useCategories();
  const [filters, setFilters] = useState<ContentFilters>({});
  const [limit, setLimit] = useState(PAGE_SIZE);
  const [dialog, setDialog] = useState<DialogState>({ kind: "closed" });

  const update = (changes: Partial<ContentFilters>) => {
    setFilters((current) => ({ ...current, ...changes }));
    setLimit(PAGE_SIZE);
  };
  const close = () => setDialog({ kind: "closed" });

  if (!contents || !categories) {
    return (
      <PageShell title="Kartu" back="/truth-or-dare/">
        <Loading />
      </PageShell>
    );
  }

  const byId = new Map(categories.map((c) => [c.id, c]));
  // Newest first, so a card just added is at the top.
  const matches = filterContents(contents, filters).reverse();
  const status = filters.isActive === undefined ? "" : filters.isActive ? "active" : "disabled";

  return (
    <PageShell
      back="/truth-or-dare/"
      title="Kartu"
      actions={
        <Button size="sm" onClick={() => setDialog({ kind: "create" })} disabled={categories.length === 0}>
          <Plus /> Kartu baru
        </Button>
      }
    >
      <Card className="space-y-3">
        <Input
          type="search"
          aria-label="Cari kartu"
          placeholder="Cari kartu…"
          value={filters.search ?? ""}
          onChange={(event) => update({ search: event.target.value })}
        />
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          <Filter
            label="Saring jenis"
            value={filters.type ?? ""}
            onChange={(v) => update({ type: (v || undefined) as GameType | undefined })}
          >
            <option value="">Semua jenis</option>
            {GAME_TYPES.map((type) => (
              <option key={type} value={type}>
                {TYPE_LABEL[type]}
              </option>
            ))}
          </Filter>
          <Filter
            label="Saring kategori"
            value={filters.categoryId ?? ""}
            onChange={(v) => update({ categoryId: v || undefined })}
          >
            <option value="">Semua kategori</option>
            {categories.map((category) => (
              <option key={category.id} value={category.id}>
                {category.name}
              </option>
            ))}
          </Filter>
          <Filter
            label="Saring kesulitan"
            value={filters.difficulty ?? ""}
            onChange={(v) => update({ difficulty: (v || undefined) as Difficulty | undefined })}
          >
            <option value="">Semua tingkat</option>
            {DIFFICULTIES.map((level) => (
              <option key={level} value={level}>
                {DIFFICULTY_LABEL[level]}
              </option>
            ))}
          </Filter>
          <Filter
            label="Saring status"
            value={status}
            onChange={(v) => update({ isActive: v === "" ? undefined : v === "active" })}
          >
            <option value="">Semua status</option>
            <option value="active">Aktif</option>
            <option value="disabled">Nonaktif</option>
          </Filter>
        </div>
      </Card>

      <p role="status" className="text-sm font-bold text-muted-foreground">
        {matches.length} kartu
      </p>

      {matches.length === 0 ? (
        <EmptyState icon={SearchX} title="Tidak ada kartu yang cocok" description="Coba kata kunci atau saringan lain." />
      ) : (
        <ul className="space-y-3">
          {matches.slice(0, limit).map((content) => (
            <ContentRow
              key={content.id}
              content={content}
              category={byId.get(content.category_id)}
              onOpen={(kind) => setDialog({ kind, content })}
            />
          ))}
        </ul>
      )}
      {matches.length > limit && (
        <Button variant="outline" onClick={() => setLimit(limit + PAGE_SIZE)}>
          Tampilkan lagi
        </Button>
      )}

      <Dialog open={dialog.kind !== "closed"} onOpenChange={(open) => !open && close()}>
        <DialogContent>
          <DialogTitle>
            {dialog.kind === "create" ? "Kartu baru" : dialog.kind === "edit" ? "Ubah kartu" : "Detail kartu"}
          </DialogTitle>
          <DialogDescription>
            {dialog.kind === "view"
              ? "Semua data tentang kartu ini."
              : "Jaga tetap sopan dan tanpa paksaan. Riwayat permainan lama tidak berubah."}
          </DialogDescription>
          {dialog.kind === "create" && <ContentForm content={null} categories={categories} onSaved={close} />}
          {dialog.kind === "edit" && (
            <ContentForm content={dialog.content} categories={categories} onSaved={close} />
          )}
          {dialog.kind === "view" && (
            <Details content={dialog.content} category={byId.get(dialog.content.category_id)} />
          )}
        </DialogContent>
      </Dialog>
    </PageShell>
  );
}
