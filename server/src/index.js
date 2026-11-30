import { createDatabase, DEFAULT_ACCOUNT_ID } from './db/database.js';
import { seedDatabase } from './db/seed.js';
import { createApp } from './app.js';

const PORT = Number(process.env.PORT) || 5000;

const db = createDatabase();

if (process.env.SKIP_AUTO_SEED !== 'true') {
  const row = db
    .prepare('SELECT COUNT(*) AS count FROM customers WHERE account_id = ?')
    .get(DEFAULT_ACCOUNT_ID);
  if (!row || Number(row.count) === 0) {
    const seeded = seedDatabase(db);
    console.log(
      `[BolBahi] Auto-seeded demo database (${seeded.customersCount} customers, ${seeded.insertedTransactions} transactions).`
    );
  }
}

const app = createApp(db);

const server = app.listen(PORT, () => {
  console.log(`[BolBahi API] Listening on http://localhost:${PORT}`);
});

function shutdown() {
  server.close(() => {
    db.close();
    process.exit(0);
  });
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
