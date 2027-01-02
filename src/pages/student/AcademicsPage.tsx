import { RefreshButton } from '../../components/Header';
import { dayKey } from '../teacher/shared';
import { Empty, Page, attendanceFor, formatDate, norm, type StudentPageProps } from './shared';

export function AcademicsPage(props: StudentPageProps) {
  const { session, data, loading, onRefresh } = props;
  const mine = (data?.attendance ?? []).filter((a) => norm(a.student_id) === norm(session.id));
  const months = [...new Set(mine.map((a) => dayKey(a.date).slice(0, 7)))].sort().reverse();
  const exams = (data?.leaderboard ?? []).filter((r) => norm(r.student_id) === norm(session.id))
    .sort((a, b) => String(b.exam_date || b.updated_at).localeCompare(String(a.exam_date || a.updated_at)));

  return (
    <Page title="Academics" props={props}>
      <RefreshButton onRefresh={onRefresh} loading={loading} />
      <h3 className="text-lg">Attendance by month</h3>
      {!months.length && <Empty>No attendance records yet.</Empty>}
      <ul className="grid gap-2 sm:grid-cols-2">
        {months.map((m) => {
          const a = attendanceFor(mine.filter((x) => dayKey(x.date).startsWith(m)), session.id);
          return (
            <li key={m} className="glass p-4">
              <b>{new Date(`${m}-15`).toLocaleDateString('en-IN', { month: 'long', year: 'numeric' })}: {a.percent ?? 0}%</b>
              <p>Present {a.p}, Absent {a.a}, Late {a.l}</p>
            </li>
          );
        })}
      </ul>
      <h3 className="text-lg">Exam marks</h3>
      {!exams.length && <Empty>No exam marks yet.</Empty>}
      {exams.map((e) => (
        <article key={e.exam_id || e.exam_name} className="glass p-4">
          <b>{e.exam_name}</b>: {e.total_marks}/{e.max_marks} <span className="text-sm">{formatDate(e.exam_date || e.updated_at)}</span>
          <ul>
            {(data?.marks ?? []).filter((m) => norm(m.student_id) === norm(session.id) && (e.exam_id ? m.exam_id === e.exam_id : m.exam === e.exam_name))
              .map((m) => <li key={m.subject}>{m.subject}: {m.score}/{m.max_score}</li>)}
          </ul>
        </article>
      ))}
    </Page>
  );
}

export default AcademicsPage;
