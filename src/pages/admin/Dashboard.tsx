import { NAV } from '../../components/Sidebar';
import { Page } from '../student/shared';
import type { AdminPageProps } from './shared';

export default function AdminDashboard(props: AdminPageProps) {
  const { session, data, onNavigate } = props;
  const metrics = [
    ['Students', data?.students], ['Teachers', data?.teachers], ['Books', data?.books],
    ['Notices', data?.notices], ['Attendance records', data?.attendance],
  ] as const;

  return (
    <Page title="Admin Overview" props={props}>
      <p className="font-bold">{session.name} (ID {session.id})</p>
      <dl className="grid grid-cols-2 gap-3 lg:grid-cols-5">
        {metrics.map(([label, rows]) => (
          <div key={label} className="glass p-4">
            <dt className="text-slate-600">{label}</dt>
            <dd className="font-display text-4xl text-brand-deep">{rows?.length ?? 0}</dd>
          </div>
        ))}
      </dl>
      <nav aria-label="Quick actions" className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {NAV[session.role].filter((n) => n.id !== 'dashboard').map(({ id, label, icon: Icon }) => (
          <button key={id} className="glass flex flex-col items-center gap-2 p-4 font-bold text-brand-deep" onClick={() => onNavigate(id)}>
            <Icon />{label}
          </button>
        ))}
      </nav>
    </Page>
  );
}
