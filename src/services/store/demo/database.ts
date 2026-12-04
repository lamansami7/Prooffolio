import { seedDatabase, type DemoDB } from "@/services/store/demo/seed";

/**
 * Process-level singleton for the demo database.
 *
 * Attaching it to `globalThis` keeps demo data alive across hot reloads during
 * development. In a serverless deployment each instance would have its own
 * copy, which is exactly why demo mode is documented as ephemeral and is never
 * used for real data.
 */
const globalForDemo = globalThis as typeof globalThis & {
  __prooffolioDemoDb?: DemoDB;
};

export function getDemoDatabase(): DemoDB {
  globalForDemo.__prooffolioDemoDb ??= seedDatabase();
  return globalForDemo.__prooffolioDemoDb;
}

export function resetDemoDatabase(): void {
  globalForDemo.__prooffolioDemoDb = seedDatabase();
}

export type { DemoDB };
