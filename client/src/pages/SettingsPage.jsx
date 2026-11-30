import { useEffect, useState } from 'react';
import { CheckCircle2, AlertCircle, Store, Database, Mic } from 'lucide-react';
import { api } from '../api/client.js';

export default function SettingsPage() {
  const [defaultLang, setDefaultLang] = useState(
    () => localStorage.getItem('bolbahi_lang') || 'mr-IN'
  );
  const [health, setHealth] = useState(null);
  const [healthError, setHealthError] = useState(null);

  const speechSupported =
    typeof window !== 'undefined' &&
    Boolean(window.SpeechRecognition || window.webkitSpeechRecognition);

  useEffect(() => {
    api
      .getHealth()
      .then((data) => {
        setHealth(data);
        setHealthError(null);
      })
      .catch((err) => {
        setHealthError(err.message);
      });
  }, []);

  function handleLanguageChange(value) {
    setDefaultLang(value);
    localStorage.setItem('bolbahi_lang', value);
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-[#1A1D1A]">
          Settings
        </h1>
        <p className="mt-1 text-sm text-[#5C635D]">
          Demo store configuration, default speech language, and system health.
        </p>
      </div>

      {/* Store Account Card */}
      <section className="rounded-2xl border border-[#E7E5DF] bg-white p-5 shadow-xs space-y-4">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#E6F4EE] text-[#134E3A]">
            <Store className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <h2 className="text-sm font-bold text-[#1A1D1A] sm:text-base">
              My Kirana Store (Demo Account)
            </h2>
            <p className="text-xs text-[#5C635D]">
              Account ID: demo-kirana-1 · Isolated SQLite demo ledger
            </p>
          </div>
        </div>
        <p className="text-xs leading-relaxed text-[#5C635D]">
          BolBahi runs in zero-secret demo mode with local JavaScript speech parsing and persistent SQLite storage. No external paid AI keys are required.
        </p>
      </section>

      {/* Speech Language Preference */}
      <section className="rounded-2xl border border-[#E7E5DF] bg-white p-5 shadow-xs space-y-3">
        <div className="flex items-center gap-2.5">
          <Mic className="h-4 w-4 text-[#134E3A]" />
          <h2 className="text-base font-bold text-[#1A1D1A]">
            Default Voice Language
          </h2>
        </div>
        <select
          value={defaultLang}
          onChange={(e) => handleLanguageChange(e.target.value)}
          className="w-full max-w-sm rounded-xl border border-[#D8DCD6] bg-white px-3.5 py-2.5 text-sm font-medium text-[#1A1D1A] focus:border-[#134E3A] focus:outline-none"
        >
          <option value="mr-IN">Marathi (mr-IN) — मराठी</option>
          <option value="hi-IN">Hindi (hi-IN) — हिन्दी</option>
          <option value="en-IN">English (en-IN) — India</option>
        </select>

        <div className="pt-1 text-xs text-[#5C635D]">
          Browser Web Speech API status:{' '}
          <span
            className={`font-semibold ${
              speechSupported ? 'text-[#157347]' : 'text-amber-700'
            }`}
          >
            {speechSupported
              ? 'API available (requires microphone permission & online browser speech service)'
              : 'Not supported (manual text fallback active)'}
          </span>
        </div>
      </section>

      {/* Backend & SQLite Status */}
      <section className="rounded-2xl border border-[#E7E5DF] bg-white p-5 shadow-xs space-y-3">
        <div className="flex items-center gap-2.5">
          <Database className="h-4 w-4 text-[#134E3A]" />
          <h2 className="text-base font-bold text-[#1A1D1A]">
            Backend &amp; Database Status
          </h2>
        </div>

        {health ? (
          <div className="flex items-center gap-2 rounded-xl border border-[#CBEAD9] bg-[#E6F4EE]/60 px-4 py-3 text-xs font-medium text-[#134E3A]">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            <span>
              API connected ({health.service}) · SQLite database {health.database}
            </span>
          </div>
        ) : healthError ? (
          <div className="flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-medium text-rose-800">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{healthError}</span>
          </div>
        ) : (
          <p className="text-xs text-[#5C635D]">Checking backend connection...</p>
        )}
      </section>
    </div>
  );
}
