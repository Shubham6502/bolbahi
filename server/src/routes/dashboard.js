import { Router } from 'express';
import { getDashboardSummary } from '../services/ledgerService.js';

export function createDashboardRouter(db) {
  const router = Router();

  router.get('/summary', (req, res, next) => {
    try {
      const summary = getDashboardSummary(db, req.accountId);
      res.json(summary);
    } catch (err) {
      next(err);
    }
  });

  return router;
}
