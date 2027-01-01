import type { Role } from '../types';
import { NAV, type PageId } from './Sidebar';

const primary: Record<Role, [PageId, string][]> = {
  master_admin: [['dashboard', 'Overview'], ['books', 'Books'], ['attendance', 'Attendance'], ['notices', 'Notices']],
  admin: [['dashboard', 'Overview'], ['books', 'Books'], ['attendance', 'Attendance'], ['notices', 'Notices']],
  teacher: [['dashboard', 'Home'], ['daily', 'myDAV Daily'], ['records', 'Records'], ['academics', 'Academics']],
  student: [['dashboard', 'Home'], ['daily', 'myDAV Daily'], ['academics', 'Academics'], ['test', 'Custom Test Generator'], ['doubt', 'DOUBTIFY']],
};

export default function BottomNav({ role, active, onNavigate }: {
  role: Role; active: PageId; onNavigate: (id: PageId) => void;
}) {
  return (
    <nav aria-label="Quick" className="fixed inset-x-0 bottom-0 z-30 grid auto-cols-fr grid-flow-col border-t border-sky-top bg-white/90 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden">
      {primary[role].map(([id, label]) => {
        const Icon = NAV[role].find((n) => n.id === id)!.icon;
        return (
          <button key={id} onClick={() => onNavigate(id)} aria-current={id === active ? 'page' : undefined}
            className={`flex flex-col items-center gap-0.5 px-1 py-2 text-[11px] font-bold leading-tight ${id === active ? 'text-brand' : 'text-slate-500'}`}>
            <Icon size={20} />{label}
          </button>
        );
      })}
    </nav>
  );
}
