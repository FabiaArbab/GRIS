import React from 'react';
import { Plus, UserCheck, Ticket, CalendarClock, ShieldCheck, Globe, Radar } from 'lucide-react';
import { AppAccount } from '../../types/flight';

export type ActiveAppTab = 'flight' | 'globe' | 'bookings' | 'schedules' | 'admin';

interface TopBarProps {
  activeTab: ActiveAppTab;
  setActiveTab: (tab: ActiveAppTab) => void;
  onOpenAddFlight: () => void;
  onOpenAuth: () => void;
  account: AppAccount | null;
}

export const TopBar: React.FC<TopBarProps> = ({
  activeTab,
  setActiveTab,
  onOpenAddFlight,
  onOpenAuth,
  account,
}) => {
  const navItems: { id: ActiveAppTab; label: string; icon: React.ReactNode }[] = [
    { id: 'flight', label: 'Live Flight Radar', icon: <Radar className="w-3.5 h-3.5" /> },
    { id: 'globe', label: '3D Globe View', icon: <Globe className="w-3.5 h-3.5" /> },
    { id: 'bookings', label: 'Book & Tickets', icon: <Ticket className="w-3.5 h-3.5" /> },
    { id: 'schedules', label: 'Airlines & Schedules', icon: <CalendarClock className="w-3.5 h-3.5" /> },
    { id: 'admin', label: 'Admin Portal', icon: <ShieldCheck className="w-3.5 h-3.5" /> },
  ];

  return (
    <header className="border-b border-slate-800/80 bg-slate-950/95 backdrop-blur-md z-30 sticky top-0">
      <div className="flex items-center justify-between gap-4 px-6 py-3.5">
        {/* Zone 1: Brand Wordmark */}
        <div className="flex items-center gap-3 shrink-0">
          <a
            href="#flight"
            onClick={(e) => {
              e.preventDefault();
              setActiveTab('flight');
            }}
            className="text-base font-bold tracking-tight text-white whitespace-nowrap shrink-0 hover:text-cyan-400 transition-colors flex items-center gap-2.5"
          >
            <span className="w-2.5 h-2.5 rounded-full bg-cyan-400 ring-4 ring-cyan-500/20" />
            <span>Global Flight Route Intelligence System</span>
          </a>
        </div>

        {/* Zone 2: Clean Real-World Navigation Links */}
        <nav className="hidden lg:flex items-center gap-6 text-xs font-medium text-slate-400">
          {navItems.map((item) => (
            <button
              key={item.id}
              onClick={() => setActiveTab(item.id)}
              className={`transition-colors whitespace-nowrap shrink-0 pb-0.5 border-b-2 flex items-center gap-1.5 ${
                activeTab === item.id
                  ? 'text-cyan-400 border-cyan-400 font-semibold'
                  : 'border-transparent text-slate-400 hover:text-slate-100'
              }`}
            >
              {item.icon}
              <span>{item.label}</span>
            </button>
          ))}
        </nav>

        {/* Zone 3: Account & Flight Action */}
        <div className="flex items-center gap-2.5 shrink-0">
          <button
            onClick={onOpenAuth}
            className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-200 hover:text-white bg-slate-900 border border-slate-700/80 rounded-lg hover:border-slate-600 transition-colors"
          >
            <UserCheck className={`w-3.5 h-3.5 ${account ? 'text-emerald-400' : 'text-cyan-400'}`} />
            <span className="truncate max-w-[140px]">
              {account ? account.full_name : 'Sign In / Register'}
            </span>
          </button>

          {account?.role === 'ADMIN' && (
            <button
              onClick={onOpenAddFlight}
              className="px-3 py-1.5 text-xs font-semibold text-slate-950 bg-cyan-400 hover:bg-cyan-300 rounded-lg transition-colors whitespace-nowrap shrink-0 flex items-center gap-1"
            >
              <Plus className="w-3.5 h-3.5 stroke-[2.5]" />
              <span>Add Flight</span>
            </button>
          )}
        </div>
      </div>

      {/* Responsive Tablet/Mobile Navigation Strip */}
      <nav className="flex lg:hidden items-center gap-2 px-4 pb-2.5 overflow-x-auto text-xs font-medium">
        {navItems.map((item) => (
          <button
            key={item.id}
            onClick={() => setActiveTab(item.id)}
            className={`px-3 py-1.5 rounded-lg whitespace-nowrap shrink-0 flex items-center gap-1.5 transition-colors ${
              activeTab === item.id
                ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/50 font-semibold'
                : 'bg-slate-900 text-slate-400 border border-slate-800 hover:text-slate-200'
            }`}
          >
            {item.icon}
            <span>{item.label}</span>
          </button>
        ))}
      </nav>
    </header>
  );
};
