import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Mic,
  IndianRupee,
  Wallet,
  ReceiptText,
  ArrowRight,
  AlertCircle,
  RefreshCw,
  Store,
} from 'lucide-react';
import { api } from '../api/client.js';
import {
  formatCurrency,
  formatDateTime,
  getGreeting,
  TRANSACTION_TYPE_META,
} from '../utils/format.js';
import { SeedBadge, TransactionTypeBadge } from '../components/StatusBadge.jsx';

export default function DashboardPage() {
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const loadSummary = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await api.getDashboardSummary();
      setSummary(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadSummary();
  }, [loadSummary]);

  return (
    <div className="space-y-6">
      {/* Greeting Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-xs font-semibold tracking-wider text-[#1E7A56] uppercase">
            {getGreeting()}
          </p>
          <h1 className="mt-0.5 flex items-center gap-2 text-2xl font-bold tracking-tight text-[#1A1D1A]">
            <Store className="h-6 w-6 text-[#134E3A]" />
            <span>{summary?.account?.shopName || 'My Kirana Store'}</span>
          </h1>
        </div>

        <button
          type="button"
          onClick={loadSummary}
          disabled={loading}
          className="inline-flex items-center gap-1.5 rounded-xl border border-[#E7E5DF] bg-white px-3.5 py-2 text-xs font-semibold text-[#4B524C] shadow-xs hover:bg-[#F3F2EC] disabled:opacity-50"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
          Refresh
        </button>
      </div>

      {/* Prominent Voice Recording Card */}
      <section className="rounded-3xl border border-[#134E3A]/15 bg-[#134E3A] p-6 text-white shadow-sm sm:p-7">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="max-w-lg">
            <span className="inline-flex items-center rounded-full bg-white/15 px-3 py-1 text-[11px] font-semibold tracking-wide text-[#CBEAD9] whitespace-nowrap">
              Voice Khata · मराठी / हिन्दी / English
            </span>
            <h2 className="mt-3 text-xl font-bold tracking-tight sm:text-2xl">
              Record a customer sale or credit in seconds
            </h2>
            <p className="mt-1.5 text-sm text-[#D8EDE2]">
              Say &ldquo;आज रमेशला ५०० रुपयांचा माल उधारीवर दिला&rdquo; or &ldquo;I gave Ramesh goods worth 500 rupees on credit today.&rdquo;
            </p>
          </div>

          <Link
            to="/voice"
            className="inline-flex shrink-0 items-center justify-center gap-3 rounded-2xl bg-white px-6 py-4 text-sm font-bold text-[#134E3A] shadow-md transition hover:bg-[#E6F4EE] active:scale-[0.99]"
          >
            <span className="flex h-10 w-10 items-center justify-center rounded-full bg-[#134E3A] text-white">
              <Mic className="h-5 w-5" />
            </span>
            <span>Start Voice Entry</span>
          </Link>
        </div>
      </section>

      {error && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-900">
          <div className="flex items-center gap-2.5">
            <AlertCircle className="h-5 w-5 shrink-0 text-rose-600" />
            <div>
              <p className="font-semibold">Unable to load dashboard metrics</p>
              <p className="text-xs text-rose-800">{error}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={loadSummary}
            className="rounded-xl border border-rose-300 bg-white px-3.5 py-1.5 text-xs font-semibold text-rose-800 hover:bg-rose-100"
          >
            Retry
          </button>
        </div>
      )}

      {/* KPI Metric Cards */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-[#E7E5DF] bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[#5C635D]">
              Today&apos;s Sales
            </span>
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#E6F4EE] text-[#134E3A]">
              <IndianRupee className="h-4 w-4" />
            </span>
          </div>
          <p className="mt-3 text-2xl font-bold text-[#1A1D1A]">
            {loading && !summary ? '—' : formatCurrency(summary?.todaySales)}
          </p>
          <p className="mt-1 text-xs text-[#6B726C]">
            Includes cash &amp; credit sales recorded today
          </p>
        </div>

        <div className="rounded-2xl border border-[#E7E5DF] bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[#5C635D]">
              Total Outstanding Credit
            </span>
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-amber-50 text-amber-700">
              <Wallet className="h-4 w-4" />
            </span>
          </div>
          <p className="mt-3 text-2xl font-bold text-[#134E3A]">
            {loading && !summary
              ? '—'
              : formatCurrency(summary?.totalOutstandingCredit)}
          </p>
          <p className="mt-1 text-xs text-[#6B726C]">
            Net receivable across all customers
          </p>
        </div>

        <div className="rounded-2xl border border-[#E7E5DF] bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[#5C635D]">
              Total Transactions
            </span>
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#F3F2EC] text-[#3E453F]">
              <ReceiptText className="h-4 w-4" />
            </span>
          </div>
          <p className="mt-3 text-2xl font-bold text-[#1A1D1A]">
            {loading && !summary ? '—' : summary?.totalTransactions ?? 0}
          </p>
          <p className="mt-1 text-xs text-[#6B726C]">
            Persisted in SQLite ledger
          </p>
        </div>
      </section>

      {/* Recent Activity */}
      <section className="rounded-2xl border border-[#E7E5DF] bg-white shadow-xs">
        <div className="flex items-center justify-between border-b border-[#EFECE4] px-5 py-4">
          <div>
            <h2 className="text-base font-bold text-[#1A1D1A]">
              Recent Activity
            </h2>
            <p className="text-xs text-[#5C635D]">
              Latest customer credit, payments, and sales
            </p>
          </div>
          <Link
            to="/transactions"
            className="inline-flex items-center gap-1 text-xs font-semibold text-[#134E3A] hover:underline"
          >
            View all
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        {loading && !summary ? (
          <div className="p-6 text-center text-sm text-[#5C635D]">
            Loading recent transactions...
          </div>
        ) : !summary?.recentTransactions?.length ? (
          <div className="p-8 text-center">
            <p className="text-sm font-medium text-[#4B524C]">
              No transactions recorded yet.
            </p>
            <Link
              to="/voice"
              className="mt-3 inline-flex items-center gap-1.5 rounded-xl bg-[#134E3A] px-4 py-2 text-xs font-semibold text-white"
            >
              <Mic className="h-3.5 w-3.5" />
              Record first transaction
            </Link>
          </div>
        ) : (
          <ul className="divide-y divide-[#EFECE4]">
            {summary.recentTransactions.map((tx) => {
              const typeMeta = TRANSACTION_TYPE_META[tx.type] || {};
              return (
                <li
                  key={tx.id}
                  className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5 hover:bg-[#FBFBF8]"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      {tx.customerId ? (
                        <Link
                          to={`/customers/${tx.customerId}`}
                          className="text-sm font-semibold text-[#1A1D1A] hover:text-[#134E3A] hover:underline"
                        >
                          {tx.customerName}
                        </Link>
                      ) : (
                        <span className="text-sm font-semibold text-[#4B524C]">
                          Store / Walk-in
                        </span>
                      )}
                      <TransactionTypeBadge type={tx.type} />
                      <SeedBadge isSeeded={tx.isSeeded} />
                    </div>
                    <p className="mt-0.5 truncate text-xs text-[#5C635D]">
                      {tx.description} · {formatDateTime(tx.createdAt)}
                    </p>
                  </div>

                  <div className="text-right">
                    <p
                      className={`text-sm font-bold ${
                        typeMeta.amountClass || 'text-[#1A1D1A]'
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
        )}
      </section>
    </div>
  );
}
