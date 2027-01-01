import type { ReactNode } from 'react';
import type { PageId } from '../../components/Sidebar';
import type { AuthSession } from '../../config/api';
import type { AllData, AttendanceRow, Cell } from '../../types';

export interface StudentPageProps {
  session: AuthSession;
  data: AllData | null;
  loading: boolean;
  error: string;
  onRefresh: () => void | Promise<void>;
  onNavigate: (page: PageId) => void;
}

export const norm = (v: unknown) => String(v ?? '').trim().toLowerCase();
export const normClass = (v: unknown) => norm(v).replace(/^class\s*/, '');
/** "Class 7-D", "7 d" and "7D" all become "7d". */
export const classKey = (v: unknown) => norm(v).replace(/^class\s*/, '').replace(/[\s-]/g, '');

const IST = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata', year: 'numeric', month: '2-digit', day: '2-digit' });
/** yyyy-mm-dd in school time for a sheet date cell or date input value. */
export function dayKey(value: string) {
  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) return value;
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? String(value) : IST.format(d);
}

/** One row per date for a student, newest first. The last sheet row for a date wins. */
export function attendanceRecords(rows: AttendanceRow[], id: string) {
  const byDate = new Map<string, AttendanceRow>();
  rows.filter((r) => norm(r.student_id) === norm(id))
    .forEach((r) => byDate.set(dayKey(r.date), { ...r, date: dayKey(r.date), status: norm(r.status).charAt(0).toUpperCase() }));
  return [...byDate.values()].sort((a, b) => b.date.localeCompare(a.date));
}

export const CLASSES = Array.from({ length: 12 }, (_, i) => String(i + 1));

export function identity(session: AuthSession, data: AllData | null) {
  const record = data?.students?.find(
    (s) => norm(s.id) === norm(session.id) || norm(s.admission_no) === norm(session.id)
  );
  return {
    record,
    cls: String(session.class ?? record?.class ?? '').trim(),
    section: String(session.section ?? record?.section ?? '').trim(),
  };
}

/** True when a sheet's class cell targets this student: "7" or "7-D". */
export const forClass = (target: Cell, cls: string, section = '') =>
  !!cls && [classKey(cls), classKey(`${normClass(cls)}${norm(section)}`)].includes(classKey(target));

export function attendanceFor(rows: AttendanceRow[], id: string) {
  const values = attendanceRecords(rows, id).map((r) => r.status.toLowerCase());
  const count = (k: string) => values.filter((v) => v === k).length;
  const p = count('p'), a = count('a'), l = count('l');
  const total = p + a + l;
  return { p, a, l, total, percent: total ? Math.round(((p + l) / total) * 100) : null };
}

export function formatDate(value: string) {
  const d = new Date(value);
  return !value || Number.isNaN(d.getTime())
    ? value
    : d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
}

export function safeUrl(value: string) {
  try {
    const url = new URL(String(value).trim());
    return url.protocol === 'https:' || url.protocol === 'http:' ? url.href : null;
  } catch {
    return null;
  }
}

export const Empty = ({ children }: { children: ReactNode }) => (
  <p className="rounded-2xl bg-white/60 p-4 text-slate-600">{children}</p>
);

export function Page({ title, props, children, standalone = false }: {
  title: string; props: StudentPageProps; children: ReactNode;
  /** Render the content even before school records have loaded. */
  standalone?: boolean;
}) {
  const { data, loading, error, onRefresh } = props;
  return (
    <section className="space-y-4 p-3 pb-24 md:pb-6" aria-busy={loading}>
      <h2 className="text-2xl">{title}</h2>
      {error && (
        <div role="alert" className="glass flex flex-wrap items-center justify-between gap-2 p-4 text-red-700">
          {error}<button className="btn-soft" onClick={onRefresh} disabled={loading}>Try again</button>
        </div>
      )}
      {data || standalone ? children : loading ? <p role="status" className="glass p-6">Loading school records…</p>
        : !error && <button className="btn-primary" onClick={onRefresh}>Load records</button>}
    </section>
  );
}
