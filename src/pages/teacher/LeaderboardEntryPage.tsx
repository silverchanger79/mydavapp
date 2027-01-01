import { useState, type FormEvent } from 'react';
import { RefreshButton } from '../../components/Header';
import { useToast } from '../../components/Toast';
import { actorFrom, api } from '../../config/api';
import { Empty, Page, norm, normClass } from '../student/shared';
import { GroupSelect, dayKey, rosterOf, today, useGroup, type TeacherPageProps } from './shared';

export function LeaderboardEntryPage(props: TeacherPageProps) {
  const { session, data, loading, onRefresh } = props;
  const picker = useGroup(session.assignedClasses, data);
  const notify = useToast();

  const [examId, setExamId] = useState('');
  const [name, setName] = useState('');
  const [date, setDate] = useState(today());
  const [subject, setSubject] = useState('');
  const [max, setMax] = useState('100');
  const [edits, setEdits] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const group = picker.current?.key ?? '';
  const roster = rosterOf(data, picker.current);

  const exams = [
    ...new Map(
      (data?.leaderboard ?? [])
        .filter((r) => r.exam_id && `${normClass(r.class)}-${norm(r.section)}` === norm(group))
        .map((r) => [r.exam_id as string, r])
    ).values(),
  ];
  const examMarks = examId ? (data?.marks ?? []).filter((m) => m.exam_id === examId) : [];
  const subjectMarks = examMarks.filter((m) => norm(m.subject) === norm(subject));
  const subjects = [...new Set(examMarks.map((m) => m.subject))];

  // A saved subject keeps its maximum, so every student is marked out of the same number.
  const lockedMax = subjectMarks[0]?.max_score;
  const limit = Number(lockedMax ?? max);

  const keyOf = (id: unknown) => `${group}|${examId}|${norm(subject)}|${norm(id)}`;
  const savedScore = (id: unknown) =>
    String(subjectMarks.find((m) => norm(m.student_id) === norm(id))?.score ?? '');
  const valueOf = (id: unknown) => edits[keyOf(id)] ?? savedScore(id);
  const isBad = (value: string) => value !== '' && !(Number(value) >= 0 && Number(value) <= limit);
  const changed = roster.filter((s) => edits[keyOf(s.id)] !== undefined && valueOf(s.id) !== savedScore(s.id));

  function selectExam(id: string) {
    const exam = exams.find((e) => e.exam_id === id);
    setExamId(id);
    setName(exam?.exam_name ?? '');
    setDate(exam ? dayKey(exam.exam_date || exam.updated_at).slice(0, 10) : today());
    setSubject('');
    setError('');
  }

  async function save(e: FormEvent) {
    e.preventDefault();
    if (!group) return setError('Choose an assigned class.');
    if (!name.trim() || !subject.trim() || !date) return setError('Enter the exam name, subject and date.');
    if (!(limit > 0)) return setError('Maximum marks must be above 0.');
    if (changed.some((s) => valueOf(s.id) === '' || isBad(valueOf(s.id)))) {
      return setError(`Enter marks from 0 to ${limit}. A saved mark cannot be left blank.`);
    }

    // The backend calculates the total from the subjects sent, so each student's
    // other saved subjects are sent again. Students with the same set share a request.
    const current = subjects.find((s) => norm(s) === norm(subject)) ?? subject.trim();
    const batches = new Map<
      string,
      {
        subjects: { subject: string; max: number }[];
        rows: { student_id: string; scores: Record<string, string> }[];
        keys: string[];
      }
    >();

    for (const student of changed) {
      const others = examMarks.filter(
        (m) => norm(m.student_id) === norm(student.id) && norm(m.subject) !== norm(current)
      );
      const list = [
        ...others.map((m) => ({ subject: m.subject, max: Number(m.max_score) })),
        { subject: current, max: limit },
      ].sort((a, b) => a.subject.localeCompare(b.subject));
      const batchKey = JSON.stringify(list);
      const batch = batches.get(batchKey) ?? { subjects: list, rows: [], keys: [] };
      batch.rows.push({
        student_id: String(student.id),
        scores: {
          ...Object.fromEntries(others.map((m) => [m.subject, String(m.score)])),
          [current]: valueOf(student.id),
        },
      });
      batch.keys.push(keyOf(student.id));
      batches.set(batchKey, batch);
    }

    setBusy(true);
    setError('');
    let id = examId;
    try {
      for (const batch of batches.values()) {
        const res = await api.saveExamMarks(
          {
            examId: id,
            exam_name: name.trim(),
            exam_date: date,
            class_section: group,
            subjects: batch.subjects,
            rows: batch.rows,
          },
          actorFrom(session)
        );
        id = res.examId ?? id;
        setEdits((all) => Object.fromEntries(Object.entries(all).filter(([k]) => !batch.keys.includes(k))));
      }
      notify(`Saved marks for ${changed.length} students`, 'success');
    } catch (err) {
      setError((err as Error).message);
    } finally {
      await onRefresh();
      setExamId(id);
      setBusy(false);
    }
  }

  return (
    <Page title="Leaderboard Marks" props={props}>
      <RefreshButton onRefresh={onRefresh} loading={loading} />

      <form onSubmit={save} className="space-y-3">
        <div className="glass grid gap-3 p-4 sm:grid-cols-2">
          <GroupSelect
            {...picker}
            setKey={(key) => {
              picker.setKey(key);
              selectExam('');
            }}
            disabled={busy}
          />
          <label className="font-bold">
            Saved exam
            <select className="field" value={examId} disabled={busy} onChange={(e) => selectExam(e.target.value)}>
              <option value="">Create new exam</option>
              {exams.map((e) => (
                <option key={e.exam_id} value={e.exam_id}>
                  {e.exam_name} ({dayKey(e.exam_date || e.updated_at).slice(0, 10)})
                </option>
              ))}
            </select>
          </label>
          <label className="font-bold">
            Exam/test name
            <input className="field" required value={name} disabled={busy || !!examId} onChange={(e) => setName(e.target.value)} />
          </label>
          <label className="font-bold">
            Date
            <input className="field" type="date" required value={date} disabled={busy || !!examId} onChange={(e) => setDate(e.target.value)} />
          </label>
          <label className="font-bold">
            Subject
            <input className="field" required list="exam-subjects" value={subject} disabled={busy} onChange={(e) => setSubject(e.target.value)} />
            <datalist id="exam-subjects">
              {subjects.map((s) => (
                <option key={s} value={s} />
              ))}
            </datalist>
          </label>
          <label className="font-bold">
            Maximum marks
            <input
              className="field"
              type="number"
              min="1"
              step="any"
              required
              value={lockedMax !== undefined ? String(lockedMax) : max}
              disabled={busy || lockedMax !== undefined}
              onChange={(e) => setMax(e.target.value)}
            />
          </label>
        </div>

        {!roster.length ? (
          <Empty>No students in this class yet.</Empty>
        ) : !subject.trim() ? (
          <Empty>Enter a subject to start entering marks.</Empty>
        ) : (
          <ul className="space-y-2">
            {roster.map((s) => (
              <li key={String(s.id)} className="glass flex items-center gap-3 p-3">
                <span className="flex-1">
                  <b>{s.name}</b>
                  <br />
                  Roll {s.roll}
                </span>
                <input
                  className={`field w-28 ${isBad(valueOf(s.id)) ? 'border-alert' : ''}`}
                  type="number"
                  min="0"
                  max={limit}
                  step="any"
                  aria-label={`Marks for ${s.name}`}
                  aria-invalid={isBad(valueOf(s.id))}
                  value={valueOf(s.id)}
                  disabled={busy}
                  onChange={(e) => setEdits((all) => ({ ...all, [keyOf(s.id)]: e.target.value }))}
                />
              </li>
            ))}
          </ul>
        )}

        {error && (
          <p role="alert" className="glass p-4 text-red-700">
            {error}
          </p>
        )}
        <button className="btn-primary w-full" disabled={busy || !changed.length || !subject.trim()}>
          {busy ? 'Saving…' : `Save marks (${changed.length})`}
        </button>
      </form>
    </Page>
  );
}

export default LeaderboardEntryPage;
