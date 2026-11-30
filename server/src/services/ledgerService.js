import crypto from 'node:crypto';
import { withTransaction } from '../db/database.js';
import { AppError } from '../middleware/errorHandler.js';

export const ALLOWED_TRANSACTION_TYPES = [
  'credit_sale',
  'payment_received',
  'expense',
  'sale',
];

function getTodayStartIso() {
  const start = new Date();
  start.setHours(0, 0, 0, 0);
  return start.toISOString();
}

function getLocalDateString(date = new Date()) {
  const yyyy = date.getFullYear();
  const mm = String(date.getMonth() + 1).padStart(2, '0');
  const dd = String(date.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

export function getAccountInfo(db, accountId) {
  return db
    .prepare('SELECT id, shop_name, owner_name, is_demo, created_at FROM accounts WHERE id = ?')
    .get(accountId);
}

export function listCustomersWithBalances(db, accountId) {
  const rows = db
    .prepare(`
      SELECT
        c.id,
        c.name,
        c.phone,
        c.created_at,
        COALESCE(SUM(CASE WHEN t.type = 'credit_sale' THEN t.amount ELSE 0 END), 0) AS total_credit_sales,
        COALESCE(SUM(CASE WHEN t.type = 'payment_received' THEN t.amount ELSE 0 END), 0) AS total_payments_received,
        COUNT(t.id) AS transaction_count
      FROM customers c
      LEFT JOIN transactions t
        ON t.customer_id = c.id AND t.account_id = c.account_id
      WHERE c.account_id = ?
      GROUP BY c.id
      ORDER BY (total_credit_sales - total_payments_received) DESC, c.name ASC
    `)
    .all(accountId);

  return rows.map((row) => ({
    id: row.id,
    name: row.name,
    phone: row.phone,
    created_at: row.created_at,
    totalCreditSales: Number(row.total_credit_sales),
    totalPaymentsReceived: Number(row.total_payments_received),
    outstandingBalance: Number(row.total_credit_sales) - Number(row.total_payments_received),
    transactionCount: Number(row.transaction_count),
  }));
}

export function createCustomer(db, accountId, { name, phone }) {
  const trimmedName = String(name || '').trim();
  if (!trimmedName || trimmedName.length < 2 || trimmedName.length > 60) {
    throw new AppError('Customer name must be between 2 and 60 characters.', 400);
  }

  const existing = db
    .prepare('SELECT id FROM customers WHERE account_id = ? AND lower(name) = lower(?)')
    .get(accountId, trimmedName);

  if (existing) {
    throw new AppError(`Customer "${trimmedName}" already exists.`, 409);
  }

  const nowIso = new Date().toISOString();
  const cleanPhone = phone ? String(phone).trim() : null;
  if (cleanPhone && cleanPhone.length > 24) {
    throw new AppError('Phone number must be 24 characters or fewer.', 400);
  }

  const result = db
    .prepare(
      'INSERT INTO customers (account_id, name, phone, created_at) VALUES (?, ?, ?, ?)'
    )
    .run(accountId, trimmedName, cleanPhone, nowIso);

  const created = db
    .prepare('SELECT id, name, phone, created_at FROM customers WHERE id = ? AND account_id = ?')
    .get(Number(result.lastInsertRowid), accountId);

  return {
    ...created,
    totalCreditSales: 0,
    totalPaymentsReceived: 0,
    outstandingBalance: 0,
    transactionCount: 0,
  };
}

export function getCustomerLedger(db, accountId, customerId) {
  const idNum = Number(customerId);
  if (!Number.isInteger(idNum) || idNum <= 0) {
    throw new AppError('Invalid customer ID.', 400);
  }

  const customer = db
    .prepare('SELECT id, name, phone, created_at FROM customers WHERE id = ? AND account_id = ?')
    .get(idNum, accountId);

  if (!customer) {
    throw new AppError('Customer not found for this business account.', 404);
  }

  const totals = db
    .prepare(`
      SELECT
        COALESCE(SUM(CASE WHEN type = 'credit_sale' THEN amount ELSE 0 END), 0) AS total_credit_sales,
        COALESCE(SUM(CASE WHEN type = 'payment_received' THEN amount ELSE 0 END), 0) AS total_payments_received
      FROM transactions
      WHERE account_id = ? AND customer_id = ?
    `)
    .get(accountId, idNum);

  const transactions = db
    .prepare(`
      SELECT
        t.id,
        t.customer_id,
        c.name AS customer_name,
        t.type,
        t.amount,
        t.description,
        t.is_seeded,
        t.request_id,
        t.created_at
      FROM transactions t
      JOIN customers c ON c.id = t.customer_id
      WHERE t.account_id = ? AND t.customer_id = ?
      ORDER BY t.created_at DESC, t.id DESC
    `)
    .all(accountId, idNum);

  const totalCreditSales = Number(totals.total_credit_sales);
  const totalPaymentsReceived = Number(totals.total_payments_received);

  return {
    customer,
    totalCreditSales,
    totalPaymentsReceived,
    outstandingBalance: totalCreditSales - totalPaymentsReceived,
    transactions: transactions.map(formatTransactionRow),
  };
}

function formatTransactionRow(row) {
  return {
    id: row.id,
    customerId: row.customer_id,
    customerName: row.customer_name || null,
    type: row.type,
    amount: Number(row.amount),
    description: row.description,
    isSeeded: Boolean(row.is_seeded),
    requestId: row.request_id,
    createdAt: row.created_at,
  };
}

export function listTransactions(db, accountId, { type, limit = 100 } = {}) {
  const safeLimit = Math.min(Math.max(Number(limit) || 100, 1), 500);
  const params = [accountId];
  let whereClause = 'WHERE t.account_id = ?';

  if (type && type !== 'all') {
    if (!ALLOWED_TRANSACTION_TYPES.includes(type)) {
      throw new AppError('Invalid transaction type filter.', 400);
    }
    whereClause += ' AND t.type = ?';
    params.push(type);
  }

  params.push(safeLimit);

  const rows = db
    .prepare(`
      SELECT
        t.id,
        t.customer_id,
        c.name AS customer_name,
        t.type,
        t.amount,
        t.description,
        t.is_seeded,
        t.request_id,
        t.created_at
      FROM transactions t
      LEFT JOIN customers c ON c.id = t.customer_id AND c.account_id = t.account_id
      ${whereClause}
      ORDER BY t.created_at DESC, t.id DESC
      LIMIT ?
    `)
    .all(...params);

  return rows.map(formatTransactionRow);
}

export function createTransaction(db, accountId, payload) {
  const {
    customerId,
    customerName,
    type,
    amount,
    description,
    requestId,
    transactionDate,
  } = payload || {};

  if (!type || !ALLOWED_TRANSACTION_TYPES.includes(type)) {
    throw new AppError(
      `Invalid transaction type. Allowed types: ${ALLOWED_TRANSACTION_TYPES.join(', ')}`,
      400
    );
  }

  const isValidAmountInput =
    typeof amount === 'number' ||
    (typeof amount === 'string' && amount.trim() !== '');
  const parsedAmount = isValidAmountInput ? Number(amount) : NaN;
  if (!Number.isFinite(parsedAmount) || parsedAmount <= 0 || parsedAmount > 10000000) {
    throw new AppError('Amount must be a positive number up to 1,00,00,000.', 400);
  }
  const normalizedAmount = Math.round(parsedAmount * 100) / 100;

  const trimmedRequestId = String(requestId || '').trim();
  if (!trimmedRequestId || trimmedRequestId.length > 128) {
    throw new AppError('requestId (idempotency key) is required and must be 128 characters or fewer.', 400);
  }

  const trimmedDescription =
    String(description || '').trim() ||
    (type === 'credit_sale'
      ? 'Goods sold on credit'
      : type === 'payment_received'
      ? 'Payment received'
      : type === 'expense'
      ? 'Shop expense'
      : 'Cash sale');

  if (trimmedDescription.length > 240) {
    throw new AppError('Description must be 240 characters or fewer.', 400);
  }

  return withTransaction(db, () => {
    // 1. Idempotency check to prevent duplicate submissions
    const existingTx = db
      .prepare(`
        SELECT
          t.id, t.customer_id, c.name AS customer_name, t.type, t.amount,
          t.description, t.is_seeded, t.request_id, t.created_at
        FROM transactions t
        LEFT JOIN customers c ON c.id = t.customer_id
        WHERE t.request_id = ?
      `)
      .get(trimmedRequestId);

    if (existingTx) {
      const err = new AppError(
        'Duplicate transaction prevented: this request has already been recorded.',
        409,
        { transaction: formatTransactionRow(existingTx) }
      );
      err.code = 'DUPLICATE_TRANSACTION';
      throw err;
    }

    // 2. Validate customer ownership within active account
    let resolvedCustomer = null;
    if (customerId !== undefined && customerId !== null && customerId !== '') {
      const idNum = Number(customerId);
      if (!Number.isInteger(idNum) || idNum <= 0) {
        throw new AppError('Invalid customer ID.', 400);
      }
      resolvedCustomer = db
        .prepare('SELECT id, name FROM customers WHERE id = ? AND account_id = ?')
        .get(idNum, accountId);
      if (!resolvedCustomer) {
        throw new AppError('Unknown customer for this business account.', 404);
      }
    } else if (customerName && String(customerName).trim()) {
      const cleanName = String(customerName).trim();
      resolvedCustomer = db
        .prepare('SELECT id, name FROM customers WHERE account_id = ? AND lower(name) = lower(?)')
        .get(accountId, cleanName);
      if (!resolvedCustomer) {
        throw new AppError(
          `Unknown customer "${cleanName}". Please select an existing customer or add them first.`,
          404
        );
      }
    }

    const requiresCustomer = type === 'credit_sale' || type === 'payment_received';
    if (requiresCustomer && !resolvedCustomer) {
      throw new AppError(
        `A valid customer is required for ${type.replace('_', ' ')} transactions.`,
        400
      );
    }

    let createdAtIso = new Date().toISOString();
    if (transactionDate !== undefined && transactionDate !== null && String(transactionDate).trim() !== '') {
      const dateStr = String(transactionDate).trim();
      if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
        throw new AppError('Invalid transactionDate. Expected YYYY-MM-DD.', 400);
      }
      const parsedDate = new Date(`${dateStr}T12:00:00.000Z`);
      if (Number.isNaN(parsedDate.getTime()) || parsedDate.toISOString().slice(0, 10) !== dateStr) {
        throw new AppError('Invalid calendar date in transactionDate.', 400);
      }
      const todayLocalStr = getLocalDateString();
      if (dateStr !== todayLocalStr) {
        createdAtIso = parsedDate.toISOString();
      }
    }

    const insertResult = db
      .prepare(`
        INSERT INTO transactions (
          account_id, customer_id, type, amount, description, is_seeded, request_id, created_at
        )
        VALUES (?, ?, ?, ?, ?, 0, ?, ?)
      `)
      .run(
        accountId,
        resolvedCustomer ? resolvedCustomer.id : null,
        type,
        normalizedAmount,
        trimmedDescription,
        trimmedRequestId,
        createdAtIso
      );

    const saved = db
      .prepare(`
        SELECT
          t.id, t.customer_id, c.name AS customer_name, t.type, t.amount,
          t.description, t.is_seeded, t.request_id, t.created_at
        FROM transactions t
        LEFT JOIN customers c ON c.id = t.customer_id
        WHERE t.id = ? AND t.account_id = ?
      `)
      .get(Number(insertResult.lastInsertRowid), accountId);

    let updatedLedger = null;
    if (resolvedCustomer) {
      const totals = db
        .prepare(`
          SELECT
            COALESCE(SUM(CASE WHEN type = 'credit_sale' THEN amount ELSE 0 END), 0) AS total_credit_sales,
            COALESCE(SUM(CASE WHEN type = 'payment_received' THEN amount ELSE 0 END), 0) AS total_payments_received
          FROM transactions
          WHERE account_id = ? AND customer_id = ?
        `)
        .get(accountId, resolvedCustomer.id);

      const totalCreditSales = Number(totals.total_credit_sales);
      const totalPaymentsReceived = Number(totals.total_payments_received);
      updatedLedger = {
        customerId: resolvedCustomer.id,
        customerName: resolvedCustomer.name,
        totalCreditSales,
        totalPaymentsReceived,
        outstandingBalance: totalCreditSales - totalPaymentsReceived,
      };
    }

    return {
      transaction: formatTransactionRow(saved),
      ledger: updatedLedger,
    };
  });
}

export function getDashboardSummary(db, accountId) {
  const account = getAccountInfo(db, accountId);
  const todayStartIso = getTodayStartIso();

  const todayStats = db
    .prepare(`
      SELECT
        COALESCE(SUM(CASE WHEN type IN ('sale', 'credit_sale') THEN amount ELSE 0 END), 0) AS today_sales,
        COALESCE(SUM(CASE WHEN type = 'credit_sale' THEN amount ELSE 0 END), 0) AS today_credit_sales,
        COALESCE(SUM(CASE WHEN type = 'payment_received' THEN amount ELSE 0 END), 0) AS today_payments_received
      FROM transactions
      WHERE account_id = ? AND created_at >= ?
    `)
    .get(accountId, todayStartIso);

  const overallStats = db
    .prepare(`
      SELECT
        COALESCE(SUM(CASE WHEN type = 'credit_sale' THEN amount ELSE 0 END), 0) AS total_credit_sales,
        COALESCE(SUM(CASE WHEN type = 'payment_received' THEN amount ELSE 0 END), 0) AS total_payments_received,
        COUNT(id) AS total_transactions
      FROM transactions
      WHERE account_id = ?
    `)
    .get(accountId);

  const recentTransactions = listTransactions(db, accountId, { limit: 6 });

  const totalCredit = Number(overallStats.total_credit_sales);
  const totalPayments = Number(overallStats.total_payments_received);

  return {
    account: {
      id: account?.id || accountId,
      shopName: account?.shop_name || 'My Kirana Store',
      ownerName: account?.owner_name || 'Demo Shopkeeper',
      isDemo: Boolean(account?.is_demo ?? 1),
    },
    todaySales: Number(todayStats.today_sales),
    todayCreditSales: Number(todayStats.today_credit_sales),
    todayPaymentsReceived: Number(todayStats.today_payments_received),
    totalOutstandingCredit: totalCredit - totalPayments,
    totalTransactions: Number(overallStats.total_transactions),
    recentTransactions,
  };
}

export function generateRequestId() {
  return crypto.randomUUID();
}
