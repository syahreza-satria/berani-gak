import { expect, test } from "@playwright/test";
import { addPlayers, revealCard, startNewGame, watchErrors } from "./helpers";

test("full game: play, refresh, end, review history", async ({ page }) => {
  const errors = watchErrors(page);
  await startNewGame(page);
  const player = page.getByTestId("current-player");

  // Turn 1: complete.
  await page.getByRole("button", { name: "Acak pemain" }).click();
  await expect(player).toHaveText(/^(Ani|Budi|Citra)$/);
  const first = await player.innerText();
  const firstCard = await revealCard(page, "Truth");
  await page.getByRole("button", { name: "Selesai" }).click();
  await expect(page.getByText("Mantap!")).toBeVisible();

  // Turn 2: a different player; refresh with the card open, then skip.
  await page.getByRole("button", { name: "Giliran Berikutnya" }).click();
  await expect(player).toBeVisible();
  const second = await player.innerText();
  expect(second).not.toBe(first);
  const secondCard = await revealCard(page, "Dare");

  await page.reload();
  await expect(player).toHaveText(second);
  await expect(page.getByTestId("challenge-text")).toHaveText(secondCard);
  await page.getByRole("button", { name: "Skip" }).click();
  await expect(page.getByText("Dilewati. Santai saja!")).toBeVisible();

  // History is saved before the game ends.
  await page.goto("/history/");
  await expect(page.getByText("2 giliran · 1 selesai · 1 dilewati")).toBeVisible();
  await page.goto("/");
  await page.getByRole("link", { name: "Truth or Dare" }).click();
  await page.getByRole("link", { name: "Lanjutkan Permainan" }).click();

  await page.getByRole("button", { name: "Akhiri", exact: true }).click();
  await page.getByRole("alertdialog").getByRole("button", { name: "Akhiri Permainan" }).click();

  await expect(page).toHaveURL(/\/summary\/\?id=/);
  const history = page.getByRole("list", { name: "Riwayat kartu" });
  await expect(history.getByText(firstCard)).toBeVisible();
  await expect(history.getByText(secondCard)).toBeVisible();
  await expect(page.getByText("Berakhir")).toBeVisible();

  await page.goto("/history/");
  await expect(page.getByRole("link", { name: /Malam Keakraban/ })).toHaveCount(1);
  expect(errors).toEqual([]);
});

test("players can join and leave a running game", async ({ page }) => {
  await startNewGame(page, ["Ani", "Budi"]);
  await page.getByRole("button", { name: "Pemain", exact: true }).click();
  const dialog = page.getByRole("dialog");
  await addPlayers(page, ["Dewi"]);
  await dialog.getByRole("button", { name: "Keluarkan Ani" }).click();
  await page.getByRole("alertdialog").getByRole("button", { name: "Keluarkan" }).click();
  await expect(dialog.getByText("Pemain yang keluar (1)")).toBeVisible();
  await expect(dialog.getByText("2 pemain aktif")).toBeVisible();
});

test("shows an empty state when no card matches", async ({ page }) => {
  await page.goto("/categories/");
  await page.getByRole("button", { name: "Baru", exact: true }).click();
  await page.getByRole("textbox", { name: "Nama" }).fill("Empty box");
  await page.getByRole("button", { name: "Tambah kategori" }).click();
  await expect(page.getByRole("heading", { name: "Empty box" })).toBeVisible();

  await page.goto("/setup/");
  await addPlayers(page, ["Ani", "Budi"]);
  // Select only the category with no cards.
  for (const name of ["Persahabatan", "Cinta & Gebetan", "Lucu", "Pribadi", "Memalukan", "Acak", "Tantangan", "Kreativitas"]) {
    await page.getByRole("button", { name, exact: true }).click();
    await expect(page.getByRole("button", { name, exact: true })).toHaveAttribute("aria-pressed", "false");
  }
  await page.getByRole("button", { name: "Mulai Main" }).click();
  await page.getByRole("button", { name: "Acak pemain" }).click();
  await page.getByRole("button", { name: "Truth", exact: true }).click();
  await page.getByRole("button", { name: "Ketuk untuk buka Truth" }).click();
  await expect(page.getByRole("heading", { name: "Tidak ada kartu Truth yang cocok" })).toBeVisible();
});

test("manages custom cards and protects built-in ones", async ({ page }) => {
  await page.goto("/content/");
  await page.getByRole("button", { name: "Kartu baru" }).click();
  await page.getByRole("button", { name: "Tambah kartu" }).click();
  await expect(page.getByText("Tulis minimal 3 karakter.")).toBeVisible();
  await page.getByRole("textbox", { name: "Isi kartu" }).fill("Name your favorite snack.");
  await page.getByRole("button", { name: "Tambah kartu" }).click();

  await page.getByRole("searchbox", { name: "Cari kartu" }).fill("favorite snack");
  await expect(page.getByText("1 kartu", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Hapus kartu" }).click();
  await page.getByRole("alertdialog").getByRole("button", { name: "Hapus" }).click();
  await expect(page.getByRole("heading", { name: "Tidak ada kartu yang cocok" })).toBeVisible();

  await page.getByRole("searchbox", { name: "Cari kartu" }).fill("kesan pertamamu");
  await expect(page.getByText("Bawaan", { exact: true })).toBeVisible();
  await expect(page.getByRole("button", { name: "Hapus kartu" })).toHaveCount(0);
});

test("exports a backup and restores it with replace", async ({ page }) => {
  const errors = watchErrors(page);
  await startNewGame(page, ["Ani", "Budi"]);
  await page.goto("/settings/");
  const downloadEvent = page.waitForEvent("download");
  await page.getByRole("button", { name: "Ekspor data" }).click();
  const backup = await (await downloadEvent).path();

  await page.getByRole("button", { name: "Hapus semua data" }).click();
  await page.getByRole("button", { name: "Ya, hapus" }).click();
  await expect(page.getByText("Semua data dihapus.")).toBeVisible();

  await page.getByLabel("File cadangan").setInputFiles(backup);
  await expect(page.getByRole("heading", { name: "Pratinjau impor" })).toBeVisible();
  await page.getByRole("button", { name: "Ganti…" }).click();
  await page.getByRole("button", { name: "Cadangkan lalu ganti" }).click();
  await expect(page.getByText("Data diganti dengan cadangan.")).toBeVisible();

  await page.goto("/truth-or-dare/");
  await expect(page.getByRole("link", { name: "Lanjutkan Permainan" })).toBeVisible();
  expect(errors).toEqual([]);
});

test("no screen scrolls sideways on a small phone", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await startNewGame(page, ["Ani", "A very long player name that keeps going"]);
  for (const path of ["/", "/truth-or-dare/", "/game/", "/history/", "/content/", "/categories/", "/settings/"]) {
    await page.goto(path);
    await page.waitForLoadState("networkidle");
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    expect(overflow, path).toBeLessThanOrEqual(0);
  }
});

test("locks Truth after two in a row", async ({ page }) => {
  await startNewGame(page, ["Ani", "Budi"]);
  await page.getByRole("button", { name: "Acak pemain" }).click();
  for (let turn = 1; turn <= 4; turn++) {
    await revealCard(page, "Truth");
    await page.getByRole("button", { name: "Skip" }).click();
    await expect(page.getByText("Dilewati. Santai saja!")).toBeVisible();
    if (turn < 4) await page.getByRole("button", { name: "Giliran Berikutnya" }).click();
  }
  await page.getByRole("button", { name: "Giliran Berikutnya" }).click();
  await expect(page.getByText("Sekarang harus Dare!")).toBeVisible();
  await expect(page.getByRole("button", { name: "Truth", exact: true })).toBeDisabled();
  await page.getByRole("button", { name: "Dare", exact: true }).click();
  await expect(page.getByRole("button", { name: "Ganti ke Truth" })).toBeDisabled();
});
