import { useState } from 'react';
import { RefreshButton } from '../../components/Header';
import FireEmptyState from '../../components/FireEmptyState';
import { Page, identity, norm, normClass, type StudentPageProps } from './shared';

export default function LeaderboardPage(props: StudentPageProps) {
  const { session, data } = props;
  const rows = data?.leaderboard ?? [];
  const me = identity(session, data);
  const [exam, setExam] = useState('');
  const [picked, setPicked] = useState<string | null>(null);

  const time = (v: string) => Date.parse(v) || 0;
  const idOf = (r: (typeof rows)[number]) => r.exam_id || norm(r.exam_name);
  const exams = [...new Map([...rows].sort((a, b) => time(b.exam_date || b.updated_at) - time(a.exam_date || a.updated_at))
    .map((r) => [idOf(r), `${r.exam_name} (${String(r.exam_date || r.updated_at).slice(0, 10)})`])).entries()];
  const activeExam = exams.some(([id]) => id === exam) ? exam : exams[0]?.[0];
  const key = (r: { class: unknown; section: string }) => `${normClass(r.class)}-${norm(r.section)}`;
  // Re-entered marks add a new sheet row, so keep only each student's latest one.
  const latest = new Map<string, (typeof rows)[number]>();
  [...rows].filter((r) => idOf(r) === activeExam)
    .sort((a, b) => time(a.updated_at) - time(b.updated_at))
    .forEach((r) => latest.set(norm(r.student_id), r));
  const inExam = [...latest.values()];
  const groups = [...new Set(inExam.map(key))].sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));
  const mine = key({ class: me.cls, section: me.section });
  const group = picked ?? (groups.includes(mine) ? mine : '');
  const pct = (r: (typeof rows)[number]) => Number(r.max_marks) > 0 ? Math.round((Number(r.total_marks) / Number(r.max_marks)) * 1e6) / 1e4 : 0;
  const list = inExam.filter((r) => !group || key(r) === group).sort((a, b) => pct(b) - pct(a));
  const badge = ['bg-warning text-slate-900', 'bg-slate-300', 'bg-amber-600 text-white'];

  return (
    <Page title="Leaderboard" props={props}>
      <RefreshButton onRefresh={props.onRefresh} loading={props.loading} />
      {!rows.length ? <FireEmptyState /> : (
        <>
          <div className="grid gap-2 sm:grid-cols-2">
            <select className="field" aria-label="Exam" value={activeExam} onChange={(e) => setExam(e.target.value)}>
              {exams.map(([id, label]) => <option key={id} value={id}>{label}</option>)}
            </select>
            <select className="field" aria-label="Class and section" value={group} onChange={(e) => setPicked(e.target.value)}>
              <option value="">All classes</option>
              {groups.map((g) => <option key={g} value={g}>Class {g.toUpperCase()}</option>)}
            </select>
          </div>
          {!list.length && <FireEmptyState title="No scores here" message="Choose another class or exam." />}
          <ol className="space-y-2">
            {list.map((r) => {
              const rank = 1 + list.filter((x) => pct(x) > pct(r)).length;
              const isMe = norm(r.student_id) === norm(session.id);
              return (
                <li key={`${r.student_id}-${key(r)}`} aria-current={isMe ? 'true' : undefined}
                  className={`glass flex items-center gap-3 p-3 ${isMe ? 'ring-2 ring-brand' : ''}`}>
                  <span aria-label={`Rank ${rank}`} className={`grid h-9 w-9 shrink-0 place-items-center rounded-full font-bold ${badge[rank - 1] ?? 'bg-sky-mid'}`}>{rank}</span>
                  <span className="flex-1"><b>{r.student_name}{isMe && ' (you)'}</b><br />Class {r.class}-{r.section}, roll {r.roll}</span>
                  <b>{r.total_marks}/{r.max_marks}</b>
                </li>
              );
            })}
          </ol>
        </>
      )}
    </Page>
  );
}
