import type Dexie from "dexie";
import type { Transaction } from "dexie";
import { SCHEMA_V1 } from "../schema";

interface Migration {
  version: number;
  stores: Record<string, string | null>;
  upgrade?: (tx: Transaction) => Promise<void>;
}

/**
 * Append-only. Never edit a released version: add a new entry so existing
 * installs keep their data through app and service worker updates.
 */
export const MIGRATIONS: Migration[] = [{ version: 1, stores: SCHEMA_V1 }];

export function applyMigrations(db: Dexie) {
  for (const { version, stores, upgrade } of MIGRATIONS) {
    const definition = db.version(version).stores(stores);
    if (upgrade) definition.upgrade(upgrade);
  }
}
