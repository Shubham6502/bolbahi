import express from 'express';
import cors from 'cors';
import { accountContext } from './middleware/accountContext.js';
import { errorHandler, notFoundHandler } from './middleware/errorHandler.js';
import { createHealthRouter } from './routes/health.js';
import { createCustomersRouter } from './routes/customers.js';
import { createTransactionsRouter } from './routes/transactions.js';
import { createDashboardRouter } from './routes/dashboard.js';

export function createApp(db) {
  const app = express();

  const allowedOrigins = process.env.CORS_ORIGIN
    ? process.env.CORS_ORIGIN.split(',').map((s) => s.trim()).filter(Boolean)
    : [
        'http://localhost:5173',
        'http://127.0.0.1:5173',
        'http://localhost:4173',
        'http://127.0.0.1:4173',
      ];

  app.use(
    cors({
      origin(origin, callback) {
        if (!origin || allowedOrigins.includes('*') || allowedOrigins.includes(origin)) {
          return callback(null, true);
        }
        return callback(null, false);
      },
    })
  );
  app.use(express.json({ limit: '1mb' }));

  app.use('/api', createHealthRouter(db));
  app.use('/api', accountContext);
  app.use('/api/customers', createCustomersRouter(db));
  app.use('/api/transactions', createTransactionsRouter(db));
  app.use('/api/dashboard', createDashboardRouter(db));

  app.use('/api', notFoundHandler);
  app.use(errorHandler);

  return app;
}
