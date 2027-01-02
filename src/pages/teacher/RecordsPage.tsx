import { useState } from 'react';
import { RefreshButton } from '../../components/Header';
import { useToast } from '../../components/Toast';
import { actorFrom, api } from '../../config/api';
import type { HomeworkRow } from '../../types';
import { Empty, Page, formatDate, norm } from '../student/shared';
import { GroupSelect, dayKey, rosterOf, useGroup, type TeacherPageProps } from './shared';

function HomeworkRecord({ row, subjects, props }: { row: HomeworkRow; subjects: string[]; props: TeacherPageProps }) {
  const [subject, setSubject] = useState(row.subject);
  const [task, setTask] = useState(row.task);
  const [busy, setBusy] = useState(false);
  const notify = useToast();
  const unmapped = subjects.length > 0 && !subjects.some((s) => norm(s) === norm(row.subject));

  async function save() {
    setBusy(true);
    try {
      await api.addHomework({
        class_section: String(row.class), date: dayKey(row.date),
        entries: [{ subject, task, due_date: row.due_date ? dayKey(row.due_date) : '', original_subject: row.subject }],
      }, actorFrom(props.session));
      await props.onRefresh();
      notify('Homework updated', 'success');
    } catch (err) {
      notify((err as Error).message, 'error');
    } finally {
      setBusy(false);
    }
  }

  return (
    <li className="glass space-y-2 p-3">
      <p className="font-bold">{formatDate(row.date)}: {row.subject}</p>
      {unmapped && <p className="font-bold text-amber-800">Unmapped subject — fix in Records</p>}
      <select className="field" aria-label="Subject" value={subject} onChange={(e) => setSubject(e.target.value)}>
        {[...new Set([row.subject, ...subjects])].map((s) => <option key={s}>{s}</option>)}
      </select>
      <textarea className="field" aria-label="Homework" rows={2} value={task} onChange={(e) => setTask(e.target.value)} />
      <button className="btn-soft" disabled={busy || !task.trim() || (task === row.task && subject === row.subject)} onClick={save}>Save change</button>
    </li>
  );
}

export function RecordsPage(props: TeacherPageProps) {
  const { session, data, loading, onRefresh } = props;
  const picker = useGroup(session.assignedClasses, data);
  const [open, setOpen] = useState(false);
  const group = picker.current?.key ?? '';

  const ids = new Set(rosterOf(data, picker.current).map((s) => norm(s.id)));
  const rows = (data?.attendance ?? []).filter((a) => ids.has(norm(a.student_id)));
  const latest = rows.map((a) => dayKey(a.date)).sort().pop();
  const marks = new Map(rows.filter((a) => dayKey(a.date) === latest).map((a) => [norm(a.student_id), norm(a.status).charAt(0)]));
  const count = (k: string) => [...marks.values()].filter((v) => v === k).length;
  const present = count('p'), absent = count('a'), late = count('l');
  const homework = (data?.homework ?? []).filter((h) => norm(h.class) === norm(group)).sort((a, b) => dayKey(b.date).localeCompare(dayKey(a.date)));
  const newest = homework.filter((h) => dayKey(h.date) === dayKey(homework[0]?.date ?? ''));
  const subjects = [...new Set((data?.timetable ?? []).filter((t) => norm(t.class) === norm(group)).map((t) => t.subject))];

  return (
    <Page title="Records" props={props}>
      <div className="flex flex-wrap items-end gap-3"><GroupSelect {...picker} /><RefreshButton onRefresh={onRefresh} loading={loading} /></div>
      <button className="btn-primary" aria-expanded={open} onClick={() => setOpen(!open)}>Attendance Record</button>
      {open && (
        <div className="glass p-4">
          {!latest ? <Empty>No attendance saved for this class yet.</Empty> : (
            <>
              <p className="font-bold">{formatDate(latest)}</p>
              <p>Present <b>{present}</b>, Absent <b>{absent}</b>, Late <b>{late}</b></p>
              <p>Attendance <b>{Math.round(((present + late) / (marks.size || 1)) * 100)}%</b> of {marks.size} marked (late counts as attended)</p>
            </>
          )}
          <h3 className="mt-3 text-lg">Latest Homework</h3>
          {!newest.length && <p>No homework added yet.</p>}
          <ul>{newest.map((h) => <li key={h.subject}><b>{h.subject}</b>: {h.task} ({formatDate(h.date)})</li>)}</ul>
        </div>
      )}
      <h3 className="text-xl">Homework Records</h3>
      {!homework.length && <Empty>No past homework.</Empty>}
      <ul className="space-y-2">
        {homework.slice(0, 40).map((h) => <HomeworkRecord key={`${group}-${dayKey(h.date)}-${h.subject}-${h.task}`} row={h} subjects={subjects} props={props} />)}
      </ul>
    </Page>
  );
}

export default RecordsPage;
