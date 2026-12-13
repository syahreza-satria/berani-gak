import { expect, test } from "@playwright/test";
import { addPlayers, revealCard, waitForOfflineReady, watchErrors } from "./helpers";

test("plays a whole game with no network after the first load", async ({ context, page }) => {
  // Only the home page is visited online: everything else must come from the precache.
  await waitForOfflineReady(page);
  await context.setOffline(true);
  const errors = watchErrors(page);

  await page.reload();
  await expect(page.getByText("Sedang offline", { exact: true })).toBeVisible();
  await page.getByRole("link", { name: "Truth or Dare" }).click();
  await page.getByRole("link", { name: "Mulai Permainan Baru" }).click();
  await addPlayers(page, ["Ani", "Budi"]);
  await page.getByRole("button", { name: "Mulai Main" }).click();
  await page.getByRole("button", { name: "Acak pemain" }).click();
  const card = await revealCard(page, "Dare");

  await page.reload();
  await expect(page.getByTestId("challenge-text")).toHaveText(card);
  await page.getByRole("button", { name: "Selesai" }).click();
  await page.getByRole("button", { name: "Akhiri", exact: true }).click();
  await page.getByRole("alertdialog").getByRole("button", { name: "Akhiri Permainan" }).click();
  await expect(page.getByRole("list", { name: "Riwayat kartu" }).getByText(card)).toBeVisible();

  // A closed and reopened app, including deep links with query strings.
  const summaryUrl = page.url();
  await page.close();
  const reopened = await context.newPage();
  const reopenedErrors = watchErrors(reopened);
  await reopened.goto(summaryUrl);
  await expect(reopened.getByRole("list", { name: "Riwayat kartu" }).getByText(card)).toBeVisible();
  for (const [path, heading] of [
    ["/history/", "Riwayat Permainan"],
    ["/content/", "Kartu"],
    ["/categories/", "Kategori"],
    ["/settings/", "Pengaturan"],
  ]) {
    await reopened.goto(path);
    await expect(reopened.getByRole("heading", { level: 1, name: heading })).toBeVisible();
  }
  expect([...errors, ...reopenedErrors]).toEqual([]);
});

test("offers a new version without interrupting, and keeps data after updating", async ({ page, request }) => {
  await waitForOfflineReady(page);
  await page.goto("/setup/");
  await addPlayers(page, ["Ani", "Budi"]);

  await request.post("/__test__/bump-sw");
  await page.reload();
  // The new worker waits; the screen is not reloaded on its own.
  await expect(page.getByText("Versi baru sudah siap")).toBeVisible({ timeout: 30_000 });

  const reloaded = page.waitForEvent("load");
  await page.getByRole("button", { name: "Perbarui" }).click();
  await reloaded;
  await expect(page.getByRole("list", { name: "Pemain aktif" }).getByText("Budi")).toBeVisible();
});
