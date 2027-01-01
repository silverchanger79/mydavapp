import { useState } from 'react';
import { Empty, Page, identity, norm, normClass, type StudentPageProps } from './shared';

export default function GuildPage(props: StudentPageProps) {
  const { session, data } = props;
  const { cls, section } = identity(session, data);
  const [query, setQuery] = useState('');
  const [sort, setSort] = useState('roll');
  const mates = (data?.students ?? []).filter(
    (s) => cls && section && normClass(s.class) === normClass(cls) && norm(s.section) === norm(section)
  );
  const list = mates
    .filter((s) => norm(`${s.name} ${s.roll}`).includes(norm(query)))
    .sort((a, b) => sort === 'name' ? a.name.localeCompare(b.name) : String(a.roll).localeCompare(String(b.roll), undefined, { numeric: true }));

  return (
    <Page title="Your Guild" props={props}>
      <div className="grid gap-2 sm:grid-cols-2">
        <input className="field" type="search" aria-label="Search classmates" placeholder="Search name or roll" value={query} onChange={(e) => setQuery(e.target.value)} />
        <select className="field" aria-label="Sort by" value={sort} onChange={(e) => setSort(e.target.value)}>
          <option value="roll">Sort by roll</option><option value="name">Sort by name</option>
        </select>
      </div>
      {!list.length && <Empty>{!cls || !section ? 'Your class or section is missing. Ask your teacher to update your record.' : mates.length ? 'No classmates match your search.' : 'No classmates have been added yet.'}</Empty>}
      <ul className="grid gap-2 sm:grid-cols-2">
        {list.map((s) => (
          <li key={String(s.id)} className="glass flex justify-between p-4">
            <b>{s.name}{norm(s.id) === norm(session.id) && ' (you)'}</b><span>Roll {s.roll}</span>
          </li>
        ))}
      </ul>
    </Page>
  );
}
