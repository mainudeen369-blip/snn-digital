import { mkdir, readFile, writeFile } from "fs/promises";
import path from "path";
import { Pool } from "pg";
import { normalizeStore } from "./normalize";
import { type Order, type StoreConfig } from "./schema";
import { defaultStore } from "./seed";

const STORE_ID = "snn-digital";

function clone<T>(value: T): T {
  return structuredClone(value);
}

function parseStore(value: unknown): StoreConfig {
  return normalizeStore(value);
}

type Mutator = (config: StoreConfig) => StoreConfig | void;

class FileStore {
  private queue: Promise<unknown> = Promise.resolve();

  private filePath =
    process.env.STORE_FILE || path.join(process.cwd(), ".data", "store.json");

  private async ensure() {
    await mkdir(path.dirname(this.filePath), { recursive: true });
    try {
      const raw = await readFile(this.filePath, "utf8");
      return parseStore(JSON.parse(raw));
    } catch (error) {
      const missing =
        error &&
        typeof error === "object" &&
        "code" in error &&
        (error as { code?: string }).code === "ENOENT";
      if (!missing) throw error;
      const seeded = parseStore({
        ...clone(defaultStore),
        updatedAt: new Date().toISOString(),
      });
      await writeFile(this.filePath, JSON.stringify(seeded, null, 2), "utf8");
      return seeded;
    }
  }

  async getConfig() {
    return clone(await this.ensure());
  }

  async saveConfig(config: StoreConfig) {
    const next = parseStore({
      ...config,
      updatedAt: new Date().toISOString(),
    });
    await mkdir(path.dirname(this.filePath), { recursive: true });
    await writeFile(this.filePath, JSON.stringify(next, null, 2), "utf8");
    return clone(next);
  }

  /** One change at a time, so two requests cannot overwrite each other. */
  mutate(mutator: Mutator) {
    const run = this.queue.then(async () => {
      const config = await this.getConfig();
      return this.saveConfig(mutator(config) || config);
    });
    this.queue = run.catch(() => undefined);
    return run;
  }
}

function databaseUrl() {
  return (
    process.env.DATABASE_URL ||
    process.env.DATABASE_PRIVATE_URL ||
    process.env.POSTGRES_URL ||
    ""
  );
}

function needsSsl(connectionString: string) {
  return (
    connectionString.includes("sslmode=") ||
    connectionString.includes("ondigitalocean.com") ||
    process.env.NODE_ENV === "production"
  );
}

function stripSslQuery(connectionString: string) {
  try {
    const url = new URL(connectionString);
    ["sslmode", "sslcert", "sslkey", "sslrootcert"].forEach((key) => {
      url.searchParams.delete(key);
    });
    return url.toString();
  } catch {
    return connectionString
      .replace(/([?&])sslmode=[^&]*/gi, "$1")
      .replace(/[?&]$/, "")
      .replace("?&", "?");
  }
}

function sslConfig(connectionString: string) {
  if (!needsSsl(connectionString)) return undefined;
  const ca = process.env.DATABASE_CA_CERT || process.env.CA_CERT;
  if (ca) {
    return { rejectUnauthorized: true, ca };
  }
  return { rejectUnauthorized: false };
}

class PostgresStore {
  readonly pool: Pool;
  private ready: Promise<void>;

  constructor(connectionString: string) {
    this.pool = new Pool({
      connectionString: stripSslQuery(connectionString),
      ssl: sslConfig(connectionString),
      max: 5,
    });
    this.ready = this.init();
  }

  private async init() {
    // App Platform dev databases cannot create schemas. Use public.
    await this.pool.query(`
      CREATE TABLE IF NOT EXISTS snn_store (
        id text PRIMARY KEY,
        payload jsonb NOT NULL,
        updated_at timestamptz NOT NULL DEFAULT now()
      )
    `);
    const existing = await this.pool.query(
      "SELECT id FROM snn_store WHERE id = $1",
      [STORE_ID],
    );
    if (existing.rowCount === 0) {
      const seeded = parseStore({
        ...clone(defaultStore),
        updatedAt: new Date().toISOString(),
      });
      await this.pool.query(
        "INSERT INTO snn_store (id, payload, updated_at) VALUES ($1, $2::jsonb, now())",
        [STORE_ID, JSON.stringify(seeded)],
      );
    }
  }

  async getConfig() {
    await this.ready;
    const result = await this.pool.query(
      "SELECT payload FROM snn_store WHERE id = $1",
      [STORE_ID],
    );
    return parseStore(result.rows[0].payload);
  }

  /** Locks the store row so two requests cannot overwrite each other. */
  async mutate(mutator: Mutator) {
    await this.ready;
    const client = await this.pool.connect();
    try {
      await client.query("BEGIN");
      const result = await client.query(
        "SELECT payload FROM snn_store WHERE id = $1 FOR UPDATE",
        [STORE_ID],
      );
      const config = parseStore(result.rows[0].payload);
      const next = parseStore({
        ...(mutator(config) || config),
        updatedAt: new Date().toISOString(),
      });
      await client.query(
        "UPDATE snn_store SET payload = $2::jsonb, updated_at = now() WHERE id = $1",
        [STORE_ID, JSON.stringify(next)],
      );
      await client.query("COMMIT");
      return next;
    } catch (error) {
      await client.query("ROLLBACK").catch(() => undefined);
      throw error;
    } finally {
      client.release();
    }
  }
}

let fileStore: FileStore | null = null;
let postgresStore: PostgresStore | null = null;

function getStore() {
  const url = databaseUrl();
  if (url) {
    if (!postgresStore) postgresStore = new PostgresStore(url);
    return postgresStore;
  }
  if (!fileStore) fileStore = new FileStore();
  return fileStore;
}

/** Shared connection pool, or null when running on the local file store. */
export function getDatabasePool() {
  const store = getStore();
  return store instanceof PostgresStore ? store.pool : null;
}

export async function getStoreConfig() {
  return getStore().getConfig();
}

export async function mutateStore(mutator: Mutator) {
  return getStore().mutate(mutator);
}

export async function updateStoreOrder(orderId: string, patch: Partial<Order>) {
  return mutateStore((config) => {
    config.orders = config.orders.map((order) =>
      order.id === orderId ? { ...order, ...patch } : order,
    );
  });
}

export async function deleteStoreOrder(orderId: string) {
  return mutateStore((config) => {
    config.orders = config.orders.filter((order) => order.id !== orderId);
  });
}

export function storeDriver() {
  return databaseUrl() ? "postgres" : "file";
}
