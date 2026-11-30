import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  ChevronRight,
  Phone,
  Plus,
  Search,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { api } from '../api/client.js';
import { formatCurrency } from '../utils/format.js';

export default function CustomersPage() {
  const [customers, setCustomers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [search, setSearch] = useState('');

  const [showAdd, setShowAdd] = useState(false);
  const [newName, setNewName] = useState('');
  const [newPhone, setNewPhone] = useState('');
  const [adding, setAdding] = useState(false);
  const [addError, setAddError] = useState(null);

  const loadCustomers = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await api.getCustomers();
      setCustomers(data.customers || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadCustomers();
  }, [loadCustomers]);

  async function handleCreateCustomer(e) {
    e.preventDefault();
    if (!newName.trim() || adding) return;
    setAdding(true);
    setAddError(null);
    try {
      await api.createCustomer({
        name: newName.trim(),
        phone: newPhone.trim() || undefined,
      });
      setNewName('');
      setNewPhone('');
      setShowAdd(false);
      await loadCustomers();
    } catch (err) {
      setAddError(err.message);
    } finally {
      setAdding(false);
    }
  }

  const q = search.trim().toLowerCase();
  const filtered = customers.filter(
    (c) =>
      c.name.toLowerCase().includes(q) ||
      (c.phone && c.phone.toLowerCase().includes(q))
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#1A1D1A]">
            Customers
          </h1>
          <p className="mt-1 text-sm text-[#5C635D]">
            Select any customer to view their full credit &amp; payment ledger.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowAdd((prev) => !prev)}
          className="inline-flex items-center gap-1.5 rounded-xl bg-[#134E3A] px-4 py-2.5 text-xs font-semibold text-white shadow-xs hover:bg-[#0F3D2E]"
        >
          <UserPlus className="h-4 w-4" />
          Add Customer
        </button>
      </div>

      {showAdd && (
        <form
          onSubmit={handleCreateCustomer}
          className="rounded-2xl border border-[#CBEAD9] bg-white p-5 shadow-xs space-y-4"
        >
          <h2 className="text-sm font-bold text-[#1A1D1A]">
            Add New Khata Customer
          </h2>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold text-[#4B524C]">
                Customer Name *
              </label>
              <input
                type="text"
                required
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                placeholder="e.g. Vikram"
                className="mt-1 w-full rounded-xl border border-[#D8DCD6] px-3.5 py-2 text-sm focus:border-[#134E3A] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#4B524C]">
                Phone (Optional)
              </label>
              <input
                type="text"
                value={newPhone}
                onChange={(e) => setNewPhone(e.target.value)}
                placeholder="+91 98..."
                className="mt-1 w-full rounded-xl border border-[#D8DCD6] px-3.5 py-2 text-sm focus:border-[#134E3A] focus:outline-none"
              />
            </div>
          </div>
          {addError && <p className="text-xs text-rose-700">{addError}</p>}
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowAdd(false)}
              className="rounded-xl border border-[#D8DCD6] px-4 py-2 text-xs font-semibold text-[#5C635D]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={adding || !newName.trim()}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#134E3A] px-4 py-2 text-xs font-semibold text-white disabled:opacity-50"
            >
              <Plus className="h-3.5 w-3.5" />
              {adding ? 'Saving...' : 'Save Customer'}
            </button>
          </div>
        </form>
      )}

      {/* Search */}
      <div className="relative">
        <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6B726C]" />
        <input
          type="text"
          aria-label="Search customers by name or phone"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search customer by name or phone..."
          className="w-full rounded-xl border border-[#E7E5DF] bg-white py-2.5 pl-10 pr-9 text-sm text-[#1A1D1A] placeholder:text-[#8E948E] focus:border-[#134E3A] focus:outline-none"
        />
        {search && (
          <button
            type="button"
            onClick={() => setSearch('')}
            aria-label="Clear customer search"
            className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full p-0.5 text-[#6B726C] hover:bg-[#F3F2EC] hover:text-[#1A1D1A]"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        )}
      </div>

      {error && (
        <div className="flex items-center justify-between gap-3 rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800">
          <div className="flex items-center gap-2">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
          <button
            type="button"
            onClick={loadCustomers}
            className="rounded-lg border border-rose-300 bg-white px-3 py-1 text-xs font-semibold"
          >
            Retry
          </button>
        </div>
      )}

      {loading ? (
        <div className="rounded-2xl border border-[#E7E5DF] bg-white p-8 text-center text-sm text-[#5C635D]">
          Loading customers...
        </div>
      ) : filtered.length === 0 ? (
        <div className="rounded-2xl border border-[#E7E5DF] bg-white p-8 text-center text-sm text-[#5C635D]">
          <Users className="mx-auto mb-2 h-8 w-8 text-[#9CA39D]" />
          No matching customers found.
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
          {filtered.map((customer) => (
            <Link
              key={customer.id}
              to={`/customers/${customer.id}`}
              className="group flex items-center justify-between gap-3 rounded-2xl border border-[#E7E5DF] bg-white p-4 shadow-xs transition hover:border-[#CBEAD9] hover:shadow-sm sm:p-5"
            >
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#E6F4EE] text-sm font-bold text-[#134E3A]">
                    {customer.name.charAt(0).toUpperCase()}
                  </div>
                  <div className="min-w-0 flex-1">
                    <h2 className="truncate text-base font-bold text-[#1A1D1A] group-hover:text-[#134E3A]">
                      {customer.name}
                    </h2>
                    <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-[#5C635D]">
                      {customer.phone && (
                        <span className="inline-flex items-center gap-1 whitespace-nowrap">
                          <Phone className="h-3 w-3 shrink-0" />
                          <span>{customer.phone}</span>
                        </span>
                      )}
                      <span className="whitespace-nowrap">
                        {customer.transactionCount}{' '}
                        {customer.transactionCount === 1
                          ? 'transaction'
                          : 'transactions'}
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              <div className="flex shrink-0 items-center gap-2.5">
                <div className="text-right">
                  <p className="text-[11px] font-medium text-[#5C635D]">
                    Outstanding
                  </p>
                  <p
                    className={`text-base font-bold whitespace-nowrap ${
                      customer.outstandingBalance > 0
                        ? 'text-amber-700'
                        : 'text-[#157347]'
                    }`}
                  >
                    {formatCurrency(customer.outstandingBalance)}
                  </p>
                </div>
                <ChevronRight className="h-4 w-4 shrink-0 text-[#8E948E] transition group-hover:translate-x-0.5 group-hover:text-[#134E3A]" />
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
