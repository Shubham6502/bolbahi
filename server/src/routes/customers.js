import { Router } from 'express';
import {
  createCustomer,
  getCustomerLedger,
  listCustomersWithBalances,
} from '../services/ledgerService.js';

export function createCustomersRouter(db) {
  const router = Router();

  router.get('/', (req, res, next) => {
    try {
      const customers = listCustomersWithBalances(db, req.accountId);
      res.json({ customers });
    } catch (err) {
      next(err);
    }
  });

  router.post('/', (req, res, next) => {
    try {
      const customer = createCustomer(db, req.accountId, req.body || {});
      res.status(201).json({ customer });
    } catch (err) {
      next(err);
    }
  });

  router.get('/:id/ledger', (req, res, next) => {
    try {
      const ledger = getCustomerLedger(db, req.accountId, req.params.id);
      res.json(ledger);
    } catch (err) {
      next(err);
    }
  });

  return router;
}
