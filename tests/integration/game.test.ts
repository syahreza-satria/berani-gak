import { describe, expect, it } from "vitest";
import { createTestApp, revealCard, startGame } from "./helpers";

describe("game service", () => {
  it("needs two active players to start", async () => {
    const app = await createTestApp();
    const draft = await app.sessions.openDraft();
    await app.players.addPlayer("Ani");
    await expect(app.game.startGame(draft.id)).rejects.toMatchObject({ code: "NOT_ENOUGH_PLAYERS" });

    await app.players.addPlayer("Ani"); // duplicate names are allowed
    await app.game.startGame(draft.id);
    expect((await app.sessions.getSession(draft.id))!.phase).toBe("selecting_player");
  });

  it("never picks the same player twice in a row", async () => {
    const app = await createTestApp();
    const id = await startGame(app, ["Ani", "Budi"]);
    let previous: string | null = null;
    for (let turn = 0; turn < 10; turn++) {
      const session = await revealCard(app, id, "dare");
      expect(session.current_player_id).not.toBe(previous);
      previous = session.current_player_id;
      await app.game.skipChallenge();
    }
  });

  it("records completion with a snapshot that later edits do not change", async () => {
    const app = await createTestApp();
    const id = await startGame(app);
    const session = await revealCard(app, id, "dare");
    const shown = session.current_snapshot!.content_text;
    const card = (await app.db.game_contents.get(session.current_content_id!))!;
    await app.content.updateContent(card.id, { ...card, content: "Edited afterwards" });

    await app.game.completeChallenge();

    const { entries, players } = (await app.history.getSessionDetail(id))!;
    expect(entries).toMatchObject([{ content_text: shown, result: "completed", game_type: "dare" }]);
    expect(players.find((p) => p.id === session.current_player_id)!.turn_count).toBe(1);
  });

  it("forces a dare after two truths in a row, skipped ones included", async () => {
    const app = await createTestApp();
    const id = await startGame(app, ["Ani", "Budi"]);
    // Two players alternate, so turns 1, 3 and 5 belong to the same person.
    for (let turn = 1; turn <= 4; turn++) {
      await revealCard(app, id);
      if (turn === 1) await app.game.changeContent();
      await app.game.skipChallenge();
    }

    await app.game.nextTurn(id);
    await expect(app.game.chooseType("truth")).rejects.toMatchObject({ code: "INVALID_STATE" });
    await app.game.chooseType("dare");
    await expect(app.game.chooseType("truth")).rejects.toMatchObject({ code: "INVALID_STATE" });
    await app.game.revealContent();
    await app.game.completeChallenge();

    // The other player is still locked; after their dare the first may pick truth again.
    await revealCard(app, id, "dare");
    await app.game.completeChallenge();
    await app.game.nextTurn(id);
    await app.game.chooseType("truth");
  });

  it("does not count a skipped challenge", async () => {
    const app = await createTestApp();
    const id = await startGame(app);
    await revealCard(app, id);
    await app.game.skipChallenge();

    const { entries, players } = (await app.history.getSessionDetail(id))!;
    expect(entries[0].result).toBe("skipped");
    expect(players.every((p) => p.turn_count === 0)).toBe(true);
  });

  it("records a result only once when tapped twice", async () => {
    const app = await createTestApp();
    const id = await startGame(app);
    await revealCard(app, id);
    const results = await Promise.allSettled([app.game.completeChallenge(), app.game.completeChallenge()]);

    expect(results.map((r) => r.status).sort()).toEqual(["fulfilled", "rejected"]);
    expect(await app.db.game_history.count()).toBe(1);
  });

  it("records the old card as abandoned when it is changed", async () => {
    const app = await createTestApp();
    const id = await startGame(app);
    const before = await revealCard(app, id);
    await app.game.changeContent();
    const after = (await app.sessions.getSession(id))!;

    expect(after.current_content_id).not.toBe(before.current_content_id);
    expect(after.current_player_id).toBe(before.current_player_id);
    expect((await app.history.getSessionDetail(id))!.entries).toMatchObject([
      { result: "abandoned", content_id: before.current_content_id },
    ]);
  });

  it("shows an empty state instead of substituting another difficulty", async () => {
    const app = await createTestApp();
    const id = await startGame(app);
    const [first] = await app.categories.getCategories();
    for (const card of await app.content.getContents({ categoryId: first.id, difficulty: "hard" })) {
      await app.content.toggleContent(card.id);
    }
    await app.sessions.updateSettings(id, { difficulty: "hard", category_ids: [first.id] });
    await app.game.nextTurn(id);
    await app.game.chooseType("truth");

    await expect(app.game.revealContent()).rejects.toMatchObject({ code: "NO_CONTENT" });
    const session = (await app.sessions.getSession(id))!;
    expect(session.phase).toBe("revealing_content");
    expect(session.current_content_id).toBeNull();
  });

  it("keeps the revealed card when there is nothing to swap to", async () => {
    const app = await createTestApp();
    const id = await startGame(app);
    const category = (await app.categories.getCategories())[0];
    const cards = await app.content.getContents({ categoryId: category.id, type: "truth", difficulty: "easy" });
    for (const card of cards.slice(1)) await app.content.toggleContent(card.id);
    await app.sessions.updateSettings(id, { difficulty: "easy", category_ids: [category.id] });
    await revealCard(app, id);

    await expect(app.game.changeContent()).rejects.toMatchObject({ code: "NO_CONTENT" });
    expect(await app.db.game_history.count()).toBe(0);
  });

  it("ends manually, keeps history and allows a new game", async () => {
    const app = await createTestApp();
    const id = await startGame(app);
    await revealCard(app, id);
    await app.game.completeChallenge();
    await revealCard(app, id); // card left open when the host ends the night
    await app.game.endGame();

    const detail = (await app.history.getSessionDetail(id))!;
    expect(detail.session).toMatchObject({ status: "completed", turn_number: 2 });
    expect(detail.totals).toMatchObject({ completed: 1, abandoned: 1 });
    await expect(app.game.completeChallenge()).rejects.toMatchObject({ code: "INVALID_STATE" });

    const next = await app.sessions.openDraft();
    expect(next.id).not.toBe(id);
    expect((await app.history.getSessions()).map((s) => s.session.id)).toEqual([id]);
  });

  it("does not count a turn that never got a card", async () => {
    const app = await createTestApp();
    const id = await startGame(app);
    await app.game.nextTurn(id);
    await app.game.endGame();
    expect((await app.sessions.getSession(id))!.turn_number).toBe(0);
  });

  it("restores the revealed card after a reload", async () => {
    const app = await createTestApp("recovery");
    const id = await startGame(app);
    const before = await revealCard(app, id, "dare");
    app.db.close();

    const reopened = await createTestApp("recovery");
    await reopened.game.resumeGame(id);
    expect(await reopened.sessions.getSession(id)).toEqual(before);
    await reopened.game.completeChallenge();
    expect(await reopened.db.game_history.count()).toBe(1);
  });
});

describe("player management", () => {
  it("validates names", async () => {
    const app = await createTestApp();
    await app.sessions.openDraft();
    await expect(app.players.addPlayer("   ")).rejects.toMatchObject({ code: "VALIDATION" });
  });

  it("soft-removes players and keeps their history", async () => {
    const app = await createTestApp();
    const id = await startGame(app);
    const session = await revealCard(app, id);
    await app.players.deactivatePlayer(session.current_player_id!);

    const after = (await app.sessions.getSession(id))!;
    expect(after).toMatchObject({ phase: "selecting_player", current_player_id: null, turn_number: 1 });
    expect((await app.players.getActivePlayers()).length).toBe(2);
    const { entries, players } = (await app.history.getSessionDetail(id))!;
    expect(players).toHaveLength(3);
    expect(entries).toMatchObject([{ result: "abandoned", player_id: session.current_player_id }]);

    await app.players.reactivatePlayer(session.current_player_id!);
    expect((await app.players.getActivePlayers()).length).toBe(3);
  });

  it("lets players join a running game", async () => {
    const app = await createTestApp();
    await startGame(app);
    await app.players.addPlayer("Dewi");
    expect((await app.players.getActivePlayers()).map((p) => p.name)).toContain("Dewi");
  });
});
