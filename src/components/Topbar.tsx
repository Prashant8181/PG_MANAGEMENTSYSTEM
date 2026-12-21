import { useState, useRef, useEffect } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Bell, Menu, Search, Settings } from 'lucide-react';
import type { NavTab } from '../types';
import type { DashboardAlert } from '../utils/analytics';
import { formatINR, generateMonthOptions } from '../utils/format';
import { EASE_OUT_EXPO } from './MotionPrimitives';

interface TopbarProps {
  pageTitle: string;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  selectedMonth: string;
  anchorMonth: string;
  onMonthChange: (mk: string) => void;
  alerts: DashboardAlert[];
  onNavigate: (tab: NavTab) => void;
  onOpenMobileMenu: () => void;
  ownerName: string;
}

export function Topbar({
  pageTitle,
  searchQuery,
  onSearchChange,
  selectedMonth,
  anchorMonth,
  onMonthChange,
  alerts,
  onNavigate,
  onOpenMobileMenu,
  ownerName,
}: TopbarProps) {
  const [notifOpen, setNotifOpen] = useState(false);
  const popRef = useRef<HTMLDivElement>(null);
  const monthOptions = generateMonthOptions(anchorMonth, 11, 2);

  useEffect(() => {
    if (!notifOpen) return;
    const onClick = (e: MouseEvent) => {
      if (popRef.current && !popRef.current.contains(e.target as Node)) {
        setNotifOpen(false);
      }
    };
    document.addEventListener('mousedown', onClick);
    return () => document.removeEventListener('mousedown', onClick);
  }, [notifOpen]);

  const urgentCount = alerts.filter((a) => a.severity === 'high' || a.severity === 'medium').length;

  return (
    <header className="sticky top-0 z-30 h-16 bg-[#080F1F]/80 backdrop-blur-xl border-b border-white/[0.08] px-4 lg:px-7 flex items-center justify-between gap-4 no-print">
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          aria-label="Open navigation menu"
          className="lg:hidden p-2 -ml-2 rounded-lg text-slate-300 hover:bg-white/10 cursor-pointer"
        >
          <Menu className="w-5 h-5" />
        </button>
        <h1 className="text-lg font-semibold text-white truncate whitespace-nowrap">
          {pageTitle}
        </h1>
      </div>

      <div className="flex items-center gap-2.5 shrink-0">
        {/* Global search */}
        <div className="hidden md:flex items-center relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 pointer-events-none" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search tenants, rooms..."
            aria-label="Global search"
            className="w-52 lg:w-64 pl-9 pr-3 py-1.5 text-sm bg-white/[0.05] border border-white/[0.1] rounded-lg text-slate-100 placeholder:text-slate-500 focus:bg-[#0E172A] focus:border-cyan-400/60 focus:outline-none focus:ring-2 focus:ring-cyan-400/20 transition-colors"
          />
        </div>

        {/* Month Selector */}
        <select
          value={selectedMonth}
          onChange={(e) => onMonthChange(e.target.value)}
          aria-label="Select reporting month"
          className="rounded-lg border border-white/[0.12] bg-[#0E172A] px-2.5 py-1.5 text-xs sm:text-sm font-medium text-slate-200 focus:border-cyan-400/60 focus:outline-none cursor-pointer"
        >
          {monthOptions.map((m) => (
            <option key={m.value} value={m.value}>
              {m.label}
            </option>
          ))}
        </select>

        {/* Notifications popover */}
        <div className="relative" ref={popRef}>
          <motion.button
            type="button"
            whileHover={{ scale: 1.06 }}
            whileTap={{ scale: 0.94 }}
            onClick={() => setNotifOpen((v) => !v)}
            aria-label={`Notifications (${urgentCount} pending)`}
            className="relative p-2 rounded-xl text-slate-300 hover:bg-white/10 hover:text-cyan-300 transition-colors cursor-pointer"
          >
            <motion.span
              className="inline-flex"
              whileHover={urgentCount > 0 ? { rotate: [0, -14, 14, -8, 8, 0] } : undefined}
              transition={{ duration: 0.45 }}
            >
              <Bell className="w-[18px] h-[18px]" />
            </motion.span>
            {urgentCount > 0 && (
              <span className="absolute -top-0.5 -right-0.5 min-w-[17px] h-[17px] px-1 rounded-full bg-rose-500 text-white text-[9.5px] font-bold flex items-center justify-center tabular-nums shadow-sm ring-2 ring-[#080F1F]">
                {urgentCount > 9 ? '9+' : urgentCount}
              </span>
            )}
          </motion.button>
          <AnimatePresence>
            {notifOpen && (
              <motion.div
                initial={{ opacity: 0, y: 8, scale: 0.96 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 6, scale: 0.97 }}
                transition={{ duration: 0.18, ease: EASE_OUT_EXPO }}
                className="absolute right-0 mt-2 w-80 bg-[#0E172A]/95 backdrop-blur-xl border border-white/[0.12] rounded-2xl shadow-2xl shadow-black/70 overflow-hidden z-50 origin-top-right"
              >
                <div className="px-4 py-3 border-b border-white/[0.08] flex items-center justify-between">
                  <span className="text-sm font-semibold text-white">Pending Alerts</span>
                  <span className="text-xs text-slate-400 tabular-nums">{alerts.length} total</span>
                </div>
                <div className="max-h-80 overflow-y-auto divide-y divide-white/[0.06]">
                  {alerts.length === 0 ? (
                    <p className="px-4 py-6 text-xs text-slate-400 text-center">No pending actions right now.</p>
                  ) : (
                    alerts.slice(0, 8).map((a) => (
                      <button
                        key={a.id}
                        type="button"
                        onClick={() => {
                          onNavigate(a.targetTab);
                          setNotifOpen(false);
                        }}
                        className="w-full text-left px-4 py-3 hover:bg-white/[0.05] transition-colors cursor-pointer flex items-start justify-between gap-2"
                      >
                        <div className="min-w-0">
                          <p className="text-xs font-medium text-slate-100 truncate">{a.title}</p>
                          <p className="text-[11px] text-slate-400 mt-0.5 truncate">{a.subtitle}</p>
                        </div>
                        {a.amount !== undefined && (
                          <span className="text-xs font-mono font-medium text-rose-400 whitespace-nowrap tabular-nums">
                            {formatINR(a.amount)}
                          </span>
                        )}
                      </button>
                    ))
                  )}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Settings / Profile button */}
        <motion.button
          type="button"
          whileHover={{ scale: 1.06, rotate: 28 }}
          whileTap={{ scale: 0.94 }}
          transition={{ type: 'spring', stiffness: 360, damping: 20 }}
          onClick={() => onNavigate('settings')}
          aria-label="Open settings"
          title={ownerName ? `Owner: ${ownerName}` : 'Settings'}
          className="p-2 rounded-xl text-slate-300 hover:bg-white/10 hover:text-cyan-300 transition-colors cursor-pointer"
        >
          <Settings className="w-4 h-4" />
        </motion.button>
      </div>
    </header>
  );
}
