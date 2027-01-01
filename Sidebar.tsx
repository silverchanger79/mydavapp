import {
  Award, Bell, BookOpen, Camera, ClipboardCheck, FilePen, GraduationCap, Home, LogOut,
  CalendarDays, FileBarChart, MessageCircleQuestion, MessageSquare, PanelLeftClose, PanelLeftOpen, ShieldCheck, User, UserPlus, Users, X,
  type LucideIcon,
} from 'lucide-react';
import type { Role } from '../types';

export type PageId =
  | 'dashboard' | 'books' | 'teachers' | 'notices' | 'attendance' | 'ocr' | 'rosters' | 'subadmins'
  | 'add-student' | 'leaderboard' | 'classes' | 'test' | 'doubt' | 'guild' | 'profile' | 'feedback' | 'daily' | 'records' | 'academics';
export interface NavItem { id: PageId; label: string; icon: LucideIcon }

const item = (id: PageId, label: string, icon: LucideIcon): NavItem => ({ id, label, icon });
const books = item('books', 'Books Library', BookOpen);
const attendance = item('attendance', 'Manual Attendance', ClipboardCheck);
const ocr = item('ocr', 'Attendance Photo OCR', Camera);

const admin = [
  item('dashboard', 'Admin Overview', Home), books, item('teachers', 'Teachers', GraduationCap),
  item('notices', 'Notices & Circulars', Bell), attendance, ocr, item('rosters', 'All Class Rosters', Users),
];

export const NAV: Record<Role, NavItem[]> = {
  master_admin: [...admin, item('subadmins', 'Sub-Admins', ShieldCheck)],
  admin,
  teacher: [
    item('dashboard', 'Teacher Dashboard', Home), item('daily', 'myDAV Daily', CalendarDays),
    item('records', 'Records', FileBarChart), item('add-student', 'Add Students', UserPlus),
    item('academics', 'Academics', Award), attendance, ocr, item('notices', 'Post Class Notice', Bell), books,
    item('classes', 'My Classes', Users),
  ],
  student: [
    item('dashboard', 'Student Dashboard', Home), item('daily', 'myDAV Daily', CalendarDays),
    item('academics', 'Academics', FileBarChart), item('attendance', 'Attendance', ClipboardCheck), books,
    item('test', 'Custom Test Generator', FilePen), item('doubt', 'DOUBTIFY', MessageCircleQuestion),
    item('guild', 'Your Guild', Users), item('leaderboard', 'Leaderboard', Award),
    item('notices', 'Notices', Bell), item('profile', 'Profile', User),
  ],
};

for (const role of Object.keys(NAV) as Role[]) NAV[role] = [...NAV[role], item('feedback', 'Feedback', MessageSquare)];

interface Props {
  role: Role; active: PageId; onNavigate: (id: PageId) => void; onLogout: () => void;
  collapsed: boolean; onToggle: () => void; mobileOpen: boolean; onClose: () => void;
}

export default function Sidebar({ role, active, onNavigate, onLogout, collapsed, onToggle, mobileOpen, onClose }: Props) {
  const list = (compact: boolean) => (
    <nav aria-label="Main" className="flex flex-1 flex-col gap-1 overflow-y-auto">
      {NAV[role].map(({ id, label, icon: Icon }) => (
        <button key={id} title={label} aria-label={label} aria-current={id === active ? 'page' : undefined}
          onClick={() => { onNavigate(id); onClose(); }}
          className={`btn justify-start ${id === active ? 'bg-brand text-white' : 'text-brand-deep hover:bg-white'}`}>
          <Icon size={20} className="shrink-0" />{!compact && <span className="text-left">{label}</span>}
        </button>
      ))}
      <button onClick={onLogout} aria-label="Log out" className="btn mt-auto justify-start text-red-700">
        <LogOut size={20} />{!compact && 'Log out'}
      </button>
    </nav>
  );

  return (
    <>
      <aside className={`glass sticky top-3 m-3 hidden h-[calc(100vh-1.5rem)] shrink-0 flex-col gap-2 p-3 md:flex ${collapsed ? 'w-20' : 'w-64'}`}>
        <button onClick={onToggle} className="btn self-end text-brand-deep" aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}>
          {collapsed ? <PanelLeftOpen size={20} /> : <PanelLeftClose size={20} />}
        </button>
        {list(collapsed)}
      </aside>
      {mobileOpen && (
        <div className="fixed inset-0 z-40 bg-brand-deep/40 md:hidden" onClick={onClose}>
          <aside className="flex h-full w-72 flex-col gap-2 bg-sky-base p-3" onClick={(e) => e.stopPropagation()}>
            <button onClick={onClose} className="btn self-end" aria-label="Close menu"><X size={20} /></button>
            {list(false)}
          </aside>
        </div>
      )}
    </>
  );
}
