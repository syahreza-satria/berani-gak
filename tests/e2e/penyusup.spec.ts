import { expect, test } from "@playwright/test";
import { watchErrors } from "./helpers";

test("plays a game of Undercover, surviving a refresh", async ({ page }) => {
  const errors = watchErrors(page);
  await page.setViewportSize({ width: 320, height: 640 });
  await page.goto("/");
  await page.getByRole("link", { name: "Undercover" }).click();

  const names = ["Ani", "Budi", "Citra"];
  const roster = page.getByRole("list", { name: "Pemain" });
  for (const name of names) {
    await page.getByRole("textbox", { name: "Nama pemain" }).fill(name);
    await page.getByRole("button", { name: "Tambah", exact: true }).click();
    await expect(roster.getByText(name)).toBeVisible();
  }
  await page.getByRole("button", { name: "Selanjutnya" }).click();
  await expect(page.getByRole("textbox", { name: "Nama pemain" })).toHaveCount(0);
  await page.getByRole("button", { name: "Ubah pemain" }).click();
  await expect(roster.getByText("Citra")).toBeVisible();
  await page.getByRole("button", { name: "Selanjutnya" }).click();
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
  const popup = page.getByRole("dialog");
  await expect(popup).toContainText(`Keluarkan ${names[odd]}?`);
  await popup.getByRole("button", { name: "Keluarkan", exact: true }).click();
  await expect(popup).toContainText("Civilian menang!");
  await expect(popup.getByRole("img", { name: "Kartu Undercover" })).toBeVisible();
  await popup.getByRole("button", { name: "Oke" }).click();
  await expect(popup).toHaveCount(0);
  await expect(page.getByText("Civilian menang!")).toBeVisible();
  await expect(page.getByRole("img", { name: "Kartu Undercover" })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0);

  await page.getByRole("button", { name: "Main Lagi" }).click();
  await expect(roster.getByText("Citra")).toBeVisible();
  expect(errors).toEqual([]);
});

test("shows the Mr. White card only to Mr. White while dealing", async ({ page }, testInfo) => {
  await page.goto("/penyusup/");
  for (const name of ["Ani", "Budi", "Citra", "Dedi", "Eka"]) {
    await page.getByRole("textbox", { name: "Nama pemain" }).fill(name);
    await page.getByRole("button", { name: "Tambah", exact: true }).click();
    await expect(page.getByRole("list", { name: "Pemain" }).getByText(name)).toBeVisible();
  }
  await page.getByRole("button", { name: "Selanjutnya" }).click();
  await page.getByRole("button", { name: "Bagikan Kata" }).click();

  let cards = 0;
  for (let i = 1; i <= 5; i++) {
    await expect(page.getByText(`Pemain ${i} dari 5`)).toBeVisible();
    await page.getByRole("button", { name: "Lihat kata" }).click();
    await expect(page.getByRole("button", { name: "Sembunyikan" })).toBeVisible();
    const card = page.getByRole("img", { name: /^Kartu / });
    if (await card.count()) {
      cards++;
      await expect(card).toHaveAccessibleName("Kartu Mr. White");
      await expect.poll(() => card.evaluate((img: HTMLImageElement) => img.naturalWidth)).toBe(600);
      await page.screenshot({ path: testInfo.outputPath("mr-white.png") });
    }
    await page.getByRole("button", { name: "Sembunyikan" }).click();
  }
  expect(cards).toBe(1);
});
