import { expect, test } from "@playwright/test";
import { watchErrors } from "./helpers";

test("plays a turn of Tebak Jidat, by tapping and tilting", async ({ page }) => {
  const errors = watchErrors(page);
  await page.clock.install();
  await page.goto("/");
  await page.getByRole("link", { name: "Tebak Jidat" }).click();
  await page.getByRole("button", { name: "30 detik" }).click();
  await page.getByRole("button", { name: "Mulai Main" }).click();
  await expect(page.getByText("Giliran Tim 1")).toBeVisible();

  await page.getByRole("button", { name: "Siap, Mulai!" }).click();
  await expect(page.getByText("Tempel HP di dahi!")).toBeVisible();
  await page.clock.runFor(3500);

  const word = page.getByTestId("jidat-word");
  const first = await word.innerText();
  await page.getByRole("button", { name: "Benar" }).click();
  await page.clock.runFor(1000);
  await expect(word).not.toHaveText(first);

  // Upright, then tipped toward the floor.
  for (const beta of [90, 140]) {
    await page.evaluate(
      (value) => window.dispatchEvent(new DeviceOrientationEvent("deviceorientation", { beta: value, gamma: 0 })),
      beta,
    );
  }
  await expect(page.getByRole("status", { name: "Benar" })).toHaveText("2");

  await page.clock.runFor(30_000);
  await expect(page.getByText("2 poin")).toBeVisible();
  await page.getByRole("button", { name: `${first}: benar` }).click();
  await expect(page.getByText("1 poin")).toBeVisible();
  await page.getByRole("button", { name: "Simpan Skor" }).click();
  await expect(page.getByText("Giliran Tim 2")).toBeVisible();

  await page.reload();
  await expect(page.getByRole("list", { name: "Skor" }).getByRole("listitem").first()).toContainText("1");
  await page.getByRole("button", { name: "Akhiri Permainan" }).click();
  await page.getByRole("button", { name: "Akhiri", exact: true }).click();
  await expect(page.getByRole("button", { name: "Mulai Main" })).toBeVisible();
  expect(errors).toEqual([]);
});
