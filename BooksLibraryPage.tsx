import { useEffect, useState, type ReactNode } from 'react';
import { X } from 'lucide-react';
import type { AllData, BookRow } from '../../types';
import { Empty, Page, norm, normClass, safeUrl, type StudentPageProps } from './shared';

/** The Books sheet, plus older PDFs rows that are not in it yet. */
function allBooks(data: AllData | null): BookRow[] {
  const books = data?.books ?? [];
  const seen = new Set(books.map((b) => b.book_url));
  const legacy = (data?.pdfs ?? []).filter((p) => !seen.has(p.url)).map((p, i) => ({
    id: `pdf-${i}`, title: p.title, classLevel: p.class, subject: p.subject, cover_url: '', description: '', pages: '', book_url: p.url,
  }));
  return [...books, ...legacy];
}

function Cover({ book }: { book: BookRow }) {
  const [broken, setBroken] = useState(false);
  const url = safeUrl(book.cover_url);
  return url && !broken ? (
    <img src={url} alt={`Cover of ${book.title}`} loading="lazy" onError={() => setBroken(true)} className="aspect-[3/4] w-full rounded-xl border border-sky-top object-cover" />
  ) : (
    <span className="grid aspect-[3/4] w-full place-items-center rounded-xl border border-sky-top bg-sky-mid p-3 text-center font-display text-brand-deep">{book.title}</span>
  );
}

export default function BooksLibraryPage({ children, ...props }: StudentPageProps & { children?: ReactNode }) {
  const [query, setQuery] = useState('');
  const [cls, setCls] = useState('');
  const [open, setOpen] = useState<BookRow | null>(null);
  const books = allBooks(props.data);
  const classes = [...new Set(books.map((b) => normClass(b.classLevel)))].sort((a, b) => Number(a) - Number(b));
  const list = books.filter((b) => (!cls || normClass(b.classLevel) === cls) && norm(`${b.title} ${b.subject}`).includes(norm(query)));
  const url = open && safeUrl(open.book_url);

  useEffect(() => {
    const close = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(null);
    window.addEventListener('keydown', close);
    return () => window.removeEventListener('keydown', close);
  }, []);

  return (
    <Page title="Books Library" props={props}>
      {children}
      <div className="grid gap-2 sm:grid-cols-2">
        <input className="field" type="search" aria-label="Search books" placeholder="Search title or subject" value={query} onChange={(e) => setQuery(e.target.value)} />
        <select className="field" aria-label="Class" value={cls} onChange={(e) => setCls(e.target.value)}>
          <option value="">All Classes</option>
          {classes.map((c) => <option key={c} value={c}>Class {c}</option>)}
        </select>
      </div>
      {!list.length && <Empty>No books to show.</Empty>}
      <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        {list.map((b) => (
          <li key={b.id}>
            <button className="glass w-full space-y-2 p-2 text-left" onClick={() => setOpen(b)}>
              <Cover book={b} /><span className="block font-bold">{b.title}</span>
            </button>
          </li>
        ))}
      </ul>
      {open && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 sm:items-center sm:p-4" onClick={() => setOpen(null)}>
          <div role="dialog" aria-modal="true" aria-label={open.title} onClick={(e) => e.stopPropagation()}
            className="glass max-h-[90vh] w-full max-w-md space-y-3 overflow-y-auto bg-white/95 p-5">
            <button className="btn-soft ml-auto flex" autoFocus aria-label="Close" onClick={() => setOpen(null)}><X size={18} /></button>
            <div className="mx-auto w-48"><Cover key={open.id} book={open} /></div>
            <h3 className="text-2xl">{open.title}</h3>
            <p className="flex flex-wrap gap-2 text-sm font-bold">
              <span className="rounded-full bg-sky-mid px-3 py-1">Class {open.classLevel} · {open.subject}</span>
              {open.pages !== '' && open.pages != null && <span className="rounded-full bg-sky-mid px-3 py-1">{open.pages} Pages</span>}
            </p>
            <h4 className="font-bold">About</h4>
            <p>{open.description || 'No description added yet.'}</p>
            {url ? <a className="btn-primary w-full" href={url} target="_blank" rel="noopener noreferrer">View Book</a> : <p>The book link has not been added yet.</p>}
          </div>
        </div>
      )}
    </Page>
  );
}
