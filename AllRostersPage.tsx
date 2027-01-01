import { useState } from 'react';
import { WhatsApp, useContacts } from '../../components/contacts';
import { CLASSES, Empty, Page, norm } from '../student/shared';
import { assignedGroups, rosterOf } from '../teacher/shared';
import type { AdminPageProps } from './shared';

export default function AllRostersPage(props: AdminPageProps) {
  const { data } = props;
  const [query, setQuery] = useState('');
  const { studentPhone } = useContacts(props.session);
  const groups = assignedGroups(CLASSES, data)
    .map((g) => {
      const all = rosterOf(data, g);
      const list = all.filter((s) => norm(`${g.key} ${s.name} ${s.roll} ${s.id} ${s.admission_no}`).includes(norm(query)));
      return { ...g, total: all.length, list };
    })
    .filter((g) => g.list.length);

  return (
    <Page title="All Class Rosters" props={props}>
      <input className="field" type="search" aria-label="Search students" placeholder="Search class, name, roll, ID or admission number" value={query} onChange={(e) => setQuery(e.target.value)} />
      <p className="font-bold">{data?.students?.length ?? 0} students in total</p>
      {!groups.length && <Empty>{query ? 'No students match your search.' : 'No students yet.'}</Empty>}
      {groups.map((g) => (
        <details key={g.key} open={!!query || undefined} className="glass p-4">
          <summary className="cursor-pointer font-bold">Class {g.key} ({g.total} students)</summary>
          <ul className="divide-y divide-sky-top">
            {g.list.map((s) => (
              <li key={String(s.id)} className="py-2"><b>{s.name}</b>, roll {s.roll}. ID {s.id}. Admission {s.admission_no} <WhatsApp phone={studentPhone(s.id)} name={s.name} /></li>
            ))}
          </ul>
        </details>
      ))}
    </Page>
  );
}
