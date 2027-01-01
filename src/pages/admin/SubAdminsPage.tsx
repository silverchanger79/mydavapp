import { useState, type FormEvent } from 'react';
import { actorFrom, api } from '../../config/api';
import { Empty, Page, norm } from '../student/shared';
import { ErrorNote, useWrite, type AdminPageProps } from './shared';

const blank = { admin_id: '', name: '', password: '' };

export default function SubAdminsPage(props: AdminPageProps) {
  const { session, data } = props;
  const [form, setForm] = useState(blank);
  const [confirming, setConfirming] = useState('');
  const { busy, error, setError, run } = useWrite(props.onRefresh);
  if (session.role !== 'master_admin') {
    return <p role="alert" className="glass m-3 p-4">Only the master admin can manage sub-admins.</p>;
  }
  const admins = data?.admins ?? [];

  async function create(e: FormEvent) {
    e.preventDefault();
    if (admins.some((a) => norm(a.admin_id) === norm(form.admin_id))) return setError('That admin ID already exists.');
    const ok = await run(() => api.addAdmin(
      { ...form, admin_id: form.admin_id.trim(), name: form.name.trim() }, actorFrom(session)), 'Sub-admin created');
    if (ok) setForm(blank);
  }

  async function remove(id: string) {
    await run(() => api.deleteAdmin({ target_admin_id: id }, actorFrom(session)), 'Sub-admin deleted');
    setConfirming('');
  }

  return (
    <Page title="Sub-Admins" props={props}>
      <form onSubmit={create} className="glass grid gap-3 p-4 sm:grid-cols-3">
        <label className="font-bold">Admin ID
          <input className="field" required autoComplete="off" value={form.admin_id} onChange={(e) => setForm({ ...form, admin_id: e.target.value })} />
        </label>
        <label className="font-bold">Name
          <input className="field" required autoComplete="off" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
        </label>
        <label className="font-bold">Password (8 or more)
          <input className="field" required type="password" minLength={8} autoComplete="new-password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
        </label>
        <button className="btn-primary sm:col-span-3" disabled={busy}>Create sub-admin</button>
      </form>
      <ErrorNote text={error} />
      {!admins.length && <Empty>No sub-admins yet.</Empty>}
      <ul className="space-y-2">
        {admins.map((a) => {
          const id = String(a.admin_id);
          const protectedRow = norm(id) === 'master_admin' || norm(id) === norm(session.id);
          return (
            <li key={id} className="glass flex flex-wrap items-center gap-3 p-4">
              <span className="flex-1"><b>{a.name}</b> ({id}){a.status && `, ${a.status}`}</span>
              {!protectedRow && (confirming === id ? (
                <span role="group" aria-label={`Confirm deleting ${a.name}`} className="flex gap-2">
                  <button className="btn bg-alert text-white" disabled={busy} onClick={() => remove(id)}>Delete {a.name}</button>
                  <button className="btn-soft" disabled={busy} onClick={() => setConfirming('')}>Keep</button>
                </span>
              ) : <button className="btn-soft" disabled={busy} onClick={() => setConfirming(id)}>Delete</button>)}
            </li>
          );
        })}
      </ul>
    </Page>
  );
}
