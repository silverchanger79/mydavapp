import { Page, attendanceFor, identity, type StudentPageProps } from './shared';

export default function ProfilePage(props: StudentPageProps) {
  const { session, data } = props;
  const { record, cls, section } = identity(session, data);
  const att = attendanceFor(data?.attendance ?? [], session.id);
  const fields: [string, unknown][] = [
    ['Name', record?.name || session.name], ['Student ID', session.id], ['Class', cls],
    ['Section', section], ['Roll', record?.roll], ['Admission number', record?.admission_no],
    ...(record?.added_by ? [['Added by', record.added_by] as [string, unknown]] : []),
  ];

  return (
    <Page title="Profile" props={props}>
      <dl className="glass divide-y divide-sky-top p-4">
        {fields.map(([label, value]) => (
          <div key={label} className="flex justify-between gap-4 py-2">
            <dt className="text-slate-600">{label}</dt>
            <dd className="break-all text-right font-bold">{String(value ?? '') || 'Not recorded'}</dd>
          </div>
        ))}
      </dl>
      <p className="glass p-4">
        {att.percent === null ? 'No attendance records yet.'
          : `Attendance ${att.percent}%: present ${att.p}, absent ${att.a}, late ${att.l}. Late counts as attended.`}
      </p>
      <p className="glass p-4">Something wrong? Ask your teacher or a school admin to correct your record.</p>
    </Page>
  );
}
