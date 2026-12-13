import { expect, test } from "@playwright/test";
import { watchErrors } from "./helpers";

test("plays a game of Penyusup, surviving a refresh", async ({ page }) => {
  const errors = watchErrors(page);
  await page.setViewportSize({ width: 320, height: 640 });
  await page.goto("/");
  await page.getByRole("link", { name: "Main Penyusup" }).click();

  const names = ["Ani", "Budi", "Citra"];
  const roster = page.getByRole("list", { name: "Pemain" });
  for (const name of names) {
    await page.getByRole("textbox", { name: "Nama pemain" }).fill(name);
    await page.getByRole("button", { name: "Tambah", exact: true }).click();
    await expect(roster.getByText(name)).toBeVisible();
  }
  await page.getByRole("button", { name: "Bagikan Kata" }).click();

  const words: string[] = [];
  for (let i = 0; i < names.length; i++) {
    await expect(page.getByText(`Pemain ${i + 1} dari 3`)).toBeVisible();
    await page.getByRole("button", { name: "Lihat kata" }).click();
    words.push(await page.getByTestId("secret-word").innerText());
    // A refresh must not leave the word on screen.
    await page.reload();
    await expect(page.getByRole("button", { name: "Lihat kata" })).toBeVisible();
    await expect(page.getByTestId("secret-word")).toHaveCount(0);
    await page.getByRole("button", { name: "Lihat kata" }).click();
    await page.getByRole("button", { name: "Sembunyikan" }).click();
  }

  const odd = words.findIndex((word) => words.filter((other) => other === word).length === 1);
  await page.getByRole("button", { name: `Pilih ${names[odd]}` }).click();
  await page.getByRole("button", { name: "Keluarkan", exact: true }).click();
  await expect(page.getByText("Warga menang!")).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0);

  await page.getByRole("button", { name: "Main Lagi" }).click();
  await expect(roster.getByText("Citra")).toBeVisible();
  expect(errors).toEqual([]);
});
