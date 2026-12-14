import { db, type TruthOrDareDatabase } from "@/infrastructure/database/database";
import { defaultRandom, type RandomSource } from "@/lib/random";
import { createCategoryService } from "./categories/service";
import { createContentService } from "./content/service";
import { createGameService } from "./game/services/game-service";
import { createHistoryService } from "./history/service";
import { createPenyusupService } from "./penyusup/service";
import { createPlayerService } from "./players/service";
import { createSessionService } from "./sessions/service";
import { createBackupService } from "./settings/backup/service";
import { createSettingsService } from "./settings/service";
import { createTebakJidatService } from "./tebak-jidat/service";

export function createServices(database: TruthOrDareDatabase, random: RandomSource = defaultRandom) {
  return {
    game: createGameService(database, random),
    players: createPlayerService(database, random),
    content: createContentService(database, random),
    categories: createCategoryService(database),
    sessions: createSessionService(database),
    history: createHistoryService(database),
    settings: createSettingsService(database),
    penyusup: createPenyusupService(database, random),
    tebakJidat: createTebakJidatService(database, random),
    backup: createBackupService(database),
  };
}

export type Services = ReturnType<typeof createServices>;

export const services = createServices(db);
