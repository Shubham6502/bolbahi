import { useState } from 'react';
import {
  CheckCircle2,
  Pencil,
  X,
  AlertTriangle,
  UserPlus,
  Loader2,
} from 'lucide-react';
import { formatCurrency, getTodayLocalDate, TRANSACTION_TYPE_META } from '../utils/format.js';

const TYPE_OPTIONS = [
  { value: 'credit_sale', label: 'Credit Sale' },
  { value: 'payment_received', label: 'Payment Received' },
  { value: 'sale', label: 'Cash Sale' },
  { value: 'expense', label: 'Expense' },
];

export default function ConfirmationCard({
  draft,
  customers,
  onChangeDraft,
  onConfirm,
  onCancel,
  onAddCustomer,
  isSubmitting,
  submitError,
}) {
  const [isEditing, setIsEditing] = useState(Boolean(draft.needsClarification));
  const [newCustomerName, setNewCustomerName] = useState(
    !draft.customerMatched && draft.customerName ? draft.customerName : ''
  );
  const [addingCustomer, setAddingCustomer] = useState(false);
  const [addCustomerError, setAddCustomerError] = useState(null);

  const requiresCustomer =
    draft.type === 'credit_sale' || draft.type === 'payment_received' || !draft.type;

  const selectedCustomer = customers.find(
    (c) =>
      Number(c.id) === Number(draft.customerId) ||
      (draft.customerName && c.name.toLowerCase() === draft.customerName.toLowerCase())
  );

  const canConfirm =
    !isSubmitting &&
    Boolean(draft.type) &&
    Number(draft.amount) > 0 &&
    (!requiresCustomer || Boolean(selectedCustomer));

  const typeMeta = TRANSACTION_TYPE_META[draft.type] || {
    label: 'Select Type',
    badgeClass: 'bg-stone-100 text-stone-700 border-stone-200',
  };

  async function handleQuickAddCustomer() {
    const clean = newCustomerName.trim();
    if (!clean) return;
    setAddingCustomer(true);
    setAddCustomerError(null);
    try {
      const created = await onAddCustomer(clean);
      onChangeDraft({
        ...draft,
        customerId: created.id,
        customerName: created.name,
        customerMatched: true,
        needsClarification: false,
      });
      setNewCustomerName('');
    } catch (err) {
      setAddCustomerError(err.message || 'Could not add customer');
    } finally {
      setAddingCustomer(false);
    }
  }

  return (
    <div className="rounded-2xl border border-[#E7E5DF] bg-white p-5 shadow-sm sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#EFECE4] pb-3.5">
        <div>
          <p className="text-[11px] font-bold tracking-wider text-[#1E7A56] uppercase">
            Transaction Details
          </p>
          <h3 className="text-lg font-bold text-[#1A1D1A]">
            Review &amp; Confirm Before Saving
          </h3>
        </div>
        <span
          className={`inline-flex items-center rounded-full border px-3 py-1 text-xs font-semibold ${typeMeta.badgeClass}`}
        >
          {typeMeta.label}
        </span>
      </div>

      {draft.clarificationMessage && (
        <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50 p-3.5 text-sm text-amber-900">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
          <div>
            <p className="font-semibold">Please verify details</p>
            <p className="mt-0.5 text-xs leading-relaxed text-amber-800">
              {draft.clarificationMessage}
            </p>
          </div>
        </div>
      )}

      {submitError && (
        <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 p-3.5 text-sm text-rose-800">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
          <div>
            <p className="font-semibold">Transaction could not be saved</p>
            <p className="mt-0.5 text-xs">{submitError}</p>
          </div>
        </div>
      )}

      {!isEditing ? (
        <dl className="mt-5 grid grid-cols-1 gap-3.5 sm:grid-cols-2">
          <div className="rounded-xl bg-[#FBFBF8] p-3.5 border border-[#EFECE4]">
            <dt className="text-xs font-medium text-[#5C635D]">Customer</dt>
            <dd className="mt-1 text-base font-semibold text-[#1A1D1A]">
              {selectedCustomer?.name ||
                draft.customerName ||
                (requiresCustomer ? 'Not selected' : 'Walk-in / Store')}
            </dd>
          </div>

          <div className="rounded-xl bg-[#FBFBF8] p-3.5 border border-[#EFECE4]">
            <dt className="text-xs font-medium text-[#5C635D]">Amount</dt>
            <dd className="mt-1 text-xl font-bold text-[#134E3A]">
              {Number(draft.amount) > 0 ? formatCurrency(draft.amount) : 'Not set'}
            </dd>
          </div>

          <div className="rounded-xl bg-[#FBFBF8] p-3.5 border border-[#EFECE4]">
            <dt className="text-xs font-medium text-[#5C635D]">Type</dt>
            <dd className="mt-1 text-sm font-semibold text-[#1A1D1A]">
              {typeMeta.label}
            </dd>
          </div>

          <div className="rounded-xl bg-[#FBFBF8] p-3.5 border border-[#EFECE4]">
            <dt className="text-xs font-medium text-[#5C635D]">Date</dt>
            <dd className="mt-1 text-sm font-semibold text-[#1A1D1A]">
              {draft.transactionDate || getTodayLocalDate()}
            </dd>
          </div>

          <div className="rounded-xl bg-[#FBFBF8] p-3.5 border border-[#EFECE4] sm:col-span-2">
            <dt className="text-xs font-medium text-[#5C635D]">Description</dt>
            <dd className="mt-1 text-sm font-medium text-[#1A1D1A]">
              {draft.description || '—'}
            </dd>
          </div>
        </dl>
      ) : (
        <div className="mt-5 space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold text-[#4B524C]">
                Customer {requiresCustomer ? '*' : '(Optional)'}
              </label>
              <select
                value={selectedCustomer?.id ?? ''}
                onChange={(e) => {
                  const chosen = customers.find(
                    (c) => String(c.id) === e.target.value
                  );
                  onChangeDraft({
                    ...draft,
                    customerId: chosen ? chosen.id : null,
                    customerName: chosen ? chosen.name : null,
                    customerMatched: Boolean(chosen),
                  });
                }}
                className="mt-1.5 w-full rounded-xl border border-[#D8DCD6] bg-white px-3.5 py-2.5 text-sm font-medium text-[#1A1D1A] focus:border-[#134E3A] focus:outline-none"
              >
                <option value="">
                  {requiresCustomer ? 'Select customer...' : 'Walk-in / No customer'}
                </option>
                {customers.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#4B524C]">
                Amount (₹) *
              </label>
              <input
                type="number"
                min="1"
                step="0.01"
                value={draft.amount ?? ''}
                onChange={(e) =>
                  onChangeDraft({
                    ...draft,
                    amount: e.target.value === '' ? null : Number(e.target.value),
                  })
                }
                placeholder="e.g. 500"
                className="mt-1.5 w-full rounded-xl border border-[#D8DCD6] bg-white px-3.5 py-2.5 text-sm font-semibold text-[#1A1D1A] focus:border-[#134E3A] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#4B524C]">
                Transaction Type *
              </label>
              <select
                value={draft.type || ''}
                onChange={(e) =>
                  onChangeDraft({
                    ...draft,
                    type: e.target.value || null,
                  })
                }
                className="mt-1.5 w-full rounded-xl border border-[#D8DCD6] bg-white px-3.5 py-2.5 text-sm font-medium text-[#1A1D1A] focus:border-[#134E3A] focus:outline-none"
              >
                <option value="">Select type...</option>
                {TYPE_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#4B524C]">
                Date
              </label>
              <input
                type="date"
                value={draft.transactionDate || getTodayLocalDate()}
                onChange={(e) =>
                  onChangeDraft({
                    ...draft,
                    transactionDate: e.target.value,
                  })
                }
                className="mt-1.5 w-full rounded-xl border border-[#D8DCD6] bg-white px-3.5 py-2.5 text-sm font-medium text-[#1A1D1A] focus:border-[#134E3A] focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#4B524C]">
              Description
            </label>
            <input
              type="text"
              maxLength={240}
              value={draft.description || ''}
              onChange={(e) =>
                onChangeDraft({
                  ...draft,
                  description: e.target.value,
                })
              }
              placeholder="Goods sold on credit"
              className="mt-1.5 w-full rounded-xl border border-[#D8DCD6] bg-white px-3.5 py-2.5 text-sm text-[#1A1D1A] focus:border-[#134E3A] focus:outline-none"
            />
          </div>

          {!selectedCustomer && (
            <div className="rounded-xl border border-[#CBEAD9] bg-[#E6F4EE]/50 p-3.5">
              <p className="text-xs font-semibold text-[#134E3A]">
                Customer not in your list? Add them now:
              </p>
              <div className="mt-2 flex flex-wrap gap-2">
                <input
                  type="text"
                  value={newCustomerName}
                  onChange={(e) => setNewCustomerName(e.target.value)}
                  placeholder="Enter new customer name"
                  className="flex-1 min-w-[180px] rounded-lg border border-[#CBEAD9] bg-white px-3 py-1.5 text-sm focus:border-[#134E3A] focus:outline-none"
                />
                <button
                  type="button"
                  disabled={addingCustomer || !newCustomerName.trim()}
                  onClick={handleQuickAddCustomer}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#134E3A] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#0F3D2E] disabled:opacity-50"
                >
                  <UserPlus className="h-3.5 w-3.5" />
                  {addingCustomer ? 'Adding...' : 'Add Customer'}
                </button>
              </div>
              {addCustomerError && (
                <p className="mt-1.5 text-xs text-rose-700">{addCustomerError}</p>
              )}
            </div>
          )}
        </div>
      )}

      <div className="mt-6 flex flex-col-reverse gap-2.5 border-t border-[#EFECE4] pt-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex gap-2">
          <button
            type="button"
            disabled={isSubmitting}
            onClick={onCancel}
            className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-[#D8DCD6] bg-white px-4 py-2.5 text-sm font-medium text-[#4B524C] hover:bg-[#F3F2EC] disabled:opacity-50 sm:flex-none"
          >
            <X className="h-4 w-4" />
            Cancel
          </button>
          <button
            type="button"
            disabled={isSubmitting}
            onClick={() => setIsEditing((prev) => !prev)}
            className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-[#D8DCD6] bg-white px-4 py-2.5 text-sm font-medium text-[#1A1D1A] hover:bg-[#F3F2EC] disabled:opacity-50 sm:flex-none"
          >
            <Pencil className="h-4 w-4" />
            {isEditing ? 'Done Editing' : 'Edit Details'}
          </button>
        </div>

        <button
          type="button"
          disabled={!canConfirm}
          onClick={() => onConfirm({ ...draft, customerId: selectedCustomer?.id ?? null })}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#134E3A] px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#0F3D2E] disabled:cursor-not-allowed disabled:opacity-50"
        >
          {isSubmitting ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              Saving...
            </>
          ) : (
            <>
              <CheckCircle2 className="h-4 w-4" />
              Confirm Transaction
            </>
          )}
        </button>
      </div>
    </div>
  );
}
