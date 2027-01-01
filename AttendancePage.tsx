import { Empty, Page, attendanceFor, attendanceRecords, formatDate, type StudentPageProps } from './shared';

const pills: Record<string, [string, string]> = {
  P: ['Present', 'bg-success'], A: ['Absent', 'bg-alert'], L: ['Late', 'bg-warning'],
};

export default function AttendancePage(props: StudentPageProps) {
  const rows = props.data?.attendance ?? [];
  const history = attendanceRecords(rows, props.session.id);
  const stats = attendanceFor(rows, props.session.id);
  const cards = [
    ['Total Days', stats.total], ['Present', stats.p], ['Absent', stats.a], ['Late', stats.l],
    ['Attendance %', stats.percent === null ? '—' : `${stats.percent}%`],
  ];

  return (
    <Page title="Attendance" props={props}>
      {!history.length ? <Empty>No attendance records yet. They appear after your teacher marks attendance.</Empty> : (
        <>
          <dl className="grid grid-cols-2 gap-3 lg:grid-cols-5">
            {cards.map(([label, value]) => (
              <div key={label} className="glass p-4">
                <dt className="text-slate-600">{label}</dt>
                <dd className="font-display text-3xl text-brand-deep">{value}</dd>
              </div>
            ))}
          </dl>
          <p className="text-sm text-slate-600">Late counts as attended.</p>
          <div className="glass overflow-x-auto p-4">
            <table className="w-full text-left">
              <caption className="sr-only">Attendance history, newest first</caption>
              <thead><tr><th>Date</th><th>Status</th><th>Remarks</th></tr></thead>
              <tbody>
                {history.map((r) => {
                  const [label, tone] = pills[r.status] ?? [r.status || 'Unknown', 'bg-sky-mid'];
                  return (
                    <tr key={r.date} className="border-t border-sky-top">
                      <td className="py-2 pr-2">{formatDate(r.date)}</td>
                      <td className="pr-2"><span className={`rounded-full px-3 py-1 text-sm font-bold text-slate-900 ${tone}`}>{label}</span></td>
                      <td>{r.remarks}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </>
      )}
    </Page>
  );
}
