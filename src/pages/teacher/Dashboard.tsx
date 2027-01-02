import TeacherContacts from '../../components/TeacherContacts';
import { NAV } from '../../components/Sidebar';
import { Empty, Page, norm } from '../student/shared';
import { assignedGroups, dayKey, rosterOf, today, type TeacherPageProps } from './shared';

export default function TeacherDashboard(props: TeacherPageProps) {
  const { session, data, onNavigate } = props;
  const groups = assignedGroups(session.assignedClasses, data);
  const todays = new Map((data?.attendance ?? []).filter((a) => dayKey(a.date) === today())
    .map((a) => [norm(a.student_id), a]));

  return (
    <Page title={`Hello, ${session.name}`} props={props}>
      <p className="font-bold">ID {session.id}</p>
      {!groups.length && <Empty>No classes are assigned to you. Ask an admin to add them.</Empty>}
      <ul aria-label="Assigned classes" className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {groups.map((g) => {
          const roster = rosterOf(data, g);
          const marked = roster.filter((s) => todays.has(norm(s.id))).length;
          return (
            <li key={g.key} className="glass p-4">
              <span className="rounded-full bg-brand px-3 py-1 font-bold text-white">Class {g.key}</span>
              <p className="mt-3 font-display text-3xl text-brand-deep">{roster.length} students</p>
              <p>Attendance today: {marked} of {roster.length} marked</p>
            </li>
          );
        })}
      </ul>
      <TeacherContacts session={session} data={data} />
      <nav aria-label="Teacher tools" className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {NAV.teacher.filter((n) => n.id !== 'dashboard').map(({ id, label, icon: Icon }) => (
          <button key={id} className="glass flex flex-col items-center gap-2 p-4 font-bold text-brand-deep" onClick={() => onNavigate(id)}>
            <Icon />{label}
          </button>
        ))}
      </nav>
    </Page>
  );
}
