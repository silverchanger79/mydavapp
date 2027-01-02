import { useState, type FormEvent } from 'react';
import { RefreshButton } from '../components/Header';
import { useToast } from '../components/Toast';
import { actorFrom, api } from '../config/api';
import type { HomeworkRow } from '../types';
import { Empty, Page, forClass, formatDate, identity, norm, type StudentPageProps } from './student/shared';
import OcrAttendancePage from './teacher/OcrAttendancePage';
import { GroupSelect, dayKey, prepareImage, today, useGroup } from './teacher/shared';

const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
const weekday = (date: string) => new Date(`${date}T12:00:00`).toLocaleDateString('en-US', { weekday: 'long' });
type Period = { day: string; period: string; subject: string; time: string };
type Task = { task: string; due_date: string };

function DateField({ date, set }: { date: string; set: (d: string) => void }) {
  return (
    <label className="block font-bold">Date: {weekday(date)}
      <input className="field" type="date" value={date} onChange={(e) => e.target.value && set(e.target.value)} />
    </label>
  );
}

function StudentDaily(props: StudentPageProps) {
  const { session, data, loading, onRefresh } = props;
  const { cls, section } = identity(session, data);
  const [date, setDate] = useState(today());
  const periods = (data?.timetable ?? []).filter((t) => forClass(t.class, cls, section) && norm(t.day) === norm(weekday(date)))
    .sort((a, b) => Number(a.period) - Number(b.period));
  const homework = (data?.homework ?? []).filter((h) => forClass(h.class, cls, section) && dayKey(h.date) === date);
  const mark = [...(data?.attendance ?? [])].reverse().find((a) => norm(a.student_id) === norm(session.id) && dayKey(a.date) === date);
  const label: Record<string, string> = { p: 'Present', a: 'Absent', l: 'Late' };

  return (
    <Page title="myDAV Daily" props={props}>
      <div className="flex flex-wrap items-end gap-3"><DateField date={date} set={setDate} /><RefreshButton onRefresh={onRefresh} loading={loading} /></div>
      <p className="glass p-4 font-bold">Attendance: {mark ? label[norm(mark.status).charAt(0)] ?? mark.status : 'Not marked'}</p>
      <h3 className="text-lg">Timetable</h3>
      {!periods.length && <Empty>No periods for this day.</Empty>}
      <ul className="glass divide-y divide-sky-top px-4">{periods.map((t) => <li key={String(t.period)} className="py-2">Period {t.period}: <b>{t.subject}</b> {t.time}</li>)}</ul>
      <h3 className="text-lg">Homework</h3>
      {!homework.length && <Empty>No homework added for this day.</Empty>}
      {homework.map((h) => (
        <article key={h.subject} className="glass p-4">
          <b>{h.subject}</b><p className="whitespace-pre-wrap">{h.task}</p>
          {h.due_date && <p className="text-sm">Due {formatDate(h.due_date)}</p>}
        </article>
      ))}
    </Page>
  );
}

function Timetable({ props, group }: { props: StudentPageProps; group: string }) {
  const saved = (props.data?.timetable ?? []).filter((t) => norm(t.class) === norm(group));
  const version = String(saved[0]?.updated_at ?? '');
  const [draft, setDraft] = useState<{ base: string; rows: Period[] } | null>(null);
  const [busy, setBusy] = useState(false);
  const notify = useToast();
  const list: Period[] = draft?.rows ?? saved.map((t) => ({ day: t.day, period: String(t.period), subject: t.subject, time: t.time }));
  const edit = (rows: Period[]) => setDraft({ base: draft?.base ?? version, rows });

  async function save(e: FormEvent) {
    e.preventDefault();
    if (!draft) return;
    setBusy(true);
    try {
      await api.upsertTimetable({ class_section: group, base_updated_at: draft.base, rows: draft.rows }, actorFrom(props.session));
      await props.onRefresh();
      setDraft(null);
      notify('Timetable saved', 'success');
    } catch (err) {
      notify((err as Error).message, 'error');
    } finally {
      setBusy(false);
    }
  }

  return (
    <details className="glass p-4">
      <summary className="cursor-pointer font-bold">Timetable for class {group} ({list.length} periods)</summary>
      <form onSubmit={save} className="mt-3 space-y-2">
        {list.map((r, i) => {
          const change = (patch: Partial<Period>) => edit(list.map((x, j) => (j === i ? { ...x, ...patch } : x)));
          return (
            <div key={i} className="grid grid-cols-2 gap-2 sm:grid-cols-5">
              <select className="field" aria-label="Day" value={r.day} onChange={(e) => change({ day: e.target.value })}>{DAYS.map((d) => <option key={d}>{d}</option>)}</select>
              <input className="field" aria-label="Period number" type="number" min="1" required value={r.period} onChange={(e) => change({ period: e.target.value })} />
              <input className="field" aria-label="Subject" placeholder="Subject" required value={r.subject} onChange={(e) => change({ subject: e.target.value })} />
              <input className="field" aria-label="Time" placeholder="9:00 - 9:40" value={r.time} onChange={(e) => change({ time: e.target.value })} />
              <button type="button" className="btn-soft" onClick={() => edit(list.filter((_, j) => j !== i))}>Remove</button>
            </div>
          );
        })}
        <div className="flex flex-wrap gap-2">
          <button type="button" className="btn-soft" onClick={() => edit([...list, { day: 'Monday', period: String(list.length + 1), subject: '', time: '' }])}>Add period</button>
          <button className="btn-primary" disabled={busy || !draft || !list.length}>Save timetable</button>
          {draft && <button type="button" className="btn-soft" onClick={() => setDraft(null)}>Discard changes</button>}
        </div>
      </form>
    </details>
  );
}

function HomeworkBlock({ props, group, date }: { props: StudentPageProps; group: string; date: string }) {
  const { data, session, onRefresh } = props;
  const routine = [...new Set((data?.timetable ?? []).filter((t) => norm(t.class) === norm(group) && norm(t.day) === norm(weekday(date))).map((t) => t.subject))];
  const saved = (data?.homework ?? []).filter((h: HomeworkRow) => norm(h.class) === norm(group) && dayKey(h.date) === date);
  const [draft, setDraft] = useState<Record<string, Task>>({});
  const [busy, setBusy] = useState('');
  const notify = useToast();
  const subjects = [...new Set([...routine, ...saved.map((h) => h.subject), ...Object.keys(draft)])];
  const value = (s: string): Task => draft[s] ?? {
    task: saved.find((h) => h.subject === s)?.task ?? '', due_date: dayKey(saved.find((h) => h.subject === s)?.due_date ?? ''),
  };

  async function scan(file: File) {
    setBusy('Reading photo…');
    try {
      const res = await api.scanHomework({ ...(await prepareImage(file)), subjects: routine }, actorFrom(session));
      const next: Record<string, Task> = {};
      (res.rows ?? []).forEach((r) => {
        const subject = routine.find((s) => norm(s) === norm(r.subject));
        if (subject && r.task) next[subject] = { task: r.task, due_date: r.due_date || '' };
      });
      if (!Object.keys(next).length) throw new Error('No homework matched today’s subjects.');
      setDraft((d) => ({ ...d, ...next }));
      notify('Check the entries, then save', 'info');
    } catch (err) {
      notify((err as Error).message, 'error');
    } finally {
      setBusy('');
    }
  }

  async function save() {
    setBusy('Saving…');
    try {
      await api.addHomework({ class_section: group, date, entries: Object.entries(draft).map(([subject, v]) => ({ subject, ...v })) }, actorFrom(session));
      await onRefresh();
      setDraft({});
      notify('Homework saved', 'success');
    } catch (err) {
      notify((err as Error).message, 'error');
    } finally {
      setBusy('');
    }
  }

  return (
    <div className="glass space-y-3 p-4">
      <h3 className="text-lg">Homework</h3>
      {!routine.length && <Empty>Add this day’s subjects to the timetable first.</Empty>}
      {routine.length > 0 && (
        <label className="block font-bold">Upload homework photo
          <input className="field" type="file" accept="image/*" disabled={!!busy}
            onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ''; if (f) void scan(f); }} />
        </label>
      )}
      {subjects.map((s) => (
        <label key={s} className="block font-bold">{s}{!routine.includes(s) && ' (Unmapped subject — fix in Records)'}
          <textarea className="field" rows={2} value={value(s).task} onChange={(e) => setDraft({ ...draft, [s]: { ...value(s), task: e.target.value } })} />
          <input className="field mt-1" type="date" aria-label={`${s} due date`} value={value(s).due_date} onChange={(e) => setDraft({ ...draft, [s]: { ...value(s), due_date: e.target.value } })} />
        </label>
      ))}
      <button className="btn-primary" disabled={!!busy || !Object.keys(draft).length} onClick={save}>{busy || 'Save homework'}</button>
    </div>
  );
}

function TeacherDaily(props: StudentPageProps) {
  const picker = useGroup(props.session.assignedClasses, props.data);
  const [date, setDate] = useState(today());
  const [attendance, setAttendance] = useState(false);
  const group = picker.current?.key;

  return (
    <Page title="myDAV Daily" props={props}>
      <div className="flex flex-wrap items-end gap-3">
        <GroupSelect {...picker} /><DateField date={date} set={setDate} /><RefreshButton onRefresh={props.onRefresh} loading={props.loading} />
      </div>
      {!group ? <Empty>No class is assigned to you yet.</Empty> : (
        <>
          <Timetable key={`t-${group}`} props={props} group={group} />
          <div className="glass flex flex-wrap items-center gap-3 p-4">
            <b className="flex-1">Attendance: {weekday(today())}, {formatDate(today())}</b>
            <button className="btn-primary" aria-expanded={attendance} onClick={() => setAttendance(!attendance)}>{attendance ? 'Close attendance' : 'Add Attendance'}</button>
            <button className="btn-soft" onClick={() => props.onNavigate('attendance')}>Edit saved attendance</button>
          </div>
          {attendance && <OcrAttendancePage {...props} />}
          <HomeworkBlock key={`h-${group}-${date}`} props={props} group={group} date={date} />
        </>
      )}
    </Page>
  );
}

export function DailyPage(props: StudentPageProps) {
  return props.session.role === 'student' ? <StudentDaily {...props} /> : <TeacherDaily {...props} />;
}

export default DailyPage;
