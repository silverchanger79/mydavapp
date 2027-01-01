import { useState, type FormEvent } from 'react';
import { useToast } from '../../components/Toast';
import { actorFrom, api } from '../../config/api';
import { Page, classKey } from '../student/shared';
import { GroupSelect, toDataUrl, useGroup, type TeacherPageProps } from './shared';

const MAX_BYTES = 5 * 1024 * 1024;

export default function PostNoticePage(props: TeacherPageProps) {
  const { session, data, onRefresh } = props;
  const picker = useGroup(session.assignedClasses, data);
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [priority, setPriority] = useState('Normal');
  const [file, setFile] = useState<File | null>(null);
  const [fileKey, setFileKey] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const notify = useToast();

  // Code.gs compares the target with assigned_classes as text, so send the teacher's own spelling.
  const target = () => {
    const current = picker.current!;
    const own = (session.assignedClasses ?? []).find((c) => classKey(c) === classKey(current.key));
    return own ? own.trim().toUpperCase() : current.key;
  };

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (!picker.current) return setError('You need an assigned class to post a notice.');
    if (!title.trim() || !body.trim()) return setError('Enter a title and a message.');
    if (file && file.size > MAX_BYTES) return setError('The attachment must be 5 MB or smaller.');
    setBusy(true); setError('');
    try {
      const attachment = file
        ? { file_name: file.name, mime_type: file.type || 'application/octet-stream', file_base64: await toDataUrl(file) }
        : {};
      await api.addNotice({ target_class: target(), title: title.trim(), body: body.trim(), priority, ...attachment }, actorFrom(session));
      notify(`Notice posted to ${picker.current.key}`, 'success');
      setTitle(''); setBody(''); setPriority('Normal'); setFile(null); setFileKey((k) => k + 1);
      void onRefresh();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <Page title="Post Class Notice" props={props}>
      <form onSubmit={submit} className="glass grid gap-3 p-4 sm:grid-cols-2">
        <GroupSelect {...picker} disabled={busy} />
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
        <button className="btn-primary sm:col-span-2" disabled={busy || !picker.current}>{busy ? 'Posting…' : 'Post notice'}</button>
      </form>
      {error && <p role="alert" className="glass p-4 text-red-700">{error}</p>}
    </Page>
  );
}
