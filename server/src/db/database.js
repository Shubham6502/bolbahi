import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { DatabaseSync } from 'node:sqlite';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export const DEFAULT_ACCOUNT_ID = 'demo-kirana-1';
export const DEFAULT_SHOP_NAME = 'My Kirana Store';

let dbInstance = null;

export function resolveDbPath() {
  if (process.env.DB_PATH) {
    return process.env.DB_PATH;
  }
  return path.resolve(__dirname, '../../data/bolbahi.db');
}

export function withTransaction(db, fn) {
  db.exec('BEGIN IMMEDIATE');
  try {
    const result = fn();
    db.exec('COMMIT');
    return result;
  } catch (error) {
    try {
      db.exec('ROLLBACK');
    } catch {
      // Ignore rollback errors if connection already rolled back
    }
    throw error;
  }
}

export function initSchema(db) {
  db.exec('PRAGMA foreign_keys = ON;');
  if (db.location && db.location() !== ':memory:') {
    db.exec('PRAGMA journal_mode = WAL;');
  }

  db.exec(`
    CREATE TABLE IF NOT EXISTS accounts (
      id TEXT PRIMARY KEY,
      shop_name TEXT NOT NULL,
      owner_name TEXT NOT NULL,
      is_demo INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS customers (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      account_id TEXT NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
      name TEXT NOT NULL,
      phone TEXT,
      created_at TEXT NOT NULL
    );

    CREATE UNIQUE INDEX IF NOT EXISTS idx_customers_account_name
      ON customers(account_id, lower(name));

    CREATE INDEX IF NOT EXISTS idx_customers_account_id
      ON customers(account_id);

    CREATE TABLE IF NOT EXISTS transactions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      account_id TEXT NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
      customer_id INTEGER REFERENCES customers(id) ON DELETE RESTRICT,
      type TEXT NOT NULL CHECK (type IN ('credit_sale', 'payment_received', 'expense', 'sale')),
      amount REAL NOT NULL CHECK (amount > 0),
      description TEXT NOT NULL,
      is_seeded INTEGER NOT NULL DEFAULT 0,
      request_id TEXT NOT NULL UNIQUE,
      created_at TEXT NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_transactions_account_created
      ON transactions(account_id, created_at DESC);

    CREATE INDEX IF NOT EXISTS idx_transactions_customer
      ON transactions(customer_id);

    CREATE INDEX IF NOT EXISTS idx_transactions_type
      ON transactions(type);

    CREATE UNIQUE INDEX IF NOT EXISTS idx_transactions_request_id
      ON transactions(request_id);
  `);

  const nowIso = new Date().toISOString();
  db.prepare(`
    INSERT OR IGNORE INTO accounts (id, shop_name, owner_name, is_demo, created_at)
    VALUES (?, ?, ?, 1, ?)
  `).run(DEFAULT_ACCOUNT_ID, DEFAULT_SHOP_NAME, 'Demo Shopkeeper', nowIso);
}

export function createDatabase(dbPath = resolveDbPath()) {
  if (dbPath !== ':memory:') {
    const dir = path.dirname(dbPath);
    fs.mkdirSync(dir, { recursive: true });
  }
  const db = new DatabaseSync(dbPath);
  initSchema(db);
  return db;
}

export function getDb() {
  if (!dbInstance) {
    dbInstance = createDatabase();
  }
  return dbInstance;
}

export function closeDb() {
  if (dbInstance) {
    dbInstance.close();
    dbInstance = null;
  }
}
