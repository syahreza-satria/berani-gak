import { TruthOrDareDatabase } from "@/infrastructure/database/database";
import { ensureSeeded } from "@/infrastructure/database/seed";
import { createServices } from "@/modules/services";

let counter = 0;

export async function createTestApp(name = `test-${++counter}`) {
  const db = new TruthOrDareDatabase(name);
  await ensureSeeded(db);
  return { db, ...createServices(db) };
}

export type TestApp = Awaited<ReturnType<typeof createTestApp>>;

export async function startGame(app: TestApp, names = ["Ani", "Budi", "Citra"]) {
  const draft = await app.sessions.openDraft();
  for (const name of names) await app.players.addPlayer(name);
  await app.game.startGame(draft.id);
  return draft.id;
}

export async function revealCard(app: TestApp, sessionId: string, type: "truth" | "dare" = "truth") {
  await app.game.nextTurn(sessionId);
  await app.game.chooseType(type);
  await app.game.revealContent();
  return (await app.sessions.getSession(sessionId))!;
}
