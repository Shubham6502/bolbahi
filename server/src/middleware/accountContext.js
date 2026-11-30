import { DEFAULT_ACCOUNT_ID } from '../db/database.js';

/**
 * Resolves the active business account for the request.
 * In demo mode (no auth token), pins strictly to the labelled demo account
 * and never exposes records belonging to any other account_id.
 */
export function accountContext(req, _res, next) {
  const headerAccount = req.header('x-account-id');
  // Demo mode only permits the demo account unless explicit multi-tenant auth is added.
  if (headerAccount && headerAccount !== DEFAULT_ACCOUNT_ID) {
    const err = new Error('Unauthorized account access');
    err.statusCode = 403;
    return next(err);
  }
  req.accountId = DEFAULT_ACCOUNT_ID;
  req.isDemoAccount = true;
  return next();
}
