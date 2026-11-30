import { Router } from 'express';
import {
  createTransaction,
  listCustomersWithBalances,
  listTransactions,
} from '../services/ledgerService.js';
import { parseTransactionSpeech } from '../services/transactionParser.js';

export function createTransactionsRouter(db) {
  const router = Router();

  router.get('/', (req, res, next) => {
    try {
      const { type, limit } = req.query;
      const transactions = listTransactions(db, req.accountId, { type, limit });
      res.json({ transactions });
    } catch (err) {
      next(err);
    }
  });

  router.post('/parse', (req, res, next) => {
    try {
      const { transcript } = req.body || {};
      const customers = listCustomersWithBalances(db, req.accountId);
      const parsed = parseTransactionSpeech(transcript, customers);
      res.json({ parsed });
    } catch (err) {
      next(err);
    }
  });

  router.post('/', (req, res, next) => {
    try {
      const result = createTransaction(db, req.accountId, req.body || {});
      res.status(201).json({
        message: 'Transaction successfully recorded.',
        ...result,
      });
    } catch (err) {
      next(err);
    }
  });

  return router;
}
