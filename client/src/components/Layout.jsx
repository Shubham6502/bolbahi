import { NavLink, Link } from 'react-router-dom';
import {
  LayoutDashboard,
  Mic,
  ReceiptIndianRupee,
  Users,
  Settings,
  Store,
} from 'lucide-react';
import Logo from './Logo.jsx';

const NAV_ITEMS = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/voice', label: 'Voice Assistant', icon: Mic },
  { to: '/transactions', label: 'Transactions', icon: ReceiptIndianRupee },
  { to: '/customers', label: 'Customers', icon: Users },
  { to: '/settings', label: 'Settings', icon: Settings },
];

export default function Layout({ children }) {
  return (
    <div className="min-h-screen bg-[#FBFBF8] text-[#1A1D1A] pb-28 md:pb-0">
      {/* Desktop Sidebar */}
      <aside className="hidden md:fixed md:inset-y-0 md:left-0 md:flex md:w-68 md:flex-col border-r border-[#E7E5DF] bg-white">
        <div className="border-b border-[#E7E5DF] px-5 py-5">
          <Link to="/" className="block">
            <Logo />
          </Link>
        </div>

        <div className="px-4 pt-4">
          <div className="flex items-center gap-2.5 rounded-xl border border-[#CBEAD9] bg-[#E6F4EE]/70 px-3.5 py-2.5">
            <Store className="h-4 w-4 shrink-0 text-[#134E3A]" />
            <div className="min-w-0">
              <p className="truncate text-xs font-semibold text-[#134E3A]">
                My Kirana Store
              </p>
              <p className="text-[11px] text-[#1E7A56]">Demo Ledger Account</p>
            </div>
          </div>
        </div>

        <nav className="flex-1 space-y-1 px-3 py-4" aria-label="Main navigation">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  `flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-colors ${
                    isActive
                      ? 'bg-[#134E3A] text-white shadow-sm'
                      : 'text-[#4B524C] hover:bg-[#F3F2EC] hover:text-[#1A1D1A]'
                  }`
                }
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span>{item.label}</span>
              </NavLink>
            );
          })}
        </nav>

        <div className="border-t border-[#E7E5DF] p-4">
          <Link
            to="/voice"
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#134E3A] px-4 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-[#0F3D2E]"
          >
            <Mic className="h-4 w-4" />
            <span>Speak Transaction</span>
          </Link>
        </div>
      </aside>

      {/* Mobile Header */}
      <header className="sticky top-0 z-20 flex items-center justify-between border-b border-[#E7E5DF] bg-white/95 px-4 py-3 backdrop-blur md:hidden">
        <Link to="/">
          <Logo compact />
        </Link>
        <span className="inline-flex items-center gap-1.5 rounded-full border border-[#CBEAD9] bg-[#E6F4EE] px-2.5 py-1 text-[11px] font-semibold text-[#134E3A]">
          <Store className="h-3 w-3" />
          My Kirana Store
        </span>
      </header>

      {/* Main Content */}
      <main className="md:pl-68">
        <div className="mx-auto max-w-5xl px-4 py-5 sm:px-6 md:py-8">
          {children}
        </div>
      </main>

      {/* Mobile Bottom Navigation */}
      <nav
        className="fixed inset-x-0 bottom-0 z-30 border-t border-[#E7E5DF] bg-white md:hidden"
        aria-label="Mobile navigation"
      >
        <div className="grid grid-cols-5 items-center px-1 py-1.5">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isVoice = item.to === '/voice';
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  isVoice
                    ? 'flex flex-col items-center justify-center -mt-5'
                    : `flex flex-col items-center justify-center gap-0.5 rounded-lg py-1.5 text-[11px] font-medium ${
                        isActive ? 'text-[#134E3A] font-semibold' : 'text-[#5C635D]'
                      }`
                }
              >
                {({ isActive }) =>
                  isVoice ? (
                    <>
                      <span
                        className={`flex h-12 w-12 items-center justify-center rounded-full shadow-md ring-4 ring-white transition ${
                          isActive
                            ? 'bg-[#0F3D2E] text-white'
                            : 'bg-[#134E3A] text-white'
                        }`}
                      >
                        <Icon className="h-5 w-5" />
                      </span>
                      <span className="mt-0.5 text-[11px] font-semibold text-[#134E3A]">
                        Speak
                      </span>
                    </>
                  ) : (
                    <>
                      <Icon className="h-5 w-5" />
                      <span>{item.label}</span>
                    </>
                  )
                }
              </NavLink>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
