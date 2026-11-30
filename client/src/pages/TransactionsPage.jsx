import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertCircle, Filter, Mic } from 'lucide-react';
import { api } from '../api/client.js';
import {
  formatCurrency,
  formatDateTime,
  TRANSACTION_TYPE_META,
} from '../utils/format.js';
import { SeedBadge, TransactionTypeBadge } from '../components/StatusBadge.jsx';

const FILTERS = [
  { value: 'all', label: 'All Types' },
  { value: 'credit_sale', label: 'Credit Sales' },
  { value: 'payment_received', label: 'Payments Received' },
  { value: 'sale', label: 'Cash Sales' },
  { value: 'expense', label: 'Expenses' },
];

export default function TransactionsPage() {
  const [filterType, setFilterType] = useState('all');
  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const loadTransactions = useCallback(async (type) => {
    setLoading(true);
    setError(null);
    try {
      const data = await api.getTransactions(type);
      setTransactions(data.transactions || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadTransactions(filterType);
  }, [filterType, loadTransactions]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#1A1D1A]">
            Transactions
          </h1>
          <p className="mt-1 text-sm text-[#5C635D]">
            Complete ledger log across all customers and store entries.
          </p>
        </div>

        <Link
          to="/voice"
          className="inline-flex items-center gap-2 rounded-xl bg-[#134E3A] px-4 py-2.5 text-xs font-semibold text-white shadow-xs hover:bg-[#0F3D2E]"
        >
          <Mic className="h-4 w-4" />
          New Voice Entry
        </Link>
      </div>

      {/* Filter Pills */}
      <div className="flex flex-wrap items-center gap-2">
        <span className="inline-flex shrink-0 items-center gap-1.5 text-xs font-semibold text-[#5C635D] mr-1">
          <Filter className="h-3.5 w-3.5" />
          Filter:
        </span>
        {FILTERS.map((f) => (
          <button
            key={f.value}
            type="button"
            onClick={() => setFilterType(f.value)}
            className={`whitespace-nowrap rounded-full border px-3.5 py-1.5 text-xs font-semibold transition ${
              filterType === f.value
                ? 'border-[#134E3A] bg-[#134E3A] text-white'
                : 'border-[#E7E5DF] bg-white text-[#4B524C] hover:bg-[#F3F2EC]'
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>

      {error && (
        <div className="flex items-center justify-between gap-3 rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800">
          <div className="flex items-center gap-2">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
          <button
            type="button"
            onClick={() => loadTransactions(filterType)}
            className="rounded-lg border border-rose-300 bg-white px-3 py-1 text-xs font-semibold"
          >
            Retry
          </button>
        </div>
      )}

      {/* Transactions Responsive List (< lg) + Table (>= lg) */}
      <div className="overflow-hidden rounded-2xl border border-[#E7E5DF] bg-white shadow-xs">
        {loading ? (
          <div className="p-8 text-center text-sm text-[#5C635D]">
            Loading transactions...
          </div>
        ) : transactions.length === 0 ? (
          <div className="p-8 text-center text-sm text-[#5C635D]">
            No transactions found for this filter.
          </div>
        ) : (
          <>
            <ul className="divide-y divide-[#EFECE4] lg:hidden">
              {transactions.map((tx) => {
                const meta = TRANSACTION_TYPE_META[tx.type] || {};
                return (
                  <li key={tx.id} className="p-4 hover:bg-[#FBFBF8]">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-1.5">
                          {tx.customerId ? (
                            <Link
                              to={`/customers/${tx.customerId}`}
                              className="text-sm font-bold text-[#1A1D1A] hover:text-[#134E3A] hover:underline"
                            >
                              {tx.customerName}
                            </Link>
                          ) : (
                            <span className="text-sm font-bold text-[#5C635D]">
                              Store / Walk-in
                            </span>
                          )}
                          <TransactionTypeBadge type={tx.type} />
                        </div>
                        <p className="mt-1 text-xs text-[#4B524C]">
                          {tx.description}
                        </p>
                        <div className="mt-1.5 flex flex-wrap items-center gap-2 text-[11px] text-[#6B726C]">
                          <span>{formatDateTime(tx.createdAt)}</span>
                          <SeedBadge isSeeded={tx.isSeeded} />
                        </div>
                      </div>
                      <p
                        className={`shrink-0 text-base font-bold whitespace-nowrap ${
                          meta.amountClass || 'text-[#1A1D1A]'
                        }`}
                      >
                        {tx.type === 'payment_received' ? '+' : ''}
                        {formatCurrency(tx.amount)}
                      </p>
                    </div>
                  </li>
                );
              })}
            </ul>

            <div className="hidden overflow-x-auto lg:block">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-[#EFECE4] bg-[#FBFBF8] text-xs font-semibold text-[#5C635D]">
                  <tr>
                    <th className="px-5 py-3.5">Customer</th>
                    <th className="px-4 py-3.5">Type</th>
                    <th className="px-4 py-3.5">Description</th>
                    <th className="px-4 py-3.5">Date</th>
                    <th className="px-4 py-3.5">Status</th>
                    <th className="px-5 py-3.5 text-right">Amount</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EFECE4]">
                  {transactions.map((tx) => {
                    const meta = TRANSACTION_TYPE_META[tx.type] || {};
                    return (
                      <tr key={tx.id} className="hover:bg-[#FBFBF8]">
                        <td className="px-5 py-3.5 font-semibold text-[#1A1D1A]">
                          {tx.customerId ? (
                            <Link
                              to={`/customers/${tx.customerId}`}
                              className="hover:text-[#134E3A] hover:underline"
                            >
                              {tx.customerName}
                            </Link>
                          ) : (
                            <span className="text-[#5C635D]">Store / Walk-in</span>
                          )}
                        </td>
                        <td className="px-4 py-3.5">
                          <TransactionTypeBadge type={tx.type} />
                        </td>
                        <td className="px-4 py-3.5 text-xs text-[#4B524C] max-w-xs truncate">
                          {tx.description}
                        </td>
                        <td className="px-4 py-3.5 text-xs text-[#5C635D] whitespace-nowrap">
                          {formatDateTime(tx.createdAt)}
                        </td>
                        <td className="px-4 py-3.5">
                          <div className="flex items-center gap-1.5">
                            <span className="inline-flex items-center rounded-full bg-[#E6F4EE] px-2 py-0.5 text-[11px] font-medium text-[#134E3A]">
                              Confirmed
                            </span>
                            <SeedBadge isSeeded={tx.isSeeded} />
                          </div>
                        </td>
                        <td
                          className={`px-5 py-3.5 text-right font-bold whitespace-nowrap ${
                            meta.amountClass || 'text-[#1A1D1A]'
                          }`}
                        >
                          {tx.type === 'payment_received' ? '+' : ''}
                          {formatCurrency(tx.amount)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
