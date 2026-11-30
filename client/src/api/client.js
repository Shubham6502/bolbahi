const API_BASE = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/$/, '');

export class ApiError extends Error {
  constructor(message, status, data = null) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.data = data;
  }
}

async function request(path, options = {}) {
  const url = `${API_BASE}${path}`;
  let response;
  try {
    response = await fetch(url, {
      headers: {
        'Content-Type': 'application/json',
        ...(options.headers || {}),
      },
      ...options,
    });
  } catch {
    throw new ApiError(
      'Unable to reach the BolBahi backend server. Please check that the API server is running.',
      0
    );
  }

  let data = null;
  try {
    data = await response.json();
  } catch {
    data = null;
  }

  if (!response.ok) {
    throw new ApiError(
      data?.error || `Request failed with status ${response.status}`,
      response.status,
      data
    );
  }

  return data;
}

export const api = {
  getHealth: () => request('/api/health'),
  getDashboardSummary: () => request('/api/dashboard/summary'),
  getCustomers: () => request('/api/customers'),
  createCustomer: (payload) =>
    request('/api/customers', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  getCustomerLedger: (id) => request(`/api/customers/${id}/ledger`),
  getTransactions: (type = 'all') => {
    const query = type && type !== 'all' ? `?type=${encodeURIComponent(type)}` : '';
    return request(`/api/transactions${query}`);
  },
  parseTransaction: (transcript) =>
    request('/api/transactions/parse', {
      method: 'POST',
      body: JSON.stringify({ transcript }),
    }),
  createTransaction: (payload) =>
    request('/api/transactions', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
};
