import Database from "better-sqlite3";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const dbPath = path.join(__dirname, "reality-gap.db");

const db = new Database(dbPath);

// Enable WAL mode for better concurrent read performance
db.pragma("journal_mode = WAL");

// Users table
db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    email TEXT NOT NULL UNIQUE,
    passwordHash TEXT NOT NULL,
    createdAt TEXT NOT NULL
  );
`);

// Expectations table
db.exec(`
  CREATE TABLE IF NOT EXISTS expectations (
    id TEXT PRIMARY KEY,
    title TEXT NOT NULL,
    expectedValue REAL NOT NULL,
    unit TEXT NOT NULL CHECK(unit IN ('days', 'hours', 'currency', 'score')),
    expectedDate TEXT NOT NULL,
    confidenceLevel INTEGER NOT NULL CHECK(confidenceLevel BETWEEN 1 AND 5),
    status TEXT NOT NULL DEFAULT 'ACTIVE' CHECK(status IN ('ACTIVE', 'COMPLETED')),
    actualValue REAL,
    accuracy REAL,
    createdAt TEXT NOT NULL,
    userId TEXT
  );
`);

// Migration: add userId column if it doesn't exist (for existing DBs)
try {
  db.exec(`ALTER TABLE expectations ADD COLUMN userId TEXT`);
} catch {
  // Column already exists — fine
}

export default db;
