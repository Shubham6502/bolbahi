import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { EventEmitter } from 'node:events';
import { PassThrough } from 'node:stream';
import { createDatabase } from '../src/db/database.js';
import { seedDatabase } from '../src/db/seed.js';
import { createApp } from '../src/app.js';

function requestApp(app, { method = 'GET', url, body = null, headers = {} }) {
  return new Promise((resolve, reject) => {
    const req = new PassThrough();
    req.method = method;
    req.url = url;
    req.originalUrl = url;
    req.headers = Object.fromEntries(
      Object.entries(headers).map(([k, v]) => [k.toLowerCase(), v])
    );
    const payload = body !== null ? Buffer.from(JSON.stringify(body), 'utf8') : null;
    if (payload) {
      req.headers['content-type'] = req.headers['content-type'] || 'application/json';
      req.headers['content-length'] = String(payload.length);
    }
    req.socket = { remoteAddress: '127.0.0.1' };
    req.connection = req.socket;

    let responseStatus = 200;
    const responseHeaders = {};
    const chunks = [];

    const res = new EventEmitter();
    res.statusCode = 200;
    res.locals = {};
    res.setHeader = (name, value) => {
      responseHeaders[name.toLowerCase()] = value;
    };
    res.getHeader = (name) => responseHeaders[name.toLowerCase()];
    res.removeHeader = (name) => {
      delete responseHeaders[name.toLowerCase()];
    };
    res.writeHead = (status, hdrs = {}) => {
      responseStatus = status;
      res.statusCode = status;
      for (const [k, v] of Object.entries(hdrs)) {
        res.setHeader(k, v);
      }
      return res;
    };
    res.write = (chunk) => {
      chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(String(chunk)));
      return true;
    };
    res.end = (chunk) => {
      if (chunk) {
        chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(String(chunk)));
      }
      const raw = Buffer.concat(chunks).toString('utf8');
      let json = null;
      try {
        json = raw ? JSON.parse(raw) : null;
      } catch {
        json = raw;
      }
      resolve({ status: res.statusCode || responseStatus, body: json, headers: responseHeaders });
    };

    app(req, res, (err) => {
      if (err) reject(err);
    });

    process.nextTick(() => {
      if (payload) {
        req.push(payload);
      }
      req.push(null);
    });
  });
}

test('API full flow: summary, create transaction, duplicate prevention, ledger update, validation, and persistence', async () => {
  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'bolbahi-test-'));
  const dbPath = path.join(tempDir, 'test.db');

  let db = createDatabase(dbPath);
  seedDatabase(db);
  let app = createApp(db);

  try {
    // 1. Health check
    const healthRes = await requestApp(app, { url: '/api/health' });
    assert.equal(healthRes.status, 200);
    assert.equal(healthRes.body.status, 'ok');
    assert.equal(healthRes.body.database, 'connected');

    // 2. Customers & Ramesh initial ledger (850 credit - 350 payment = 500 outstanding)
    const customersRes = await requestApp(app, { url: '/api/customers' });
    assert.equal(customersRes.status, 200);
    const ramesh = customersRes.body.customers.find((c) => c.name === 'Ramesh');
    assert.ok(ramesh);
    assert.equal(ramesh.outstandingBalance, 500);

    // 3. Create a ₹500 credit sale for Ramesh
    const requestId = 'test-req-ramesh-500';
    const createRes = await requestApp(app, {
      method: 'POST',
      url: '/api/transactions',
      body: {
        customerId: ramesh.id,
        type: 'credit_sale',
        amount: 500,
        description: 'Goods sold on credit',
        requestId,
      },
    });
    assert.equal(createRes.status, 201);
    assert.equal(createRes.body.transaction.amount, 500);
    assert.equal(createRes.body.transaction.isSeeded, false);
    assert.equal(createRes.body.ledger.outstandingBalance, 1000);

    // 4. Duplicate submission with same requestId must fail with 409 and NOT create duplicate
    const dupRes = await requestApp(app, {
      method: 'POST',
      url: '/api/transactions',
      body: {
        customerId: ramesh.id,
        type: 'credit_sale',
        amount: 500,
        description: 'Goods sold on credit',
        requestId,
      },
    });
    assert.equal(dupRes.status, 409);

    // 5. Validation: invalid amount, boolean amount, and invalid calendar date
    const badAmountRes = await requestApp(app, {
      method: 'POST',
      url: '/api/transactions',
      body: {
        customerId: ramesh.id,
        type: 'credit_sale',
        amount: -100,
        requestId: 'test-req-bad-amount',
      },
    });
    assert.equal(badAmountRes.status, 400);

    const boolAmountRes = await requestApp(app, {
      method: 'POST',
      url: '/api/transactions',
      body: {
        type: 'sale',
        amount: true,
        requestId: 'test-req-bool-amount',
      },
    });
    assert.equal(boolAmountRes.status, 400);

    const badDateRes = await requestApp(app, {
      method: 'POST',
      url: '/api/transactions',
      body: {
        type: 'sale',
        amount: 100,
        transactionDate: '2026-02-30',
        requestId: 'test-req-bad-date',
      },
    });
    assert.equal(badDateRes.status, 400);

    // 6. Validation: unknown customer
    const badCustomerRes = await requestApp(app, {
      method: 'POST',
      url: '/api/transactions',
      body: {
        customerId: 99999,
        type: 'credit_sale',
        amount: 250,
        requestId: 'test-req-bad-cust',
      },
    });
    assert.equal(badCustomerRes.status, 404);

    // 7. Account isolation check
    const unauthRes = await requestApp(app, {
      url: '/api/customers',
      headers: { 'x-account-id': 'other-account' },
    });
    assert.equal(unauthRes.status, 403);

    // 8. Dashboard summary reflects new transaction
    const summaryRes = await requestApp(app, { url: '/api/dashboard/summary' });
    assert.equal(summaryRes.status, 200);
    assert.equal(summaryRes.body.account.shopName, 'My Kirana Store');
    assert.ok(summaryRes.body.totalTransactions >= 11);
  } finally {
    db.close();
  }

  // 9. Restart simulation: reopen SQLite file and verify Ramesh's ₹1000 balance persisted
  db = createDatabase(dbPath);
  app = createApp(db);
  try {
    const ledgerRes = await requestApp(app, { url: '/api/customers/1/ledger' });
    assert.equal(ledgerRes.status, 200);
    assert.equal(ledgerRes.body.customer.name, 'Ramesh');
    assert.equal(ledgerRes.body.totalCreditSales, 1350);
    assert.equal(ledgerRes.body.totalPaymentsReceived, 350);
    assert.equal(ledgerRes.body.outstandingBalance, 1000);
  } finally {
    db.close();
    fs.rmSync(tempDir, { recursive: true, force: true });
  }
});
