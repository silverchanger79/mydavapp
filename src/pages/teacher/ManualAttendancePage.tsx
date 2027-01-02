import { useState } from 'react';
import { useToast } from '../../components/Toast';
import { actorFrom, api } from '../../config/api';
import { Empty, Page, formatDate, norm } from '../student/shared';
import { GroupSelect, StatusPicker, dayKey, rosterOf, today, useGroup, type Status, type TeacherPageProps } from './shared';

type Edit = { status?: Status; remarks?: string };

export default function ManualAttendancePage(props: TeacherPageProps) {
  const { session, data, onRefresh, onNavigate } = props;
  const [adding, setAdding] = useState(false);
  const picker = useGroup(session.assignedClasses, data);
  const [date, setDate] = useState(today());
  const [query, setQuery] = useState('');
  // Keyed by date and student so edits never carry over to another day.
  const [edits, setEdits] = useState<Record<string, Edit>>({});
  const [busy, setBusy] = useState(false);
  const notify = useToast();

  const roster = rosterOf(data, picker.current);
  const saved = new Map((data?.attendance ?? []).filter((a) => dayKey(a.date) === date)
    .map((a) => [norm(a.student_id), a]));
  const key = (id: unknown) => `${date}|${norm(id)}`;
  const value = (id: unknown) => {
    const edit = edits[key(id)], old = saved.get(norm(id));
    return {
      status: edit?.status ?? (old?.status.trim().charAt(0).toUpperCase() || undefined),
      remarks: edit?.remarks ?? old?.remarks ?? '',
    };
  };
  const change = (id: unknown, patch: Edit) =>
    setEdits((all) => ({ ...all, [key(id)]: { ...all[key(id)], ...patch } }));
  const pending = roster.filter((s) => edits[key(s.id)] && value(s.id).status);

  const history = picker.groups.flatMap((g) => {
    const ids = new Set(rosterOf(data, g).map((s) => norm(s.id)));
    const days = new Map<string, Map<string, string>>();
    (data?.attendance ?? []).filter((a) => ids.has(norm(a.student_id))).forEach((a) => {
      const day = dayKey(a.date);
      const marks = days.get(day) ?? new Map<string, string>();
      days.set(day, marks.set(norm(a.student_id), a.status.trim().charAt(0).toUpperCase()));
    });
    return [...days].map(([day, marks]) => ({ day, group: g.key, marks: [...marks.values()] }));
  }).sort((a, b) => b.day.localeCompare(a.day) || a.group.localeCompare(b.group));
  const isSaved = history.some((h) => h.day === date && h.group === picker.current?.key);

  async function save() {
    setBusy(true);
    let done = 0, failure = '';
    for (const s of pending) {
      const v = value(s.id);
      const call = saved.has(norm(s.id)) ? api.updateAttendance : api.addAttendance;
      try {
        await call({ date, student_id: String(s.id), status: v.status!, remarks: v.remarks || 'Manual' }, actorFrom(session));
        done++;
      } catch (err) {
        failure = (err as Error).message;
        break;
      }
    }
    await onRefresh();
    if (failure) notify(`Saved ${done} of ${pending.length}. ${failure}`, 'error');
    else {
      setEdits({});
      notify(`Saved attendance for ${done}`, 'success');
    }
    setBusy(false);
  }

  return (
    <Page title="Manual Attendance" props={props}>
      <button className="btn-primary" aria-expanded={adding} onClick={() => setAdding(!adding)}>+ New Attendance</button>
      {adding && (
        <div className="flex flex-wrap gap-2">
          <button className="btn-soft" onClick={() => { setDate(today()); setEdits({}); setQuery(''); setAdding(false); }}>Manual entry</button>
          <button className="btn-soft" onClick={() => onNavigate('ocr')}>Photo OCR scan</button>
        </div>
      )}
      <div className="glass grid gap-3 p-4 sm:grid-cols-3">
        <label className="font-bold">Date
          <input className="field" type="date" max={today()} value={date} disabled={busy} onChange={(e) => e.target.value && setDate(e.target.value)} />
        </label>
        <GroupSelect {...picker} disabled={busy} />
        <label className="font-bold">Find student
          <input className="field" type="search" value={query} onChange={(e) => setQuery(e.target.value)} />
        </label>
      </div>
      {!roster.length ? <Empty>No students in this class yet.</Empty> : (
        <>
          {isSaved && (
            <p role="status" className="glass border-2 border-brand p-4 font-bold text-brand-deep">
              Saved records loaded — edit any student and click Update Attendance
            </p>
          )}
          <button className="btn-soft" disabled={busy}
            onClick={() => roster.filter((s) => !value(s.id).status).forEach((s) => change(s.id, { status: 'P' }))}>
            Mark unmarked as present
          </button>
          <ul className="space-y-2">
            {roster.filter((s) => norm(`${s.name} ${s.roll}`).includes(norm(query))).map((s) => (
              <li key={String(s.id)} className="glass flex flex-wrap items-center gap-3 p-3">
                <span className="min-w-[10rem] flex-1"><b>{s.name}</b><br />Roll {s.roll}</span>
                <StatusPicker label={s.name} value={value(s.id).status} disabled={busy} onChange={(status) => change(s.id, { status })} />
                <input className="field sm:w-56" aria-label={`Remarks for ${s.name}`} placeholder="Remarks" disabled={busy}
                  value={value(s.id).remarks} onChange={(e) => change(s.id, { remarks: e.target.value })} />
              </li>
            ))}
          </ul>
          <button className="btn-primary w-full" onClick={save} disabled={busy || !pending.length}>
            {busy ? 'Saving…' : `${isSaved ? 'Update' : 'Save'} Attendance (${pending.length})`}
          </button>
        </>
      )}
      <h3 className="text-xl">Saved Attendance History</h3>
      {!history.length && <Empty>No saved dates for your classes yet.</Empty>}
      <ul className="space-y-2">
        {history.map(({ day, group, marks }) => (
          <li key={`${day}-${group}`}>
            <button className="glass flex w-full items-center gap-3 p-3 text-left" disabled={busy}
              onClick={() => { picker.setKey(group); setDate(day); setQuery(''); window.scrollTo(0, 0); }}>
              <span className="flex-1"><b>{formatDate(day)}, class {group}</b><br />
                P {marks.filter((m) => m === 'P').length}, A {marks.filter((m) => m === 'A').length}, L {marks.filter((m) => m === 'L').length}</span>
              <span className="font-bold text-brand">View / Edit</span>
            </button>
          </li>
        ))}
      </ul>
    </Page>
  );
}
