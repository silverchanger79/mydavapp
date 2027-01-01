import { useState } from 'react';
import { WhatsApp, useContacts } from '../../components/contacts';
import { Empty, Page, attendanceFor, norm } from '../student/shared';
import { GroupSelect, rosterOf, useGroup, type TeacherPageProps } from './shared';

export default function MyClassesPage(props: TeacherPageProps) {
  const { session, data } = props;
  const picker = useGroup(session.assignedClasses, data);
  const [query, setQuery] = useState('');
  const { studentPhone } = useContacts(session);
  const roster = rosterOf(data, picker.current);
  const list = roster.filter((s) => norm(`${s.name} ${s.roll} ${s.admission_no} ${s.id}`).includes(norm(query)));

  return (
    <Page title="My Classes" props={props}>
      <div className="glass grid gap-3 p-4 sm:grid-cols-2">
        <GroupSelect {...picker} />
        <label className="font-bold">Search
          <input className="field" type="search" placeholder="Name, roll, ID or admission number" value={query} onChange={(e) => setQuery(e.target.value)} />
        </label>
      </div>
      {!list.length && <Empty>{roster.length ? 'No students match your search.' : 'No students in this class yet.'}</Empty>}
      <ul className="grid gap-2 lg:grid-cols-2">
        {list.map((s) => {
          const a = attendanceFor(data?.attendance ?? [], String(s.id));
          return (
            <li key={String(s.id)} className="glass p-4">
              <p className="flex justify-between gap-2"><span><b>{s.name}</b>, roll {s.roll}</span><WhatsApp phone={studentPhone(s.id)} name={s.name} /></p>
              <p className="text-sm text-slate-600">ID {s.id}. Admission {s.admission_no}</p>
              <p className={a.percent !== null && a.percent < 75 ? 'font-bold text-red-700' : ''}>
                {a.percent === null ? 'No attendance records yet.' : `Attendance ${a.percent}% (P ${a.p}, A ${a.a}, L ${a.l})`}
              </p>
            </li>
          );
        })}
      </ul>
    </Page>
  );
}
