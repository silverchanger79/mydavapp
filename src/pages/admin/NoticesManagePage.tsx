import { useState, type FormEvent } from 'react';
import { actorFrom, api } from '../../config/api';
import { CLASSES, Empty, Page, formatDate, norm, safeUrl } from '../student/shared';
import { assignedGroups, toDataUrl } from '../teacher/shared';
import { ErrorNote, useWrite, type AdminPageProps } from './shared';

export default function NoticesManagePage(props: AdminPageProps) {
  const { session, data } = props;
  const [target, setTarget] = useState('ALL');
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [priority, setPriority] = useState('Normal');
  const [file, setFile] = useState<File | null>(null);
  const [fileKey, setFileKey] = useState(0);
  const { busy, error, setError, run } = useWrite(props.onRefresh);
  const targets = [...CLASSES, ...assignedGroups(CLASSES, data).map((g) => g.key)];
  const notices = [...(data?.notices ?? [])].sort((a, b) => (Date.parse(b.timestamp) || 0) - (Date.parse(a.timestamp) || 0));

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (!title.trim() || !body.trim()) return setError('Enter a title and a message.');
    if (file && file.size > 5 * 1024 * 1024) return setError('The attachment must be 5 MB or smaller.');
    const ok = await run(async () => api.addNotice({
      target_class: target, title: title.trim(), body: body.trim(), priority,
      ...(file ? { file_name: file.name, mime_type: file.type || 'application/octet-stream', file_base64: await toDataUrl(file) } : {}),
    }, actorFrom(session)), 'Notice posted');
    if (ok) { setTitle(''); setBody(''); setPriority('Normal'); setFile(null); setFileKey((k) => k + 1); }
  }

  return (
    <Page title="Notices & Circulars" props={props}>
      <form onSubmit={submit} className="glass grid gap-3 p-4 sm:grid-cols-2">
        <label className="font-bold">Send to
          <select className="field" value={target} onChange={(e) => setTarget(e.target.value)}>
            <option value="ALL">Whole school</option>
            {targets.map((t) => <option key={t} value={t}>Class {t}</option>)}
          </select>
        </label>
        <label className="font-bold">Priority
          <select className="field" value={priority} onChange={(e) => setPriority(e.target.value)}><option>Normal</option><option>Urgent</option></select>
        </label>
        <label className="font-bold sm:col-span-2">Title
          <input className="field" required maxLength={120} value={title} onChange={(e) => setTitle(e.target.value)} />
        </label>
        <label className="font-bold sm:col-span-2">Message
          <textarea className="field" required rows={5} maxLength={3000} value={body} onChange={(e) => setBody(e.target.value)} />
        </label>
        <label className="font-bold sm:col-span-2">Attachment (optional, up to 5 MB)
          <input key={fileKey} className="field" type="file" accept="image/*,application/pdf" onChange={(e) => setFile(e.target.files?.[0] ?? null)} />
        </label>
        <button className="btn-primary sm:col-span-2" disabled={busy}>{busy ? 'Posting…' : 'Post notice'}</button>
      </form>
      <ErrorNote text={error} />
      {!notices.length && <Empty>No notices yet.</Empty>}
      {notices.map((n) => {
        const url = safeUrl(n.attachment_url);
        return (
          <article key={String(n.id)} className="glass p-4">
            <h3 className="text-lg">{n.title}</h3>
            <p className="text-sm text-slate-600">
              <span className={norm(n.priority) === 'urgent' ? 'font-bold text-red-700' : ''}>{n.priority || 'Normal'}</span>, to {n.target_class}, {formatDate(n.timestamp)}
            </p>
            <p className="whitespace-pre-wrap">{n.body}</p>
            {url && <a className="font-bold text-brand underline" href={url} target="_blank" rel="noopener noreferrer">Open attachment</a>}
          </article>
        );
      })}
    </Page>
  );
}
