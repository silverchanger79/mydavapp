import { useEffect, useState } from 'react';
import { Menu, Moon, RefreshCw, Sun } from 'lucide-react';

const format = new Intl.DateTimeFormat('en-IN', {
  timeZone: 'Asia/Kolkata', weekday: 'short', day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit',
});

export function LiveClock() {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 15000);
    return () => window.clearInterval(timer);
  }, []);
  return <time dateTime={now.toISOString()} className="block text-xs font-bold text-slate-600">{format.format(now)}</time>;
}

export function ThemeToggle() {
  const [dark, setDark] = useState(() => document.documentElement.classList.contains('dark'));
  function toggle() {
    const next = !dark;
    setDark(next);
    document.documentElement.classList.toggle('dark', next);
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', next ? '#0B0F19' : '#0284C7');
    try { localStorage.setItem('mydav-theme', next ? 'dark' : 'day'); } catch { /* private mode: keep for this visit */ }
  }
  return (
    <button type="button" onClick={toggle} className="btn-soft px-3" aria-label={dark ? 'Switch to Day Mode' : 'Switch to Dark Mode'}>
      {dark ? <Sun size={18} /> : <Moon size={18} />}
    </button>
  );
}

export interface RefreshButtonProps { onRefresh: () => void | Promise<void>; loading: boolean }

export function RefreshButton({ onRefresh, loading }: RefreshButtonProps) {
  return (
    <button type="button" className="btn-soft" disabled={loading} onClick={() => void onRefresh()}>
      <RefreshCw size={18} className={loading ? 'animate-spin' : ''} />{loading ? 'Refreshing…' : 'Refresh'}
    </button>
  );
}

export interface HeaderProps extends RefreshButtonProps {
  title?: string; subtitle?: string; onMenu?: () => void;
}

export function Header({ title = 'myDAV', subtitle, onMenu, onRefresh, loading }: HeaderProps) {
  return (
    <header className="glass sticky top-3 z-30 m-3 flex flex-wrap items-center gap-2 px-4 py-3">
      {onMenu && <button type="button" onClick={onMenu} className="md:hidden" aria-label="Open menu"><Menu /></button>}
      <div className="min-w-0 flex-1">
        <h1 className="text-xl">{title}</h1>
        <LiveClock />
        {subtitle && <p className="truncate text-sm text-slate-600">{subtitle}</p>}
      </div>
      <ThemeToggle />
      <RefreshButton onRefresh={onRefresh} loading={loading} />
    </header>
  );
}

export default Header;
