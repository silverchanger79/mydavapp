import { Menu } from 'lucide-react';
import { LiveClock, RefreshButton, ThemeToggle } from './Header';

export default function Navbar({ title, subtitle, syncing, onSync, onMenu }: {
  title: string; subtitle: string; syncing: boolean; onSync: () => void; onMenu: () => void;
}) {
  return (
    <header className="glass sticky top-3 z-30 m-3 flex flex-wrap items-center gap-2 px-4 py-3">
      <button onClick={onMenu} className="md:hidden" aria-label="Open menu"><Menu /></button>
      <div className="min-w-0 flex-1">
        <h1 className="text-xl">{title}</h1>
        <LiveClock />
        <p className="truncate text-sm text-slate-600">{subtitle}</p>
      </div>
      <ThemeToggle />
      <RefreshButton onRefresh={onSync} loading={syncing} />
    </header>
  );
}
