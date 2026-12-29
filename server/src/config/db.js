import pg from "pg";
import "dotenv/config";
import { readFileSync } from "node:fs";

const { Pool } = pg;

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,

  ssl: {
    rejectUnauthorized: true,
    ca: readFileSync(process.env.DATABASE_CA, "utf8"),
  },

  connectionTimeoutMillis: 10000,
});

export default pool;