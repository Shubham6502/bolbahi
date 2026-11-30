import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Mic,
  Phone,
  AlertCircle,
  TrendingUp,
  TrendingDown,
  Wallet,
} from 'lucide-react';
import { api } from '../api/client.js';
import {
  formatCurrency,
  formatDateTime,
  TRANSACTION_TYPE_META,
} from '../utils/format.js';
import { SeedBadge, TransactionTypeBadge } from '../components/StatusBadge.jsx';

export default function CustomerLedgerPage() {
  const { id } = useParams();
  const [ledger, setLedger] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const loadLedger = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await api.getCustomerLedger(id);
      setLedger(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadLedger();
  }, [loadLedger]);

  if (loading) {
    return (
      <div className="rounded-2xl border border-[#E7E5DF] bg-white p-8 text-center text-sm text-[#5C635D]">
        Loading customer ledger...
      </div>
    );
  }

  if (error) {
    return (
      <div className="space-y-4">
        <Link
          to="/customers"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#134E3A] hover:underline"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Customers
        </Link>
        <div className="flex items-center justify-between gap-3 rounded-2xl border border-rose-200 bg-rose-50 p-5 text-sm text-rose-800">
          <div className="flex items-center gap-2.5">
            <AlertCircle className="h-5 w-5 shrink-0" />
            <span>{error}</span>
          </div>
          <button
            type="button"
            onClick={loadLedger}
            className="rounded-lg border border-rose-300 bg-white px-3 py-1.5 text-xs font-semibold"
          >
            Retry
          </button>
        </div>
      </div>
    );
  }

  const { customer, totalCreditSales, totalPaymentsReceived, outstandingBalance, transactions } =
    ledger;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <Link
            to="/customers"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#134E3A] hover:underline"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            All Customers
          </Link>
          <h1 className="mt-2 text-2xl font-bold tracking-tight text-[#1A1D1A]">
            {customer.name}&apos;s Ledger
          </h1>
          {customer.phone && (
            <p className="mt-1 flex items-center gap-1.5 text-xs text-[#5C635D]">
              <Phone className="h-3.5 w-3.5" />
              <span>{customer.phone}</span>
            </p>
          )}
        </div>

        <Link
          to={`/voice?customer=${encodeURIComponent(customer.name)}`}
          className="inline-flex items-center gap-2 rounded-xl bg-[#134E3A] px-4 py-2.5 text-xs font-semibold text-white shadow-xs hover:bg-[#0F3D2E]"
        >
          <Mic className="h-4 w-4" />
          Record Entry for {customer.name}
        </Link>
      </div>

      {/* Balance Summary Cards */}
      <section className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4">
        <div className="rounded-2xl border border-[#E7E5DF] bg-white p-4 shadow-xs sm:p-5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-[#5C635D]">
              Total Credit Sales
            </span>
            <TrendingUp className="h-4 w-4 shrink-0 text-amber-600" />
          </div>
          <p className="mt-2 text-xl font-bold text-[#1A1D1A] sm:mt-2.5 sm:text-2xl">
            {formatCurrency(totalCreditSales)}
          </p>
        </div>

        <div className="rounded-2xl border border-[#CBEAD9] bg-[#E6F4EE]/50 p-4 shadow-xs sm:p-5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-[#134E3A]">
              Payments Received
            </span>
            <TrendingDown className="h-4 w-4 shrink-0 text-[#157347]" />
          </div>
          <p className="mt-2 text-xl font-bold text-[#157347] sm:mt-2.5 sm:text-2xl">
            {formatCurrency(totalPaymentsReceived)}
          </p>
        </div>

        <div className="col-span-2 rounded-2xl border border-[#E7E5DF] bg-white p-4 shadow-xs sm:col-span-1 sm:p-5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-[#5C635D]">
              Outstanding Balance
            </span>
            <Wallet className="h-4 w-4 shrink-0 text-[#134E3A]" />
          </div>
          <p
            className={`mt-2 text-2xl font-bold sm:mt-2.5 ${
              outstandingBalance > 0 ? 'text-amber-700' : 'text-[#157347]'
            }`}
          >
            {formatCurrency(outstandingBalance)}
          </p>
          <p className="mt-1 text-[11px] text-[#6B726C]">
            Credit Sales minus Payments Received
          </p>
        </div>
      </section>

      {/* Transaction History */}
      <section className="rounded-2xl border border-[#E7E5DF] bg-white shadow-xs">
        <div className="border-b border-[#EFECE4] px-5 py-4">
          <h2 className="text-base font-bold text-[#1A1D1A]">
            Transaction History ({transactions.length})
          </h2>
        </div>

        {transactions.length === 0 ? (
          <div className="p-8 text-center text-sm text-[#5C635D]">
            No transactions recorded for {customer.name} yet.
          </div>
        ) : (
          <ul className="divide-y divide-[#EFECE4]">
            {transactions.map((tx) => {
              const isPayment = tx.type === 'payment_received';
              const meta = TRANSACTION_TYPE_META[tx.type] || {};
              return (
                <li
                  key={tx.id}
                  className={`flex flex-wrap items-center justify-between gap-3 px-5 py-4 ${
                    isPayment ? 'bg-[#E6F4EE]/25' : ''
                  }`}
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <TransactionTypeBadge type={tx.type} />
                      <SeedBadge isSeeded={tx.isSeeded} />
                    </div>
                    <p className="mt-1 text-sm font-medium text-[#1A1D1A]">
                      {tx.description}
                    </p>
                    <p className="mt-0.5 text-xs text-[#5C635D]">
                      {formatDateTime(tx.createdAt)}
                    </p>
                  </div>

                  <div className="text-right">
                    <p
                      className={`text-base font-bold ${
                        meta.amountClass || 'text-[#1A1D1A]'
                      }`}
                    >
                      {isPayment ? '+' : ''}
                      {formatCurrency(tx.amount)}
                    </p>
                    <p className="text-[11px] text-[#6B726C]">
                      {isPayment
                        ? 'Incoming Payment'
                        : tx.type === 'sale'
                        ? 'Cash Sale'
                        : 'Ledger Debit'}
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
