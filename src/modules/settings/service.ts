import type { TruthOrDareDatabase } from "@/infrastructure/database/database";
import { nowIso } from "@/lib/ids";

export function createSettingsService(db: TruthOrDareDatabase) {
  return {
    async get<T>(key: string): Promise<T | undefined> {
      return (await db.app_settings.get(key))?.value as T | undefined;
    },
    async set(key: string, value: unknown): Promise<void> {
      await db.app_settings.put({ key, value, updated_at: nowIso() });
    },
  };
}
