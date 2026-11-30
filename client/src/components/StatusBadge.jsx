import { TRANSACTION_TYPE_META } from '../utils/format.js';

export function TransactionTypeBadge({ type }) {
  const meta = TRANSACTION_TYPE_META[type] || {
    label: type || 'Unknown',
    badgeClass: 'bg-stone-100 text-stone-700 border-stone-200',
  };

  return (
    <span
      className={`inline-flex items-center whitespace-nowrap rounded-full border px-2.5 py-0.5 text-xs font-medium ${meta.badgeClass}`}
    >
      {meta.label}
    </span>
  );
}

export function SeedBadge({ isSeeded }) {
  if (!isSeeded) {
    return (
      <span className="inline-flex items-center rounded-full border border-[#CBEAD9] bg-[#E6F4EE] px-2 py-0.5 text-[11px] font-medium text-[#134E3A]">
        Live Entry
      </span>
    );
  }
  return (
    <span className="inline-flex items-center rounded-full border border-[#E7E5DF] bg-[#F4F3EE] px-2 py-0.5 text-[11px] font-medium text-[#6B726C]">
      Demo Seed
    </span>
  );
}
