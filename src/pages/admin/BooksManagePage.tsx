import { useState, type FormEvent } from 'react';
import { actorFrom, api } from '../../config/api';
import BooksLibraryPage from '../student/BooksLibraryPage';
import { CLASSES, safeUrl } from '../student/shared';
import { prepareImage } from '../teacher/shared';
import { ErrorNote, useWrite, type AdminPageProps } from './shared';

const blank = { id: '', title: '', classLevel: '8', subject: '', cover_url: '', description: '', pages: '', book_url: '' };

export default function BooksManagePage(props: AdminPageProps) {
  const [form, setForm] = useState(blank);
  const [uploading, setUploading] = useState(false);
  const { busy, error, setError, run } = useWrite(props.onRefresh);
  const books = props.data?.books ?? [];
  const set = (key: keyof typeof blank, value: string) => setForm((f) => ({ ...f, [key]: value }));

  async function upload(file: File) {
    setUploading(true); setError('');
    try {
      const res = await api.uploadCover(await prepareImage(file), actorFrom(props.session));
      set('cover_url', res.url ?? '');
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setUploading(false);
    }
  }

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (!safeUrl(form.book_url)) return setError('Enter a full book link that starts with https://');
    const ok = await run(() => api.saveBook(form, actorFrom(props.session)), 'Book saved');
    if (ok) setForm(blank);
  }

  const input = (key: keyof typeof blank, label: string, required = true, type = 'text') => (
    <label className="font-bold">{label}
      <input className="field" type={type} required={required} value={form[key]} onChange={(e) => set(key, e.target.value)} />
    </label>
  );

  return (
    <BooksLibraryPage {...props}>
      <form onSubmit={submit} className="glass grid gap-3 p-4 sm:grid-cols-2">
        <label className="font-bold sm:col-span-2">Add or edit
          <select className="field" value={form.id} onChange={(e) => {
            const b = books.find((x) => x.id === e.target.value);
            setForm(b ? { ...b, classLevel: String(b.classLevel), pages: String(b.pages) } : blank);
          }}>
            <option value="">New book</option>
            {books.map((b) => <option key={b.id} value={b.id}>{b.title}</option>)}
          </select>
        </label>
        {input('title', 'Title')}
        <label className="font-bold">Book class
          <select className="field" value={form.classLevel} onChange={(e) => set('classLevel', e.target.value)}>
            {CLASSES.map((c) => <option key={c}>{c}</option>)}
          </select>
        </label>
        {input('subject', 'Book subject')}{input('pages', 'Number of pages', false, 'number')}
        {input('book_url', 'Book link', true, 'url')}
        <label className="font-bold">Cover image (uploads to ImgBB)
          <input className="field" type="file" accept="image/*" disabled={uploading}
            onChange={(e) => { const f = e.target.files?.[0]; if (f) void upload(f); }} />
        </label>
        <label className="font-bold sm:col-span-2">About
          <textarea className="field" rows={3} value={form.description} onChange={(e) => set('description', e.target.value)} />
        </label>
        <p className="break-all text-sm sm:col-span-2">{uploading ? 'Uploading cover…' : form.cover_url || 'No cover yet.'}</p>
        <button className="btn-primary sm:col-span-2" disabled={busy || uploading}>Save book</button>
      </form>
      <ErrorNote text={error} />
    </BooksLibraryPage>
  );
}
