import { fileURLToPath } from 'node:url';
import {
  createDatabase,
  DEFAULT_ACCOUNT_ID,
  DEFAULT_SHOP_NAME,
  withTransaction,
} from './database.js';

function daysAgoIso(daysAgo, hours = 10, minutes = 30) {
  const d = new Date();
  d.setDate(d.getDate() - daysAgo);
  d.setHours(hours, minutes, 0, 0);
  return d.toISOString();
}

export function seedDatabase(db, { reset = false } = {}) {
  return withTransaction(db, () => {
    const nowIso = new Date().toISOString();

    db.prepare(`
      INSERT OR IGNORE INTO accounts (id, shop_name, owner_name, is_demo, created_at)
      VALUES (?, ?, ?, 1, ?)
    `).run(DEFAULT_ACCOUNT_ID, DEFAULT_SHOP_NAME, 'Demo Shopkeeper', nowIso);

    if (reset) {
      db.prepare('DELETE FROM transactions WHERE account_id = ?').run(DEFAULT_ACCOUNT_ID);
      db.prepare('DELETE FROM customers WHERE account_id = ?').run(DEFAULT_ACCOUNT_ID);
    }

    const sampleCustomers = [
      { name: 'Ramesh', phone: '+91 98230 11201', created_at: daysAgoIso(20, 9, 0) },
      { name: 'Amit', phone: '+91 98230 11202', created_at: daysAgoIso(18, 10, 15) },
      { name: 'Suresh', phone: '+91 98230 11203', created_at: daysAgoIso(15, 11, 30) },
      { name: 'Rahul', phone: '+91 98230 11204', created_at: daysAgoIso(12, 14, 20) },
      { name: 'Priya', phone: '+91 98230 11205', created_at: daysAgoIso(10, 16, 45) },
    ];

    const insertCustomer = db.prepare(`
      INSERT OR IGNORE INTO customers (account_id, name, phone, created_at)
      VALUES (?, ?, ?, ?)
    `);

    for (const c of sampleCustomers) {
      insertCustomer.run(DEFAULT_ACCOUNT_ID, c.name, c.phone, c.created_at);
    }

    const customerRows = db
      .prepare('SELECT id, name FROM customers WHERE account_id = ?')
      .all(DEFAULT_ACCOUNT_ID);
    const customerMap = new Map(customerRows.map((c) => [c.name.toLowerCase(), c.id]));

    const sampleTransactions = [
      {
        request_id: 'seed-tx-001',
        customerName: 'Ramesh',
        type: 'credit_sale',
        amount: 850,
        description: 'Monthly groceries (rice, dal, cooking oil)',
        created_at: daysAgoIso(5, 10, 15),
      },
      {
        request_id: 'seed-tx-002',
        customerName: 'Ramesh',
        type: 'payment_received',
        amount: 350,
        description: 'Partial cash payment received',
        created_at: daysAgoIso(3, 18, 20),
      },
      {
        request_id: 'seed-tx-003',
        customerName: 'Amit',
        type: 'credit_sale',
        amount: 1200,
        description: 'Wheat flour 10kg and sugar 5kg on credit',
        created_at: daysAgoIso(4, 11, 40),
      },
      {
        request_id: 'seed-tx-004',
        customerName: 'Amit',
        type: 'payment_received',
        amount: 500,
        description: 'UPI payment received',
        created_at: daysAgoIso(2, 17, 10),
      },
      {
        request_id: 'seed-tx-005',
        customerName: 'Suresh',
        type: 'credit_sale',
        amount: 640,
        description: 'Tea powder, biscuits and household items',
        created_at: daysAgoIso(3, 9, 45),
      },
      {
        request_id: 'seed-tx-006',
        customerName: 'Rahul',
        type: 'credit_sale',
        amount: 1500,
        description: 'Festival dry fruits & ration on credit',
        created_at: daysAgoIso(2, 12, 30),
      },
      {
        request_id: 'seed-tx-007',
        customerName: 'Priya',
        type: 'credit_sale',
        amount: 420,
        description: 'Dairy, bread and spices on credit',
        created_at: daysAgoIso(1, 19, 15),
      },
      {
        request_id: 'seed-tx-008',
        customerName: 'Priya',
        type: 'payment_received',
        amount: 420,
        description: 'Full credit settled via cash',
        created_at: daysAgoIso(0, 9, 15),
      },
      {
        request_id: 'seed-tx-009',
        customerName: null,
        type: 'sale',
        amount: 320,
        description: 'Counter cash sales (morning)',
        created_at: daysAgoIso(0, 10, 5),
      },
      {
        request_id: 'seed-tx-010',
        customerName: null,
        type: 'expense',
        amount: 180,
        description: 'Milk crates & polybag restock',
        created_at: daysAgoIso(1, 8, 30),
      },
    ];

    const insertTx = db.prepare(`
      INSERT OR IGNORE INTO transactions (
        account_id, customer_id, type, amount, description, is_seeded, request_id, created_at
      )
      VALUES (?, ?, ?, ?, ?, 1, ?, ?)
    `);

    let insertedCount = 0;
    for (const tx of sampleTransactions) {
      const customerId = tx.customerName
        ? customerMap.get(tx.customerName.toLowerCase()) ?? null
        : null;
      const result = insertTx.run(
        DEFAULT_ACCOUNT_ID,
        customerId,
        tx.type,
        tx.amount,
        tx.description,
        tx.request_id,
        tx.created_at
      );
      insertedCount += Number(result.changes || 0);
    }

    return {
      customersCount: customerRows.length,
      insertedTransactions: insertedCount,
    };
  });
}

const isCli =
  process.argv[1] &&
  fileURLToPath(import.meta.url).toLowerCase() ===
    process.argv[1].toLowerCase();

if (isCli) {
  const reset = process.argv.includes('--reset');
  const db = createDatabase();
  const result = seedDatabase(db, { reset });
  console.log(
    `[BolBahi Seed] Done (reset=${reset}): ${result.customersCount} customers available, ${result.insertedTransactions} seeded transactions added.`
  );
  db.close();
}
