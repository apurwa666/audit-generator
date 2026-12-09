import React from 'react';
import { LogOut } from 'lucide-react';
import { AppUser } from '../../utils/authService';

/** Width of the sidebar; pages offset their content with SIDEBAR_OFFSET at the lg breakpoint. */
export const SIDEBAR_WIDTH = 'w-60';
export const SIDEBAR_OFFSET = 'lg:pl-60';

const initials = (user: AppUser) => (user.name || user.identifier).slice(0, 2).toUpperCase();

export const Brand: React.FC = () => (
  <div className="text-[25px] font-semibold tracking-tight text-[#236d55]">
    Lekha<span className="text-[#18352d]">.</span>
  </div>
);

export const UserAvatar: React.FC<{ user: AppUser; size?: 'sm' | 'md' }> = ({ user, size = 'md' }) => (
  <div
    aria-hidden="true"
    className={`flex shrink-0 items-center justify-center rounded-full bg-[#d8e9df] font-bold text-[#236d55] ${
      size === 'sm' ? 'h-8 w-8 text-[11px]' : 'h-9 w-9 text-xs'
    }`}
  >
    {initials(user)}
  </div>
);

interface AppSidebarProps {
  currentUser: AppUser;
  onLogout: () => void;
  /** Navigation items. */
  children: React.ReactNode;
  /** Extra controls above the user block (e.g. the reading-size switch). */
  footerExtra?: React.ReactNode;
}

/** Left sidebar shared by the dashboard and the audit workspace (large screens only). */
export const AppSidebar: React.FC<AppSidebarProps> = ({ currentUser, onLogout, children, footerExtra }) => (
  <aside
    className={`fixed inset-y-0 left-0 z-20 hidden ${SIDEBAR_WIDTH} flex-col border-r border-[#e5e8e3] bg-[#eff0eb] lg:flex no-print`}
  >
    <div className="flex h-17 shrink-0 items-center border-b border-[#e3e6df] px-7">
      <Brand />
    </div>
    <nav aria-label="Main" className="flex-1 overflow-y-auto px-3 py-4">
      {children}
    </nav>
    <div className="shrink-0 border-t border-[#e3e6df] p-4">
      {footerExtra}
      <div className="mb-3 flex items-center gap-3 px-1">
        <UserAvatar user={currentUser} />
        <div className="min-w-0">
          <div className="truncate text-sm font-semibold text-[#18352d]">{currentUser.name || currentUser.identifier}</div>
          <div className="text-xs text-[#7b8982]">{currentUser.role === 'admin' ? 'Administrator' : 'Auditor'}</div>
        </div>
      </div>
      <button
        type="button"
        onClick={onLogout}
        className="flex w-full items-center gap-2 rounded-lg px-2 py-2 text-sm text-[#66766e] hover:bg-white hover:text-[#18352d]"
      >
        <LogOut size={16} aria-hidden="true" /> Sign out (लगआउट)
      </button>
    </div>
  </aside>
);

interface SidebarLinkProps {
  icon: React.ReactNode;
  label: React.ReactNode;
  active?: boolean;
  onClick: () => void;
  trailing?: React.ReactNode;
}

/** A plain sidebar link (Dashboard, Administration…). */
export const SidebarLink: React.FC<SidebarLinkProps> = ({ icon, label, active, onClick, trailing }) => (
  <button
    type="button"
    onClick={onClick}
    aria-current={active ? 'page' : undefined}
    className={`flex w-full items-center gap-3 rounded-xl px-4 py-2.5 text-left text-sm transition ${
      active ? 'bg-[#287b60] font-semibold text-white shadow-sm' : 'text-[#38534a] hover:bg-white'
    }`}
  >
    <span aria-hidden="true">{icon}</span>
    <span className="min-w-0 flex-1">{label}</span>
    {trailing}
  </button>
);
