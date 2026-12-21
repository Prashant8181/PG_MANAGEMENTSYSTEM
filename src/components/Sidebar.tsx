import {
  BarChart3,
  BedDouble,
  Building2,
  Cloud,
  FileText,
  FolderOpen,
  HardDrive,
  LayoutDashboard,
  LogIn,
  LogOut,
  Package,
  ReceiptIndianRupee,
  Settings,
  TrendingUp,
  UserCog,
  Users,
  Wrench,
  X,
} from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';
import type { User } from 'firebase/auth';
import type { NavTab } from '../types';
import { EASE_OUT_EXPO } from './MotionPrimitives';

export const NAV_ITEMS: { id: NavTab; label: string; icon: typeof LayoutDashboard }[] = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'properties', label: 'Properties', icon: Building2 },
  { id: 'rooms', label: 'Rooms & Beds', icon: BedDouble },
  { id: 'tenants', label: 'Tenants', icon: Users },
  { id: 'rent', label: 'Rent & Payments', icon: ReceiptIndianRupee },
  { id: 'expenses', label: 'Expenses', icon: FileText },
  { id: 'pnl', label: 'Profit & Loss', icon: TrendingUp },
  { id: 'staff', label: 'Staff', icon: UserCog },
  { id: 'maintenance', label: 'Maintenance', icon: Wrench },
  { id: 'inventory', label: 'Inventory', icon: Package },
  { id: 'documents', label: 'Documents', icon: FolderOpen },
  { id: 'reports', label: 'Reports', icon: BarChart3 },
  { id: 'settings', label: 'Settings', icon: Settings },
];

interface SidebarProps {
  pgName: string;
  activeTab: NavTab;
  onSelect: (tab: NavTab) => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
  user: User | null;
  syncing: boolean;
  isDemoData: boolean;
  onSignIn: () => void;
  onSignOut: () => void;
}

export function Sidebar({
  pgName,
  activeTab,
  onSelect,
  mobileOpen,
  onCloseMobile,
  user,
  syncing,
  isDemoData,
  onSignIn,
  onSignOut,
}: SidebarProps) {
  const handleSelect = (id: NavTab) => {
    onSelect(id);
    onCloseMobile();
  };

  const content = (
    <div className="flex flex-col h-full bg-gradient-to-b from-[#050914] via-[#091224] to-[#060C1A] text-slate-100 select-none relative overflow-hidden">
      {/* Ambient architectural lighting */}
      <div className="pointer-events-none absolute -top-24 -left-24 w-64 h-64 rounded-full bg-cyan-500/12 blur-3xl animate-ambient-drift" />
      <div className="pointer-events-none absolute bottom-12 -right-24 w-56 h-56 rounded-full bg-indigo-500/10 blur-3xl" />

      {/* Brand Lockup */}
      <div className="relative z-10 flex items-center justify-between gap-2 px-5 py-5 border-b border-white/[0.08] shrink-0">
        <div className="flex items-center gap-3 min-w-0">
          <motion.div
            whileHover={{ scale: 1.08, rotate: -4 }}
            transition={{ type: 'spring', stiffness: 400, damping: 20 }}
            className="w-10 h-10 rounded-xl bg-gradient-to-br from-cyan-400/25 via-sky-500/15 to-indigo-500/25 border border-cyan-300/35 flex items-center justify-center shrink-0 shadow-[0_0_20px_rgba(34,211,238,0.2)]"
          >
            <Building2 className="w-5 h-5 text-cyan-300" />
          </motion.div>
          <div className="min-w-0">
            <p className="font-display text-sm font-bold tracking-tight text-white truncate">
              {(pgName || 'ADVIKA BOYS PG').toUpperCase()}
            </p>
            <p className="text-[11px] text-cyan-200/70 truncate">Property & Operations</p>
          </div>
        </div>
        <button
          type="button"
          onClick={onCloseMobile}
          aria-label="Close navigation menu"
          className="lg:hidden p-1.5 rounded-lg text-slate-300 hover:bg-white/10 cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Navigation List */}
      <nav aria-label="Main navigation" className="relative z-10 flex-1 overflow-y-auto px-3 py-3 space-y-0.5">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => handleSelect(item.id)}
              aria-current={active ? 'page' : undefined}
              className={`group relative w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-[13px] font-medium transition-colors cursor-pointer whitespace-nowrap ${
                active ? 'text-white' : 'text-slate-400 hover:text-slate-100'
              }`}
            >
              {active && (
                <motion.span
                  layoutId="sidebarActivePill"
                  transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                  className="absolute inset-0 rounded-xl bg-gradient-to-r from-cyan-500/20 via-sky-500/14 to-indigo-500/18 border border-cyan-400/35 shadow-[0_0_20px_-6px_rgba(34,211,238,0.45)]"
                />
              )}
              {!active && (
                <span className="absolute inset-0 rounded-xl bg-white/0 group-hover:bg-white/[0.05] transition-colors duration-150" />
              )}
              <Icon
                className={`relative z-10 w-4 h-4 shrink-0 transition-transform duration-150 group-hover:scale-110 ${
                  active ? 'text-cyan-300' : 'text-slate-500 group-hover:text-cyan-200/80'
                }`}
              />
              <span className="relative z-10 truncate">{item.label}</span>
            </button>
          );
        })}
      </nav>

      {/* Storage & Account Footer */}
      <div className="px-4 py-4 border-t border-white/10 space-y-3 shrink-0">
        {isDemoData && (
          <div className="text-[11px] text-amber-200 bg-amber-500/15 border border-amber-400/25 rounded-lg px-2.5 py-1.5">
            Sample demo data active
          </div>
        )}
        <div className="flex items-start gap-2.5">
          {user ? (
            <Cloud className="w-4 h-4 text-emerald-300 shrink-0 mt-0.5" />
          ) : (
            <HardDrive className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
          )}
          <div className="min-w-0 flex-1">
            <p className="text-xs font-medium text-white truncate">
              {user ? (syncing ? 'Syncing cloud...' : user.displayName || user.email) : 'Local Storage Mode'}
            </p>
            <p className="text-[11px] text-slate-400 truncate">
              {user ? 'Synced to Cloud Firestore' : 'Saved on this device only'}
            </p>
          </div>
        </div>
        {user ? (
          <button
            type="button"
            onClick={onSignOut}
            className="w-full flex items-center justify-center gap-2 px-3 py-2 text-xs font-medium text-slate-200 bg-white/8 hover:bg-white/15 rounded-lg transition-colors cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            Sign out
          </button>
        ) : (
          <button
            type="button"
            onClick={onSignIn}
            className="w-full flex items-center justify-center gap-2 px-3 py-2 text-xs font-semibold text-[#04101F] bg-gradient-to-r from-cyan-300 to-sky-400 hover:from-cyan-200 hover:to-sky-300 rounded-lg transition-all cursor-pointer shadow-md shadow-cyan-500/20"
          >
            <LogIn className="w-3.5 h-3.5" />
            Sign in for Cloud Sync
          </button>
        )}
      </div>
    </div>
  );

  return (
    <>
      <aside className="hidden lg:block w-[248px] shrink-0 h-screen sticky top-0 border-r border-white/[0.07]">
        {content}
      </aside>
      <AnimatePresence>
        {mobileOpen && (
          <div className="fixed inset-0 z-50 lg:hidden flex">
            <motion.div
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ duration: 0.26, ease: EASE_OUT_EXPO }}
              className="w-[268px] h-full shadow-2xl relative z-10"
            >
              {content}
            </motion.div>
            <motion.button
              type="button"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              aria-label="Dismiss menu backdrop"
              className="flex-1 bg-slate-950/50 backdrop-blur-[2px] cursor-pointer"
              onClick={onCloseMobile}
            />
          </div>
        )}
      </AnimatePresence>
    </>
  );
}
