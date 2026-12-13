"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useId, type ReactNode } from "react";
import { Controller, useForm } from "react-hook-form";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { NativeSelect } from "@/components/ui/native-select";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { useAction } from "@/hooks/use-action";
import { DIFFICULTY_LABEL, TYPE_LABEL } from "@/lib/labels";
import type { Category } from "@/modules/categories/types";
import { contentInputSchema } from "@/modules/content/schemas";
import type { Content } from "@/modules/content/types";
import { DIFFICULTIES, GAME_TYPES } from "@/modules/game/types";
import { playSfx } from "@/infrastructure/audio/engine";
import { services } from "@/modules/services";

function Field({ label, error, children }: { label: string; error?: string; children: (id: string) => ReactNode }) {
  const id = useId();
  return (
    <div className="space-y-1">
      <Label htmlFor={id}>{label}</Label>
      {children(id)}
      {error && (
        <p role="alert" className="text-sm font-bold text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}

export function ContentForm({
  content,
  categories,
  onSaved,
}: {
  content: Content | null;
  categories: Category[];
  onSaved: () => void;
}) {
  const { run, busy } = useAction();
  const {
    register,
    control,
    handleSubmit,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(contentInputSchema),
    defaultValues: {
      content: content?.content ?? "",
      type: content?.type ?? "truth",
      category_id: content?.category_id ?? categories[0]?.id ?? "",
      difficulty: content?.difficulty ?? "easy",
      is_active: content?.is_active ?? true,
    },
  });

  const submit = handleSubmit(async (values) => {
    const saved = await run(
      () =>
        content
          ? services.content.updateContent(content.id, values)
          : services.content.createContent(values),
      content ? "Kartu diperbarui." : "Kartu ditambahkan.",
    );
    if (saved) onSaved();
  }, () => playSfx("error"));

  return (
    <form onSubmit={submit} noValidate className="space-y-4">
      <Field label="Isi kartu" error={errors.content?.message}>
        {(id) => <Textarea id={id} maxLength={500} aria-invalid={!!errors.content} {...register("content")} />}
      </Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Jenis" error={errors.type?.message}>
          {(id) => (
            <NativeSelect id={id} {...register("type")}>
              {GAME_TYPES.map((type) => (
                <option key={type} value={type}>
                  {TYPE_LABEL[type]}
                </option>
              ))}
            </NativeSelect>
          )}
        </Field>
        <Field label="Kesulitan" error={errors.difficulty?.message}>
          {(id) => (
            <NativeSelect id={id} {...register("difficulty")}>
              {DIFFICULTIES.map((level) => (
                <option key={level} value={level}>
                  {DIFFICULTY_LABEL[level]}
                </option>
              ))}
            </NativeSelect>
          )}
        </Field>
      </div>
      <Field label="Kategori" error={errors.category_id?.message}>
        {(id) => (
          <NativeSelect id={id} {...register("category_id")}>
            {categories.map((category) => (
              <option key={category.id} value={category.id}>
                {category.name}
                {category.is_active ? "" : " (nonaktif)"}
              </option>
            ))}
          </NativeSelect>
        )}
      </Field>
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
        {content ? "Simpan perubahan" : "Tambah kartu"}
      </Button>
    </form>
  );
}
