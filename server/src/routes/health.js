import { Router } from 'express';

export function createHealthRouter(db) {
  const router = Router();

  router.get('/health', (_req, res) => {
    const check = db.prepare('SELECT 1 AS ok').get();
    res.json({
      status: 'ok',
      service: 'bolbahi-api',
      database: check?.ok === 1 ? 'connected' : 'error',
      timestamp: new Date().toISOString(),
    });
  });

  return router;
}
