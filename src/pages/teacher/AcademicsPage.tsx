import { useRef, useState, type FormEvent } from 'react';
import { useToast } from '../../components/Toast';
import { actorFrom, api } from '../../config/api';
import LeaderboardPage from '../student/LeaderboardPage';
import { Empty, Page, norm, normClass } from '../student/shared';
import { GroupSelect, dayKey, prepareImage, rosterOf, today, useGroup, type TeacherPageProps } from './shared';

type Subject = { subject: string; max: number };
const parseSubjects = (text: string): Subject[] => {
  const found = new Map<string, Subject>();
  text.split(',').forEach((part) => {
    const [name, max] = part.split(':').map((x) => x.trim());
    if (name) found.set(norm(name), { subject: name, max: Number(max || 100) });
  });
  return [...found.values()];
};

export function AcademicsPage(props: TeacherPageProps) {
  const { session, data, onRefresh } = props;
  const picker = useGroup(session.assignedClasses, data);
  const [examId, setExamId] = useState('');
  const [exam, setExam] = useState('');
  const [date, setDate] = useState(today());
  const [text, setText] = useState('English:100, Hindi:100, Maths:100, Science:100, Social Science:100, Computer:50');
  // Typed, loaded and previously confirmed cells. OCR only fills cells that are still empty.
  const [cells, setCells] = useState<Record<string, string>>({});
  const [flags, setFlags] = useState<Record<string, string>>({});
  const [confirmed, setConfirmed] = useState(false);
  const [busy, setBusy] = useState('');
  const [error, setError] = useState('');
  const notify = useToast();

  const group = picker.current?.key ?? '';
  const roster = rosterOf(data, picker.current);
  const subjects = parseSubjects(text);
  const board = (data?.leaderboard ?? []).filter((r) => `${normClass(r.class)}-${norm(r.section)}` === norm(group));
  const exams = [...new Map(board.filter((r) => r.exam_id).map((r) => [r.exam_id as string, r])).values()];
  const k = (id: unknown, s: string) => `${group}|${examId}|${norm(id)}|${s}`;
  const get = (id: unknown, s: string) => cells[k(id, s)] ?? '';
  const bad = (v: string, max: number) => v !== '' && !(Number(v) >= 0 && Number(v) <= max);
  const filled = roster.filter((s) => subjects.some((x) => get(s.id, x.subject) !== ''));
  const total = (id: unknown) => subjects.reduce((sum, x) => sum + Number(get(id, x.subject) || 0), 0);
  const maxTotal = subjects.reduce((sum, x) => sum + x.max, 0);
  const latest = useRef(cells);
  latest.current = cells;

  function open(id: string) {
    setExamId(id); setError(''); setConfirmed(false);
    const row = exams.find((e) => e.exam_id === id);
    if (!row) { setExam(''); setDate(today()); return; }
    setExam(row.exam_name); setDate(dayKey(row.exam_date || row.updated_at).slice(0, 10));
    const saved = (data?.marks ?? []).filter((m) => m.exam_id === id && roster.some((s) => norm(s.id) === norm(m.student_id)));
    setText([...new Map(saved.map((m) => [m.subject, `${m.subject}:${m.max_score}`])).values()].join(', '));
    setCells((c) => ({ ...c, ...Object.fromEntries(saved.map((m) => [`${group}|${id}|${norm(m.student_id)}|${m.subject}`, String(m.score)])) }));
  }

  async function scan(file: File) {
    setBusy('Scanning…'); setError(''); setConfirmed(false);
    try {
      const res = await api.scanMarks({
        ...(await prepareImage(file)), roster: roster.map(({ id, name, roll }) => ({ student_id: id, name, roll })),
        subjects: subjects.map((s) => s.subject),
      }, actorFrom(session));
      const next: Record<string, string> = {}, warn: Record<string, string> = {};
      (res.rows ?? []).forEach((row) => {
        const student = roster.find((s) => norm(s.id) === norm(row.student_id));
        if (!student) return;
        subjects.forEach(({ subject }) => {
          const v = row.scores?.[subject];
          if (v !== undefined && v !== '' && !Number.isNaN(Number(v)) && !latest.current[k(student.id, subject)]) next[k(student.id, subject)] = String(v);
        });
        if (!(Number(row.confidence) >= 0.8)) warn[k(student.id, '')] = row.unclear_reason || 'Low confidence reading';
      });
      if (!Object.keys(next).length) throw new Error('No new marks were read. Filled cells are never overwritten.');
      setCells((c) => ({ ...next, ...c, ...Object.fromEntries(Object.entries(next).filter(([key]) => !c[key])) }));
      setFlags((f) => ({ ...f, ...warn }));
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy('');
    }
  }

  async function save(e: FormEvent) {
    e.preventDefault();
    if (!group || !exam.trim() || !subjects.length || subjects.some((s) => !(s.max > 0))) return setError('Enter the exam name and subjects like Maths:100.');
    if (filled.some((s) => subjects.some((x) => get(s.id, x.subject) === '' || bad(get(s.id, x.subject), x.max)))) {
      return setError('Every started row needs all marks within the maximum. Leave absent students fully blank.');
    }
    setBusy('Saving…'); setError('');
    try {
      const res = await api.saveExamMarks({
        examId, exam_name: exam.trim(), exam_date: date, class_section: group, subjects,
        rows: filled.map((s) => ({ student_id: String(s.id), scores: Object.fromEntries(subjects.map((x) => [x.subject, get(s.id, x.subject)])) })),
      }, actorFrom(session));
      if (res.examId && !examId) {
        // Move the grid to the new ID so a second save updates this exam.
        setCells((c) => ({ ...c, ...Object.fromEntries(Object.entries(c).filter(([key]) => key.startsWith(`${group}||`)).map(([key, v]) => [key.replace('||', `|${res.examId}|`), v])) }));
        setExamId(res.examId);
      }
      notify(`Saved marks for ${filled.length} students`, 'success');
      await onRefresh();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy('');
    }
  }

  const keys = picker.groups.map((g) => norm(g.key));
  const archive = data && { ...data, leaderboard: data.leaderboard.filter((r) => keys.includes(`${normClass(r.class)}-${norm(r.section)}`)) };

  return (
    <>
      <Page title="Academics" props={props}>
        <form onSubmit={save} className="space-y-3">
          <div className="glass grid gap-3 p-4 sm:grid-cols-2">
            <GroupSelect {...picker} setKey={(key) => { picker.setKey(key); setExamId(''); setExam(''); }} disabled={!!busy} />
            <label className="font-bold">Exam
              <select className="field" value={examId} onChange={(e) => open(e.target.value)}>
                <option value="">Create new exam</option>
                {exams.map((e) => <option key={e.exam_id} value={e.exam_id}>{e.exam_name} ({dayKey(e.exam_date || e.updated_at).slice(0, 10)})</option>)}
              </select>
            </label>
            <label className="font-bold">Exam name<input className="field" required value={exam} onChange={(e) => setExam(e.target.value)} /></label>
            <label className="font-bold">Exam date<input className="field" type="date" required value={date} onChange={(e) => setDate(e.target.value)} /></label>
            <label className="font-bold sm:col-span-2">Subjects and maximum marks
              <input className="field" value={text} onChange={(e) => setText(e.target.value)} />
            </label>
            <label className="font-bold sm:col-span-2">Read marks from photo
              <input className="field" type="file" accept="image/*" disabled={!!busy || !roster.length}
                onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ''; if (f) void scan(f); }} />
            </label>
          </div>
          {!roster.length ? <Empty>No students in this class yet.</Empty> : (
            <div className="glass overflow-x-auto p-3">
              <table className="w-full text-left">
                <thead><tr><th>Student</th>{subjects.map((s) => <th key={s.subject} className="px-1">{s.subject} /{s.max}</th>)}<th>Total</th></tr></thead>
                <tbody>
                  {roster.map((s) => (
                    <tr key={String(s.id)} className="border-t border-sky-top align-top">
                      <th scope="row" className="py-2 pr-2">{s.roll}. {s.name}
                        {flags[k(s.id, '')] && <span className="block text-sm text-amber-800">Check: {flags[k(s.id, '')]}</span>}</th>
                      {subjects.map(({ subject, max }) => (
                        <td key={subject} className="p-1">
                          <input type="number" step="any" min="0" max={max} aria-label={`${s.name} ${subject}`} disabled={!!busy}
                            className={`field w-20 px-2 ${bad(get(s.id, subject), max) ? 'border-alert' : ''}`} value={get(s.id, subject)}
                            onChange={(e) => { setConfirmed(false); setCells((c) => ({ ...c, [k(s.id, subject)]: e.target.value })); }} />
                        </td>
                      ))}
                      <td className="py-2 font-bold">{filled.includes(s) ? `${total(s.id)}/${maxTotal}` : '-'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          <label className="flex gap-2 font-bold"><input type="checkbox" checked={confirmed} onChange={(e) => setConfirmed(e.target.checked)} />I checked these marks, including any flagged rows</label>
          {error && <p role="alert" className="glass p-4 text-red-700">{error}</p>}
          <button className="btn-primary w-full" disabled={!!busy || !filled.length || !confirmed}>{busy || `Save marks (${filled.length})`}</button>
        </form>
      </Page>
      <LeaderboardPage {...props} data={archive} />
    </>
  );
}

export default AcademicsPage;
