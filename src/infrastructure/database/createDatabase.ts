import fs from "node:fs";
import { PGlite } from "@electric-sql/pglite";
import { Kysely, PGliteDialect, PostgresDialect } from "kysely";
import { Pool } from "pg";
import type { Database } from "./schema.js";

export type DatabaseConnection = {
  db: Kysely<Database>;
  destroy: () => Promise<void>;
};

type DatabaseConfig = {
  environment: "development" | "production";
  connectionString?: string;
};

export async function createDatabase(config: DatabaseConfig): Promise<DatabaseConnection> {
  if (config.environment === "development") {
    return await createPGliteDatabase();
  }

  if (!config.connectionString) {
    throw new Error("Database connection string is required.");
  }

  return createPostgreSQLDatabase(config.connectionString);
}

function createPostgreSQLDatabase(connectionString: string): DatabaseConnection {
  const pool = new Pool({
    connectionString,
    ssl: {
      ca: fs.readFileSync("./certificates/prod-ca-2021.crt", "utf8"),
      rejectUnauthorized: true,
    },
  });

  const db = new Kysely<Database>({
    dialect: new PostgresDialect({ pool }),
  });

  return {
    db,
    destroy: () => db.destroy(),
  };
}

async function createPGliteDatabase(): Promise<DatabaseConnection> {
  const pglite = new PGlite("./data/database");

  await pglite.waitReady;

  const db = new Kysely<Database>({
    dialect: new PGliteDialect({
      pglite,
    }),
  });

  return {
    db,
    destroy: () => pglite.close(),
  };
}
