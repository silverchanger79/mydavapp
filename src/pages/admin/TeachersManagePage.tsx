import { useState, type FormEvent } from 'react';
import ClassAccessPicker, { toAssignedClasses } from '../../components/ClassAccessPicker';
import { WhatsApp, useContacts } from '../../components/contacts';
import { actorFrom, api } from '../../config/api';
import { normalizePhone } from '../../utils/phone';
import { Empty, Page, norm } from '../student/shared';
import { ErrorNote, useWrite, type AdminPageProps } from './shared';

const blank = { teacher_id: '', name: '', password: '', phone: '' };
const badPhone = 'Enter a 10-digit mobile number, or a number with + and country code.';

export default function TeachersManagePage(props: AdminPageProps) {
  const { session, data } = props;
  const [form, setForm] = useState(blank);
  const [classes, setClasses] = useState<string[]>([]);
  const [edit, setEdit] = useState<{ id: string; name: string; classes: string[]; phone: string } | null>(null);
  const { busy, error, setError, run } = useWrite(props.onRefresh);
  const { contacts } = useContacts(session);
  // Numbers saved in this visit override the list fetched when the page opened.
  const [changed, setChanged] = useState<Record<string, string>>({});
  const phoneOf = (id: unknown) =>
    changed[norm(id)] ?? String(contacts?.teachers?.find((t) => norm(t.teacher_id) === norm(id))?.phone ?? '');
  const teachers = data?.teachers ?? [];

  async function create(e: FormEvent) {
    e.preventDefault();
    const phone = normalizePhone(form.phone);
    if (phone === null) return setError(badPhone);
    if (teachers.some((t) => norm(t.teacher_id) === norm(form.teacher_id))) return setError('That teacher ID already exists.');
    if (!classes.length) return setError('Add at least one class.');
    const ok = await run(() => api.addTeacher({
      teacher_id: form.teacher_id.trim(), name: form.name.trim(), password: form.password,
      assigned_classes: toAssignedClasses(classes), phone,
    }, actorFrom(session)), 'Teacher created');
    if (ok) {
      setChanged((c) => ({ ...c, [norm(form.teacher_id)]: phone }));
      setForm(blank); setClasses([]);
    }
  }

  async function saveAccess(e: FormEvent) {
    e.preventDefault();
    if (!edit) return;
    // A blank number box keeps the saved number.
    const phone = normalizePhone(edit.phone);
    if (phone === null) return setError(badPhone);
    if (!edit.classes.length) return setError('Add at least one class.');
    const ok = await run(() => api.updateTeacherAccess({
      teacher_id: edit.id, assigned_classes: toAssignedClasses(edit.classes), ...(phone ? { phone } : {}),
    }, actorFrom(session)), 'Access updated');
    if (ok) {
      if (phone) setChanged((c) => ({ ...c, [norm(edit.id)]: phone }));
      setEdit(null);
    }
  }

  const field = (key: keyof typeof blank, label: string, type = 'text') => (
    <label className="font-bold">{label}
      <input className="field" type={type} required={key !== 'phone'} minLength={type === 'password' ? 8 : undefined}
        autoComplete={type === 'password' ? 'new-password' : 'off'} value={form[key]}
        onChange={(e) => setForm({ ...form, [key]: e.target.value })} />
    </label>
  );

  return (
    <Page title="Teachers" props={props}>
      <form onSubmit={create} className="glass grid gap-3 p-4 sm:grid-cols-2">
        {field('teacher_id', 'Teacher ID')}{field('name', 'Name')}
        {field('password', 'Password (8 or more)', 'password')}{field('phone', 'WhatsApp number (optional)', 'tel')}
        <div className="sm:col-span-2"><ClassAccessPicker value={classes} onChange={setClasses} timetable={data?.timetable} /></div>
        <button className="btn-primary sm:col-span-2" disabled={busy}>Create teacher</button>
      </form>
      {!edit && <ErrorNote text={error} />}
      {!teachers.length && <Empty>No teachers yet.</Empty>}
      <ul className="space-y-2">
        {teachers.map((t) => (
          <li key={String(t.teacher_id)} className="glass flex flex-wrap items-center gap-2 p-4">
            <span className="flex-1"><b>{t.name}</b> ({t.teacher_id})<br />Classes: {t.assigned_classes || 'none'}</span>
            <WhatsApp phone={phoneOf(t.teacher_id)} name={t.name} />
            <button className="btn-soft" onClick={() => { setError(''); setEdit({
              id: String(t.teacher_id), name: t.name, phone: '',
              classes: toAssignedClasses(String(t.assigned_classes ?? '').split(',')).split(',').filter(Boolean),
            }); }}>Edit Access</button>
          </li>
        ))}
      </ul>
      {edit && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-brand-deep/40 p-4">
          <form onSubmit={saveAccess} role="dialog" aria-modal="true" aria-label={`Edit access for ${edit.name}`}
            onKeyDown={(e) => e.key === 'Escape' && setEdit(null)} className="glass max-h-full w-full max-w-md space-y-3 overflow-y-auto bg-white/95 p-5">
            <h3 className="text-xl">Edit access: {edit.name}</h3>
            <ClassAccessPicker value={edit.classes} onChange={(c) => setEdit({ ...edit, classes: c })} timetable={data?.timetable} />
            <label className="block font-bold">New WhatsApp number (blank keeps the current one)
              <input className="field" type="tel" autoFocus value={edit.phone} onChange={(e) => setEdit({ ...edit, phone: e.target.value })} />
            </label>
            <ErrorNote text={error} />
            <div className="flex justify-end gap-2">
              <button type="button" className="btn-soft" onClick={() => setEdit(null)}>Cancel</button>
              <button className="btn-primary" disabled={busy}>{busy ? 'Saving…' : 'Save access'}</button>
            </div>
          </form>
        </div>
      )}
    </Page>
  );
}
