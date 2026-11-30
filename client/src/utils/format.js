export function formatCurrency(amount) {
  const num = Number(amount || 0);
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: num % 1 === 0 ? 0 : 2,
  }).format(num);
}

export function formatDateTime(isoString) {
  if (!isoString) return '—';
  const d = new Date(isoString);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }) + ' · ' + d.toLocaleTimeString('en-IN', {
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function getTodayLocalDate() {
  const d = new Date();
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

export function getGreeting() {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  return 'Good evening';
}

export const TRANSACTION_TYPE_META = {
  credit_sale: {
    label: 'Credit Sale',
    shortLabel: 'Credit',
    badgeClass: 'bg-amber-50 text-amber-800 border-amber-200',
    amountClass: 'text-[#1A1D1A]',
  },
  payment_received: {
    label: 'Payment Received',
    shortLabel: 'Payment',
    badgeClass: 'bg-[#E6F4EE] text-[#134E3A] border-[#CBEAD9]',
    amountClass: 'text-[#157347]',
  },
  sale: {
    label: 'Cash Sale',
    shortLabel: 'Sale',
    badgeClass: 'bg-sky-50 text-sky-800 border-sky-200',
    amountClass: 'text-[#134E3A]',
  },
  expense: {
    label: 'Expense',
    shortLabel: 'Expense',
    badgeClass: 'bg-rose-50 text-rose-800 border-rose-200',
    amountClass: 'text-rose-700',
  },
};
