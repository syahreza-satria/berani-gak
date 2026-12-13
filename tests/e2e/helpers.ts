import { expect, type Page } from "@playwright/test";

/** Collects uncaught errors so every test can assert there were none. */
export function watchErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });
  return errors;
}

export async function addPlayers(page: Page, names: string[]) {
  const input = page.getByRole("textbox", { name: "Nama pemain" });
  for (const name of names) {
    await input.fill(name);
    await input.press("Enter");
    await expect(page.getByRole("list", { name: "Pemain aktif" }).getByText(name)).toBeVisible();
  }
}

export async function startNewGame(page: Page, names = ["Ani", "Budi", "Citra"]) {
  await page.goto("/");
  await page.getByRole("link", { name: "Truth or Dare" }).click();
  await page.getByRole("link", { name: "Mulai Permainan Baru" }).click();
  await addPlayers(page, names);
  await page.getByRole("button", { name: "Mulai Main" }).click();
  await expect(page.getByRole("button", { name: "Acak pemain" })).toBeVisible();
}

/** Chooses a type, reveals the card and returns its text. */
export async function revealCard(page: Page, type: "Truth" | "Dare") {
  await page.getByRole("button", { name: type, exact: true }).click();
  await page.getByRole("button", { name: `Ketuk untuk buka ${type}` }).click();
  return page.getByTestId("challenge-text").innerText();
}

export async function waitForOfflineReady(page: Page) {
  await page.goto("/");
  await expect(page.getByText("Siap Offline")).toBeVisible({ timeout: 30_000 });
}
