export default function Logo({ compact = false }) {
  return (
    <div className="flex items-center gap-3">
      <div
        className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#134E3A] text-white shadow-sm"
        aria-hidden="true"
      >
        {/* Ledger book + microphone custom SVG mark */}
        <svg
          width="22"
          height="22"
          viewBox="0 0 24 24"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          <path
            d="M5 4.5C5 3.67157 5.67157 3 6.5 3H17.5C18.3284 3 19 3.67157 19 4.5V19.5C19 20.3284 18.3284 21 17.5 21H6.5C5.67157 21 5 20.3284 5 19.5V4.5Z"
            stroke="currentColor"
            strokeWidth="1.75"
          />
          <path d="M8 3V21" stroke="#CBEAD9" strokeWidth="1.5" />
          <rect x="11.5" y="7" width="4" height="6" rx="2" fill="#CBEAD9" />
          <path
            d="M10 11.5C10 13.433 11.567 15 13.5 15C15.433 15 17 13.433 17 11.5"
            stroke="#CBEAD9"
            strokeWidth="1.5"
            strokeLinecap="round"
          />
          <path
            d="M13.5 15V17.2"
            stroke="#CBEAD9"
            strokeWidth="1.5"
            strokeLinecap="round"
          />
        </svg>
      </div>
      <div className="min-w-0">
        <div className="flex items-baseline gap-1.5">
          <span className="text-xs font-semibold tracking-wide text-[#1E7A56]">
            बोलबही
          </span>
          <span className="text-lg font-bold tracking-tight text-[#1A1D1A]">
            BolBahi
          </span>
        </div>
        {!compact && (
          <p className="mt-0.5 text-[11px] leading-snug font-medium text-[#5C635D]">
            Your Business. Your Voice. Your Digital Ledger.
          </p>
        )}
      </div>
    </div>
  );
}
