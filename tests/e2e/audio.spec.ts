import { expect, test, type Page } from "@playwright/test";
import { revealCard, startNewGame, watchErrors } from "./helpers";

/** Sound cannot be heard in a test, so count the notes the app asks to play. */
async function countNotes(page: Page) {
  await page.addInitScript(() => {
    const original = AudioContext.prototype.createOscillator;
    AudioContext.prototype.createOscillator = function () {
      (window as unknown as { notes: number }).notes += 1;
      return original.call(this);
    };
    (window as unknown as { notes: number }).notes = 0;
  });
  return () => page.evaluate(() => (window as unknown as { notes: number }).notes);
}

test("music starts after a tap, effects play, and mute silences both", async ({ page }) => {
  const errors = watchErrors(page);
  const notes = await countNotes(page);
  await page.goto("/");
  await expect(page.getByRole("button", { name: "Matikan suara" })).toBeVisible();
  expect(await notes()).toBe(0); // nothing before the first gesture

  await page.getByText("Satu perangkat").click();
  await expect.poll(notes).toBeGreaterThan(5);

  await page.getByRole("button", { name: "Matikan suara" }).click();
  await expect(page.getByRole("button", { name: "Nyalakan suara" })).toBeVisible();
  const muted = await notes();
  await page.waitForTimeout(800);
  expect(await notes()).toBe(muted);

  // The choice survives a reload, and a muted game stays silent.
  await startNewGame(page);
  await page.getByRole("button", { name: "Acak pemain" }).click();
  await revealCard(page, "Truth");
  await page.getByRole("button", { name: "Selesai" }).click();
  expect(await notes()).toBe(0);
  expect(errors).toEqual([]);
});

test("effects play on their own when music is off", async ({ page }) => {
  const notes = await countNotes(page);
  await page.goto("/settings/");
  await page.getByRole("switch", { name: "Musik latar" }).click();
  await expect(page.getByRole("switch", { name: "Musik latar" })).not.toBeChecked();
  await page.waitForTimeout(500);
  const before = await notes();
  await page.waitForTimeout(800);
  expect(await notes()).toBe(before); // no background loop

  await page.getByRole("switch", { name: "Efek suara" }).click();
  await page.getByRole("switch", { name: "Efek suara" }).click();
  await expect.poll(notes).toBeGreaterThan(before);
});

test("typing, choosing categories, dialogs and page changes each make a sound", async ({ page }) => {
  const errors = watchErrors(page);
  const notes = await countNotes(page);
  await page.goto("/settings/");
  await page.getByRole("switch", { name: "Musik latar" }).click(); // effects only
  await expect(page.getByRole("switch", { name: "Musik latar" })).not.toBeChecked();

  /** Runs an action and waits for it to ask for at least one more note. */
  const sounds = async (action: () => Promise<unknown>) => {
    await page.waitForTimeout(400);
    const before = await notes();
    await action();
    await expect.poll(notes).toBeGreaterThan(before);
  };

  await sounds(() => page.getByRole("link", { name: "Kembali" }).click());
  await sounds(() => page.getByRole("link", { name: "Truth or Dare" }).click());
  await sounds(() => page.getByRole("link", { name: "Mulai Permainan Baru" }).click());
  await sounds(() => page.getByRole("textbox", { name: "Nama pemain" }).pressSequentially("Ani"));
  await sounds(() => page.getByRole("button", { name: "Tambah" }).click());
  await sounds(() => page.getByRole("button", { name: "Lucu", exact: true }).click());
  await sounds(() => page.getByRole("button", { name: "Keluarkan Ani" }).click());
  await sounds(() => page.getByRole("button", { name: "Batal" }).click());
  expect(errors).toEqual([]);
});
