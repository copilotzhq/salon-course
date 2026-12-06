import { mkdir } from "node:fs/promises";
import { dirname } from "node:path";
import type { Store } from "pairz";
import { sqliteStore } from "pairz/stores/sqlite";
import type { ServeOptions } from "pairz/web/node";

type Env = Record<string, string | undefined>;

/**
 * Where the salon keeps everything, as the environment says: one SQLite file on this machine
 * (`.data/salon.sqlite`, or `SALON_DATA`), or PostgreSQL with `DATABASE_URL`. The same documents
 * and events either way. On PostgreSQL, the process that writes holds the store's lease.
 */
export async function openStorage(env: Env): Promise<{
  store: Store;
  hold?: ServeOptions["hold"];
  close(): Promise<void>;
}> {
  if (env.DATABASE_URL) {
    // Loaded only when asked for: PostgreSQL's client is more to load than SQLite's.
    const { lease, postgresPool, postgresStore } = await import("pairz/stores/postgres");
    const pool = await postgresPool({ url: env.DATABASE_URL });
    return {
      store: await postgresStore({ pool }),
      // Each deploy's number (`SALON_REVISION`): a newer one asks the one before to hand over.
      hold: (on) => lease(pool, { revision: Number(env.SALON_REVISION ?? 0), ...on }),
      close: () => pool.close(),
    };
  }
  const path = env.SALON_DATA || ".data/salon.sqlite";
  await mkdir(dirname(path), { recursive: true });
  return { store: await sqliteStore({ path }), close: async () => {} };
}
