import { describe, expect, it } from "vitest";
import { buildSeedCategories, ensureSeeded } from "@/infrastructure/database/seed";
import { createTestApp, revealCard, startGame, type TestApp } from "./helpers";

async function addCard(app: TestApp, content = "A custom card") {
  const [category] = await app.categories.getCategories();
  await app.content.createContent({
    content,
    type: "truth",
    difficulty: "easy",
    category_id: category.id,
    is_active: true,
  });
  return (await app.content.getContents({ search: content }))[0];
}

describe("content service", () => {
  it("creates, searches, toggles, soft-deletes and audits custom cards", async () => {
    const app = await createTestApp();
    const card = await addCard(app, "Zebra question");
    expect(card.is_default).toBe(false);

    await app.content.toggleContent(card.id);
    expect(await app.content.getContents({ search: "zebra", isActive: false })).toHaveLength(1);
    await app.content.deleteContent(card.id);

    expect(await app.content.getContents({ search: "zebra" })).toHaveLength(0);
    expect((await app.db.game_contents.get(card.id))!.deleted_at).not.toBeNull();
    const log = await app.db.content_history.orderBy("created_at").toArray();
    expect(log.map((l) => l.action).sort()).toEqual(["created", "deleted", "disabled"]);
  });

  it("refuses to delete built-in cards but allows editing them", async () => {
    const app = await createTestApp();
    const [builtIn] = await app.content.getContents();
    await expect(app.content.deleteContent(builtIn.id)).rejects.toMatchObject({ code: "BUILT_IN" });

    await app.content.updateContent(builtIn.id, { ...builtIn, content: "Reworded" });
    await ensureSeeded(app.db);
    expect((await app.db.game_contents.get(builtIn.id))!.content).toBe("Reworded");
  });

  it("validates input", async () => {
    const app = await createTestApp();
    await expect(addCard(app, "  ")).rejects.toMatchObject({ code: "VALIDATION" });
  });

  it("never draws from a disabled category", async () => {
    const app = await createTestApp();
    const [category] = await app.categories.getCategories();
    await app.categories.toggleCategory(category.id);
    expect(await app.content.getRandomContent({ categoryIds: [category.id] })).toBeNull();
  });
});

describe("category service", () => {
  it("blocks deleting a category that still has cards", async () => {
    const app = await createTestApp();
    const [category, target] = await app.categories.getCategories();
    await expect(app.categories.deleteCategory(category.id)).rejects.toMatchObject({
      code: "CATEGORY_IN_USE",
    });

    const count = (await app.content.getContents({ categoryId: category.id })).length;
    const before = (await app.content.getContents({ categoryId: target.id })).length;
    await app.categories.deleteCategory(category.id, { reassignTo: target.id });
    expect(await app.content.getContents({ categoryId: target.id })).toHaveLength(before + count);
    expect(await app.db.game_categories.get(category.id)).toBeUndefined();
  });

  it("creates with a unique slug and rejects duplicate names", async () => {
    const app = await createTestApp();
    const input = { name: "Movie Night", description: "", color: "#112233", is_active: true };
    await app.categories.createCategory(input);
    await expect(app.categories.createCategory(input)).rejects.toMatchObject({ code: "VALIDATION" });
    const created = (await app.categories.getCategories()).at(-1)!;
    expect(created).toMatchObject({ slug: "movie-night", is_default: false });
    await app.categories.deleteCategory(created.id);
  });
});

describe("backup", () => {
  async function playedApp() {
    const app = await createTestApp();
    const id = await startGame(app);
    await revealCard(app, id);
    await app.game.completeChallenge();
    await app.game.endGame();
    await addCard(app, "Backed up card");
    return { app, id };
  }

  it("round-trips through merge without overwriting", async () => {
    const { app: source, id } = await playedApp();
    const backup = source.backup.parseBackup(JSON.stringify(await source.backup.exportData()));
    expect(backup.data.game_contents).toHaveLength(1);

    const target = await createTestApp();
    const preview = await target.backup.previewImport(backup);
    expect(preview.tables.game_sessions).toEqual({ total: 1, added: 1, existing: 0 });
    expect(preview.tables.game_categories.added).toBe(0);

    await target.backup.importData(backup, "merge");
    await target.backup.importData(backup, "merge");
    expect((await target.history.getSessionDetail(id))!.entries).toHaveLength(1);
    expect(await target.content.getContents({ search: "Backed up" })).toHaveLength(1);
  });

  it("replaces data and keeps a copy of what was there", async () => {
    const { app: source, id } = await playedApp();
    const backup = await source.backup.exportData();
    const target = await createTestApp();
    await addCard(target, "Will be replaced");

    await target.backup.importData(backup, "replace");

    expect(await target.content.getContents({ search: "Will be replaced" })).toHaveLength(0);
    expect((await target.history.getSessions()).map((s) => s.session.id)).toEqual([id]);
    expect((await target.content.getContents()).length).toBe((await source.content.getContents()).length);
    const previous = (await target.backup.getPreImportBackup())!;
    expect(previous.data.game_contents.map((c) => c.content)).toEqual(["Will be replaced"]);
  });

  it("rejects invalid files without touching data", async () => {
    const app = await createTestApp();
    expect(() => app.backup.parseBackup("nope")).toThrow("JSON yang valid");
    expect(() => app.backup.parseBackup('{"app":"other"}')).toThrow();
    const backup = await app.backup.exportData();
    const orphan = { id: crypto.randomUUID(), session_id: crypto.randomUUID(), name: "x" };
    backup.data.session_players.push({
      ...orphan,
      is_active: true,
      turn_count: 0,
      created_at: backup.exported_at,
      updated_at: backup.exported_at,
      deleted_at: null,
    });
    await expect(app.backup.importData(backup, "replace")).rejects.toMatchObject({ code: "VALIDATION" });
  });

  it("clears everything back to the built-in cards", async () => {
    const { app } = await playedApp();
    const total = (await app.content.getContents()).length;
    await app.backup.clearAllData();
    expect(await app.db.game_sessions.count()).toBe(0);
    expect((await app.content.getContents()).length).toBe(total - 1);
  });
});

describe("adult category", () => {
  const adult = buildSeedCategories().find((c) => c.slug === "adult")!;

  const removeAdult = async (app: Awaited<ReturnType<typeof createTestApp>>) => {
    await app.db.game_contents.where("category_id").equals(adult.id).delete();
    await app.db.game_categories.delete(adult.id);
  };

  it("is never selected for a new game on its own", async () => {
    const app = await createTestApp();
    const draft = await app.sessions.openDraft();
    expect(draft.settings.category_ids).not.toContain(adult.id);
    expect(draft.settings.category_ids).toHaveLength(8);
  });

  it("reaches an existing install, but stays deleted afterwards", async () => {
    const app = await createTestApp();
    await removeAdult(app);
    await app.db.app_settings.put({ key: "seed_version", value: 2, updated_at: new Date().toISOString() });

    await ensureSeeded(app.db);
    expect(await app.db.game_categories.get(adult.id)).toBeDefined();
    expect(await app.db.game_contents.where("category_id").equals(adult.id).count()).toBe(24);

    await removeAdult(app);
    await ensureSeeded(app.db);
    expect(await app.db.game_categories.get(adult.id)).toBeUndefined();
  });

  it("survives restoring a backup made before it existed", async () => {
    const app = await createTestApp();
    const backup = await app.backup.exportData();
    delete backup.seed_version;
    backup.data.game_categories = backup.data.game_categories.filter((c) => c.id !== adult.id);

    await app.backup.importData(backup, "replace");
    expect(await app.db.game_contents.where("category_id").equals(adult.id).count()).toBe(24);
    expect(await app.db.game_categories.get(adult.id)).toBeDefined();
  });
});

describe("seed upgrade to Indonesian", () => {
  it("translates untouched built-ins and keeps the host's changes", async () => {
    const app = await createTestApp();
    const [category, renamed] = await app.categories.getCategories();
    const [plain, disabled, reworded] = await app.content.getContents();

    // Recreate what a version 1 (English) install looks like.
    await app.db.game_categories.put({ ...category, name: "Friendship", description: "All about this crew." });
    await app.db.game_categories.put({ ...renamed, name: "Geng Kita" });
    for (const card of [plain, disabled]) await app.db.game_contents.put({ ...card, content: "English text" });
    await app.content.toggleContent(disabled.id);
    await app.content.updateContent(reworded.id, { ...reworded, content: "Kalimatku sendiri" });
    await app.db.app_settings.put({ key: "seed_version", value: 1, updated_at: new Date().toISOString() });

    await ensureSeeded(app.db);

    expect(await app.db.game_categories.get(category.id)).toMatchObject({
      name: category.name,
      description: category.description,
    });
    expect((await app.db.game_categories.get(renamed.id))!.name).toBe("Geng Kita");
    expect((await app.db.game_contents.get(plain.id))!.content).toBe(plain.content);
    expect(await app.db.game_contents.get(disabled.id)).toMatchObject({
      content: disabled.content,
      is_active: false,
    });
    expect((await app.db.game_contents.get(reworded.id))!.content).toBe("Kalimatku sendiri");
  });
});
