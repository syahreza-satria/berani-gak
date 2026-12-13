"use client";

import { useLiveQuery } from "dexie-react-hooks";
import { Download, RotateCcw, Trash2, Upload } from "lucide-react";
import { useRef, useState, type ChangeEvent } from "react";
import { PageShell } from "@/components/layout/page-shell";
import { AudioSettings } from "@/components/shared/audio-settings";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { OfflineBadge } from "@/components/shared/offline-badge";
import { Button } from "@/components/ui/button";
import { Card, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { APP_CONFIG } from "@/config/app";
import { useAction } from "@/hooks/use-action";
import { usePwaStore } from "@/infrastructure/pwa/pwa-store";
import { downloadJson } from "@/infrastructure/storage/download";
import { formatDateTime } from "@/lib/labels";
import { services } from "@/modules/services";
import type { Backup } from "@/modules/settings/backup/schema";
import type { BackupTable, ImportMode, ImportPreview } from "@/modules/settings/backup/service";

const TABLE_LABEL: Record<BackupTable, string> = {
  game_sessions: "Permainan",
  session_players: "Pemain",
  game_categories: "Kategori",
  game_contents: "Kartu buatan/diubah",
  game_history: "Riwayat",
  app_settings: "Pengaturan",
};

const MAX_FILE_BYTES = 20 * 1024 * 1024;

const fileName = (prefix: string, iso: string) => `${prefix}-${iso.slice(0, 19).replace(/[:T]/g, "-")}.json`;

interface PendingImport {
  backup: Backup;
  preview: ImportPreview;
}

function ImportDialog({ file, onClose }: { file: PendingImport; onClose: () => void }) {
  const { run, busy } = useAction();
  const { backup, preview } = file;

  const importAs = async (mode: ImportMode) => {
    const done = await run(
      async () => {
        if (mode === "replace") {
          // A file the host keeps, on top of the copy stored inside the app.
          const current = await services.backup.exportData();
          downloadJson(fileName("berani-gak-before-replace", current.exported_at), current);
        }
        await services.backup.importData(backup, mode);
      },
      mode === "merge" ? "Cadangan digabungkan." : "Data diganti dengan cadangan.",
    );
    if (done) onClose();
  };

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent>
        <DialogTitle>Pratinjau impor</DialogTitle>
        <DialogDescription>Cadangan dibuat {formatDateTime(preview.exportedAt)}.</DialogDescription>
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="text-muted-foreground">
              <th scope="col" className="py-1">
                Data
              </th>
              <th scope="col" className="text-right">
                Di file
              </th>
              <th scope="col" className="text-right">
                Baru
              </th>
              <th scope="col" className="text-right">
                Sudah ada
              </th>
            </tr>
          </thead>
          <tbody>
            {Object.entries(preview.tables).map(([table, count]) => (
              <tr key={table} className="border-t">
                <th scope="row" className="py-1 font-bold">
                  {TABLE_LABEL[table as BackupTable]}
                </th>
                <td className="text-right">{count.total}</td>
                <td className="text-right">{count.added}</td>
                <td className="text-right">{count.existing}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className="text-sm text-muted-foreground">
          <strong>Gabung</strong> menambahkan data baru dan mempertahankan versimu untuk yang sudah ada (kartu bawaan
          yang belum pernah kamu ubah mengikuti isi file). Kalau kamu punya permainan yang belum selesai, permainan
          belum selesai di file dicatat sebagai selesai. <strong>Ganti</strong> menukar semua data dengan isi file.
        </p>
        <div className="grid grid-cols-2 gap-3">
          <Button onClick={() => importAs("merge")} disabled={busy}>
            Gabung
          </Button>
          <ConfirmDialog
            trigger={
              <Button variant="destructive" disabled={busy}>
                Ganti…
              </Button>
            }
            title="Ganti semua data?"
            description="Permainan, kartu, dan kategori di perangkat ini ditukar dengan isi cadangan. Salinan data sekarang diunduh dan disimpan di aplikasi dulu."
            confirmLabel="Cadangkan lalu ganti"
            destructive
            onConfirm={() => importAs("replace")}
          />
        </div>
      </DialogContent>
    </Dialog>
  );
}

export default function SettingsPage() {
  const { run, busy } = useAction();
  const fileInput = useRef<HTMLInputElement>(null);
  const [pending, setPending] = useState<PendingImport | null>(null);
  const previous = useLiveQuery(() => services.backup.getPreImportBackup());
  const { offlineStatus, cachedFiles } = usePwaStore();

  const exportNow = () =>
    run(async () => {
      const backup = await services.backup.exportData();
      downloadJson(fileName("berani-gak-backup", backup.exported_at), backup);
    }, "Cadangan diunduh.");

  const readFile = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = ""; // lets the same file be chosen again
    if (!file) return;
    await run(async () => {
      if (file.size > MAX_FILE_BYTES) throw new Error("File itu terlalu besar untuk sebuah cadangan.");
      const backup = services.backup.parseBackup(await file.text());
      setPending({ backup, preview: await services.backup.previewImport(backup) });
    });
  };

  return (
    <PageShell title="Pengaturan">
      <AudioSettings />

      <Card className="space-y-3">
        <CardTitle>Status offline</CardTitle>
        <div className="w-fit">
          <OfflineBadge />
        </div>
        <p className="text-sm text-muted-foreground">
          {offlineStatus === "ready"
            ? `${cachedFiles} file tersimpan di perangkat ini. Aplikasi bisa ditutup dan dibuka lagi tanpa internet.`
            : offlineStatus === "preparing"
              ? "Biarkan aplikasi terbuka dengan internet sampai muncul Siap Offline."
              : "Browser atau server pengembangan ini tidak menyimpan aplikasi. Pakai versi produksi lewat HTTPS atau localhost."}
        </p>
        <p className="text-sm text-muted-foreground">
          Untuk memasang: pilih “Instal aplikasi” atau “Tambahkan ke Layar Utama” di menu browser.
        </p>
      </Card>

      <Card className="space-y-3">
        <CardTitle>Cadangkan dan pulihkan</CardTitle>
        <p className="text-sm text-muted-foreground">
          Datamu hanya ada di perangkat ini. Ekspor untuk menyimpan salinan atau memindahkannya.
        </p>
        <div className="grid gap-3 sm:grid-cols-2">
          <Button onClick={exportNow} disabled={busy}>
            <Download /> Ekspor data
          </Button>
          <Button variant="outline" onClick={() => fileInput.current?.click()} disabled={busy}>
            <Upload /> Impor data
          </Button>
        </div>
        <input
          ref={fileInput}
          type="file"
          accept="application/json,.json"
          aria-label="File cadangan"
          className="sr-only"
          tabIndex={-1}
          onChange={readFile}
        />
        {previous && (
          <Button
            variant="ghost"
            className="h-auto min-h-12 whitespace-normal"
            onClick={() => downloadJson(fileName("berani-gak-before-replace", previous.exported_at), previous)}
          >
            <RotateCcw /> Unduh data sebelum penggantian terakhir
          </Button>
        )}
      </Card>

      <Card className="space-y-3">
        <CardTitle>Hapus data aplikasi</CardTitle>
        <p className="text-sm text-muted-foreground">
          Menghapus semua permainan, pemain, kartu buatan, dan perubahan, lalu memulihkan kartu bawaan.
        </p>
        <ConfirmDialog
          trigger={
            <Button variant="destructive" disabled={busy}>
              <Trash2 /> Hapus semua data
            </Button>
          }
          title="Hapus semuanya?"
          description="Tidak bisa dibatalkan. Ekspor cadangan dulu kalau ada yang masih kamu perlukan."
          confirmLabel="Ya, hapus"
          destructive
          onConfirm={() => run(() => services.backup.clearAllData(), "Semua data dihapus.")}
        />
      </Card>

      <Card className="space-y-2">
        <CardTitle>Tentang</CardTitle>
        <p>
          {APP_CONFIG.name} {APP_CONFIG.version}
        </p>
        <p className="text-sm text-muted-foreground">
          {APP_CONFIG.description} Tanpa akun, dan data permainan tidak pernah keluar dari perangkat ini. Di versi online, data kecepatan halaman dikirim secara anonim ke Vercel. Main dengan baik: siapa pun boleh skip, kapan saja.
        </p>
      </Card>

      {pending && <ImportDialog file={pending} onClose={() => setPending(null)} />}
    </PageShell>
  );
}
