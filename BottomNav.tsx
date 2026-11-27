import React from 'react';

// Bottom navigation: white bar, orange line above the active tab. No dependencies except React.
const stroke = { width: 24, height: 24, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 1.9, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const };
export const ICONS = {
  dashboard: <svg {...stroke}><rect x="3" y="3" width="7" height="7" rx="2" /><rect x="14" y="3" width="7" height="7" rx="2" /><rect x="3" y="14" width="7" height="7" rx="2" /><rect x="14" y="14" width="7" height="7" rx="2" /></svg>,
  orders: <svg {...stroke}><rect x="5" y="3" width="14" height="18" rx="3" /><path d="M9 8h6M9 12h6M9 16h4" /></svg>,
  schedule: <svg {...stroke}><rect x="3" y="5" width="18" height="16" rx="3" /><path d="M8 3v4M16 3v4M3 10h18" /></svg>,
  reports: <svg {...stroke}><path d="M5 20V10M12 20V4M19 20v-7" /></svg>,
  more: <svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor"><circle cx="5" cy="12" r="1.7" /><circle cx="12" cy="12" r="1.7" /><circle cx="19" cy="12" r="1.7" /></svg>,
};

export interface NavTab { key: string; label: string; icon: React.ReactNode; badge?: number }
export const DEFAULT_TABS: NavTab[] = [
  { key: 'dashboard', label: 'Dashboard', icon: ICONS.dashboard },
  { key: 'orders', label: 'Orders', icon: ICONS.orders },
  { key: 'schedule', label: 'Schedule', icon: ICONS.schedule },
  { key: 'reports', label: 'Reports', icon: ICONS.reports },
  { key: 'more', label: 'More', icon: ICONS.more },
];

export default function BottomNav({ active, onChange, tabs = DEFAULT_TABS }: { active: string; onChange: (key: string) => void; tabs?: NavTab[] }) {
  return (
    <nav className="bnav" aria-label="Main">
      {tabs.map(t => (
        <button key={t.key} type="button" className={'bnav-item' + (active === t.key ? ' on' : '')} aria-current={active === t.key ? 'page' : undefined} onClick={() => onChange(t.key)}>
          {t.icon}<span>{t.label}</span>
          {!!t.badge && <i className="bnav-badge">{t.badge > 9 ? '9+' : t.badge}</i>}
        </button>
      ))}
    </nav>
  );
}
