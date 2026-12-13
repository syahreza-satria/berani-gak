"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { PageShell } from "@/components/layout/page-shell";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { Loading } from "@/components/shared/loading";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { NativeSelect } from "@/components/ui/native-select";
import { Switch } from "@/components/ui/switch";
import { useAction } from "@/hooks/use-action";
import { useCategories, useContents } from "@/hooks/use-data";
import { cn } from "@/lib/utils";
import { categoryInputSchema } from "@/modules/categories/schemas";
import type { Category } from "@/modules/categories/types";
import { playSfx } from "@/infrastructure/audio/engine";
import { services } from "@/modules/services";

const SWATCHES = ["#2563eb", "#db2777", "#f59e0b", "#7c3aed", "#ea580c", "#0d9488", "#dc2626", "#16a34a"];

function CategoryForm({ category, onSaved }: { category: Category | null; onSaved: () => void }) {
  const { run, busy } = useAction();
  const {
    register,
    control,
    handleSubmit,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(categoryInputSchema),
    defaultValues: {
      name: category?.name ?? "",
      description: category?.description ?? "",
      color: category?.color ?? SWATCHES[0],
      is_active: category?.is_active ?? true,
    },
  });

  const submit = handleSubmit(async (values) => {
    const saved = await run(
      () =>
        category
          ? services.categories.updateCategory(category.id, values)
          : services.categories.createCategory(values),
      category ? "Kategori diperbarui." : "Kategori ditambahkan.",
    );
    if (saved) onSaved();
  }, () => playSfx("error"));

  return (
    <form onSubmit={submit} noValidate className="space-y-4">
      <div className="space-y-1">
        <Label htmlFor="category-name">Nama</Label>
        <Input id="category-name" maxLength={40} aria-invalid={!!errors.name} {...register("name")} />
        {errors.name && (
          <p role="alert" className="text-sm font-bold text-destructive">
            {errors.name.message}
          </p>
        )}
      </div>
      <div className="space-y-1">
        <Label htmlFor="category-description">Deskripsi</Label>
        <Input id="category-description" maxLength={160} {...register("description")} />
      </div>
      <Controller
        control={control}
        name="color"
        render={({ field }) => (
          <fieldset>
            <legend className="mb-2 text-sm font-bold">Warna</legend>
            <div className="flex flex-wrap items-center gap-2">
              {SWATCHES.map((color) => (
                <button
                  key={color}
                  type="button"
                  aria-label={`Warna ${color}`}
                  aria-pressed={field.value === color}
                  onClick={() => field.onChange(color)}
                  className={cn(
                    "size-11 rounded-full border-4 border-white shadow outline-none focus-visible:ring-4 focus-visible:ring-ring/50",
                    field.value === color && "ring-4 ring-foreground",
                  )}
                  style={{ backgroundColor: color }}
                />
              ))}
              <input
                type="color"
                aria-label="Warna lain"
                value={field.value}
                onChange={(event) => field.onChange(event.target.value)}
                className="size-11 cursor-pointer rounded-xl border-2 border-input bg-card p-1"
              />
            </div>
          </fieldset>
        )}
      />
      <Controller
        control={control}
        name="is_active"
        render={({ field }) => (
          <label className="flex items-center justify-between gap-3 font-bold">
            Aktif dalam permainan
            <Switch checked={field.value} onCheckedChange={field.onChange} />
          </label>
        )}
      />
      <Button type="submit" className="w-full" disabled={busy}>
        {category ? "Simpan perubahan" : "Tambah kategori"}
      </Button>
    </form>
  );
}

/** A category with cards can only go once those cards have a new home. */
function DeleteCategory({
  category,
  others,
  cardCount,
}: {
  category: Category;
  others: Category[];
  cardCount: number;
}) {
  const { run } = useAction();
  const [target, setTarget] = useState("");
  const inUse = cardCount > 0;

  return (
    <ConfirmDialog
      trigger={
        <Button variant="ghost" size="icon" aria-label={`Hapus ${category.name}`}>
          <Trash2 />
        </Button>
      }
      title={`Hapus ${category.name}?`}
      description={
        inUse
          ? `Ada ${cardCount} kartu di kategori ini. Pindahkan dulu ke kategori lain untuk menghapusnya, atau nonaktifkan saja.`
          : "Tidak ada kartu di kategori ini. Riwayat lama tetap menyimpan namanya."
      }
      confirmLabel={inUse ? "Pindahkan lalu hapus" : "Hapus"}
      destructive
      onConfirm={() =>
        run(
          () => services.categories.deleteCategory(category.id, { reassignTo: target || undefined }),
          "Kategori dihapus.",
        )
      }
    >
      {inUse && (
        <NativeSelect aria-label="Pindahkan kartu ke" value={target} onChange={(event) => setTarget(event.target.value)}>
          <option value="">Pilih tujuan pemindahan kartu…</option>
          {others.map((other) => (
            <option key={other.id} value={other.id}>
              {other.name}
            </option>
          ))}
        </NativeSelect>
      )}
    </ConfirmDialog>
  );
}

export default function CategoriesPage() {
  const categories = useCategories();
  const contents = useContents();
  const { run } = useAction();
  // `undefined`: closed. `null`: creating.
  const [editing, setEditing] = useState<Category | null | undefined>(undefined);

  return (
    <PageShell
      back="/truth-or-dare/"
      title="Kategori"
      actions={
        <Button size="sm" onClick={() => setEditing(null)}>
          <Plus /> Baru
        </Button>
      }
    >
      {!categories || !contents ? (
        <Loading />
      ) : (
        <ul className="space-y-3">
          {categories.map((category) => {
            const cardCount = contents.filter((c) => c.category_id === category.id).length;
            return (
              <li key={category.id} className="flex gap-3 rounded-3xl border-2 bg-card p-4">
                <span aria-hidden className="w-3 shrink-0 rounded-full" style={{ backgroundColor: category.color }} />
                <div className="min-w-0 flex-1 space-y-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-xl font-semibold break-words">{category.name}</h2>
                    <Badge variant="muted">
                      {cardCount} kartu
                    </Badge>
                    {category.is_default && <Badge variant="outline">Bawaan</Badge>}
                  </div>
                  {category.description && <p className="text-sm text-muted-foreground">{category.description}</p>}
                  <div className="flex items-center gap-1">
                    <label className="mr-auto flex items-center gap-2 text-sm font-bold">
                      <Switch
                        checked={category.is_active}
                        onCheckedChange={() => run(() => services.categories.toggleCategory(category.id))}
                        aria-label={`Aktif: ${category.name}`}
                      />
                      {category.is_active ? "Aktif" : "Nonaktif"}
                    </label>
                    <Button
                      variant="ghost"
                      size="icon"
                      aria-label={`Ubah ${category.name}`}
                      onClick={() => setEditing(category)}
                    >
                      <Pencil />
                    </Button>
                    <DeleteCategory
                      category={category}
                      others={categories.filter((c) => c.id !== category.id)}
                      cardCount={cardCount}
                    />
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      <Dialog open={editing !== undefined} onOpenChange={(open) => !open && setEditing(undefined)}>
        <DialogContent>
          <DialogTitle>{editing ? "Ubah kategori" : "Kategori baru"}</DialogTitle>
          <DialogDescription>Kategori mengelompokkan kartu truth dan dare.</DialogDescription>
          {editing !== undefined && <CategoryForm category={editing} onSaved={() => setEditing(undefined)} />}
        </DialogContent>
      </Dialog>
    </PageShell>
  );
}
