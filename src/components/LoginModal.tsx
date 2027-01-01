import { useEffect, useState, type FormEvent } from 'react';
import { X } from 'lucide-react';
import { api, type AuthSession, type LoginResponse } from '../config/api';
import type { Role } from '../types';
import { useToast } from './Toast';

export type LoginKind = 'student' | 'teacher' | 'admin';
const kinds: Record<LoginKind, { label: string; idLabel: string; call: typeof api.loginAdmin }> = {
  student: { label: 'Student', idLabel: 'Student ID', call: api.loginStudent },
  teacher: { label: 'Teacher', idLabel: 'Teacher ID', call: api.loginTeacher },
  admin: { label: 'Admin', idLabel: 'Admin ID', call: api.loginAdmin },
};

function toSession(kind: LoginKind, res: LoginResponse, typedId: string): AuthSession {
  const role: Role = kind !== 'admin' ? kind : res.role === 'master_admin' ? 'master_admin' : 'admin';
  const id = res.id ?? typedId;
  if (!res.token) throw new Error('The school server needs the latest update.');
  return {
    role, token: res.token, id: String(id), name: res.name ?? String(id),
    class: res.class === undefined ? undefined : String(res.class),
    section: res.section,
    assignedClasses: String(res.assigned_classes ?? '').split(',').map((c) => c.trim()).filter(Boolean),
  };
}

export default function LoginModal({ initial, onClose, onLogin }: {
  initial: LoginKind; onClose: () => void; onLogin: (session: AuthSession) => void;
}) {
  const [kind, setKind] = useState(initial);
  const [id, setId] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const notify = useToast();

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      const typed = id.trim();
      const res = await kinds[kind].call({ id: typed, password });
      if (res.ok !== true) throw new Error('Login failed. Check your ID and password.');
      const session = toSession(kind, res, typed);
      notify(`Welcome, ${session.name}`, 'success');
      onLogin(session);
    } catch (err) {
      setError(err instanceof TypeError ? 'No connection. Check your internet and try again.' : (err as Error).message);
      setBusy(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-brand-deep/40 p-4">
      <div role="dialog" aria-modal="true" aria-labelledby="login-title" className="glass w-full max-w-sm bg-white/95 p-6">
        <div className="flex items-center justify-between">
          <h2 id="login-title" className="text-2xl">Log in to myDAV</h2>
          <button type="button" onClick={onClose} aria-label="Close"><X /></button>
        </div>
        <div className="my-4 grid grid-cols-3 gap-1 rounded-2xl bg-sky-mid p-1">
          {(Object.keys(kinds) as LoginKind[]).map((k) => (
            <button key={k} type="button" aria-pressed={k === kind} disabled={busy}
              onClick={() => { setKind(k); setError(''); }}
              className={`rounded-xl py-2 font-bold ${k === kind ? 'bg-brand text-white' : 'text-brand-deep'}`}>
              {kinds[k].label}
            </button>
          ))}
        </div>
        <form onSubmit={submit} className="space-y-3">
          <label className="block font-bold">{kinds[kind].idLabel}
            <input className="field mt-1" value={id} onChange={(e) => setId(e.target.value)} autoComplete="username" autoCapitalize="none" autoFocus required />
          </label>
          <label className="block font-bold">Password
            <input className="field mt-1" type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" required />
          </label>
          {error && <p role="alert" className="text-sm font-bold text-red-700">{error}</p>}
          <button className="btn-primary w-full" disabled={busy}>{busy ? 'Logging in…' : 'Log in'}</button>
        </form>
      </div>
    </div>
  );
}
