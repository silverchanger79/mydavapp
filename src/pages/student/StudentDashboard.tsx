import { useState } from 'react';
import { NAV } from '../../components/Sidebar';
import ConnectTeacher from '../../components/ConnectTeacher';
import { Empty, Page, attendanceFor, forClass, formatDate, identity, norm, type StudentPageProps } from './shared';

const Panel = ({ title, rows }: { title: string; rows: string[] }) => (
  <article className="glass p-4">
    <h3 className="mb-2 text-lg">{title}</h3>
    {rows.length ? (
      <ul className="max-h-48 divide-y divide-sky-top overflow-y-auto">
        {rows.map((r, i) => <li key={i} className="py-2">{r}</li>)}
      </ul>
    ) : <Empty>Nothing to show yet.</Empty>}
  </article>
);

export default function StudentDashboard(props: StudentPageProps) {
  const { session, data, onNavigate } = props;
  const { cls, section } = identity(session, data);
  const att = attendanceFor(data?.attendance ?? [], session.id);
  const table = (data?.timetable ?? []).filter((t) => forClass(t.class, cls, section));
  const days = [...new Set(table.map((t) => String(t.day).trim()))];
  const today = new Date().toLocaleDateString('en-US', { weekday: 'long' });
  const [picked, setPicked] = useState('');
  const day = picked || days.find((d) => norm(today).startsWith(norm(d))) || days[0] || '';

  return (
    <Page title={`Hello, ${session.name}`} props={props}>
      <p className="flex flex-wrap gap-2 font-bold">
        <span className="rounded-full bg-white px-3 py-1">ID {session.id}</span>
        <span className="rounded-full bg-brand px-3 py-1 text-white">Class {cls || '?'}{section && `-${section}`}</span>
      </p>
      <article className="glass p-4">
        <h3 className="text-lg">Attendance</h3>
        {att.percent === null ? <Empty>No attendance records yet.</Empty> : (
          <>
            <p className="font-display text-4xl text-brand-deep">{att.percent}%</p>
            <p><b className="text-emerald-700">Present {att.p}</b>, <b className="text-red-700">Absent {att.a}</b>, <b className="text-amber-700">Late {att.l}</b></p>
            <p className="text-sm text-slate-600">Days recorded: {att.total}. Late counts as attended.</p>
          </>
        )}
      </article>
      <ConnectTeacher session={session} />
      <nav aria-label="Student tools" className="grid grid-cols-2 gap-3 lg:grid-cols-3">
        {NAV.student.filter((n) => !['dashboard', 'profile'].includes(n.id)).map(({ id, label, icon: Icon }) => (
          <button key={id} className="glass flex flex-col items-center gap-2 p-4 font-bold text-brand-deep" onClick={() => onNavigate(id)}>
            <Icon />{label}
          </button>
        ))}
      </nav>
      <div className="grid gap-3 lg:grid-cols-2">
        <Panel title="Homework" rows={(data?.homework ?? []).filter((h) => forClass(h.class, cls, section)).reverse()
          .map((h) => `${h.subject}: ${h.task} (due ${formatDate(h.due_date) || 'not set'})`)} />
        <Panel title="Marks" rows={(data?.marks ?? []).filter((m) => norm(m.student_id) === norm(session.id))
          .map((m) => `${m.exam}, ${m.subject}: ${m.score}/${m.max_score}`)} />
        <Panel title="Parent-teacher meetings" rows={(data?.ptm ?? []).filter((p) => forClass(p.class, cls, section))
          .map((p) => `${formatDate(p.date)}, ${p.time}, room ${p.room}. ${p.remarks ?? ''}`)} />
        <div className="space-y-2">
          {days.length > 0 && (
            <label className="block font-bold">Timetable day
              <select className="field mt-1" value={day} onChange={(e) => setPicked(e.target.value)}>
                {days.map((d) => <option key={d}>{d}</option>)}
              </select>
            </label>
          )}
          <Panel title="Timetable" rows={table.filter((t) => String(t.day).trim() === day)
            .map((t) => `Period ${t.period}: ${t.subject} (${t.time})`)} />
        </div>
      </div>
    </Page>
  );
}
