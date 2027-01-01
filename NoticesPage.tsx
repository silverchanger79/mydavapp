import { useState } from 'react';
import { Empty, Page, forClass, formatDate, identity, norm, safeUrl, type StudentPageProps } from './shared';

export default function NoticesPage(props: StudentPageProps) {
  const { session, data } = props;
  const { cls, section } = identity(session, data);
  const [query, setQuery] = useState('');
  const all = (data?.notices ?? []).filter((n) => norm(n.target_class) === 'all' || forClass(n.target_class, cls, section));
  const list = all
    .filter((n) => norm(`${n.title} ${n.body}`).includes(norm(query)))
    .sort((a, b) => (Date.parse(b.timestamp) || 0) - (Date.parse(a.timestamp) || 0));
  const expired = (v: string) => {
    const d = new Date(v);
    return !!v && d.setHours(23, 59, 59, 999) < Date.now();
  };

  return (
    <Page title="Notices" props={props}>
      <input className="field" type="search" aria-label="Search notices" placeholder="Search notices" value={query} onChange={(e) => setQuery(e.target.value)} />
      {!list.length && <Empty>{all.length ? 'No notices match your search.' : 'There are no notices for your class yet.'}</Empty>}
      {list.map((n) => {
        const url = safeUrl(n.attachment_url);
        return (
          <article key={String(n.id)} className={`glass space-y-1 p-4 ${expired(n.expires_on) ? 'opacity-70' : ''}`}>
            <span className={`rounded-full px-3 py-1 text-sm font-bold ${norm(n.priority) === 'urgent' ? 'bg-alert text-white' : 'bg-sky-mid text-brand-deep'}`}>{n.priority || 'Normal'}</span>
            <h3 className="text-lg">{n.title}</h3>
            <p className="whitespace-pre-wrap">{n.body}</p>
            <p className="text-sm text-slate-600">
              Posted {formatDate(n.timestamp)}
              {n.expires_on && `. ${expired(n.expires_on) ? 'Expired' : 'Valid until'} ${formatDate(n.expires_on)}`}
            </p>
            {url && <a className="font-bold text-brand underline" href={url} target="_blank" rel="noopener noreferrer">Open attachment</a>}
          </article>
        );
      })}
    </Page>
  );
}
