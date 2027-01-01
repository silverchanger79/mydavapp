import { useState, type FormEvent } from 'react';
import { RefreshButton } from '../../components/Header';
import { useToast } from '../../components/Toast';
import { actorFrom, api } from '../../config/api';
import { normalizePhone } from '../../utils/phone';
import { Page, norm } from '../student/shared';
import { GroupSelect, rosterOf, today, useGroup, type TeacherPageProps } from './shared';

const blank = { admission_no: '', name: '', roll: '', dob: '', phone: '' };

export default function AddStudentPage(props: TeacherPageProps) {
  const { session, data, onRefresh } = props;
  const picker = useGroup(session.assignedClasses, data);
  const [form, setForm] = useState(blank);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [created, setCreated] = useState<{ id: string; password: string } | null>(null);
  const notify = useToast();
  const [duplicate, setDuplicate] = useState(false);
  const [leaving, setLeaving] = useState('');
  const roster = rosterOf(data, picker.current);

  async function archive(id: string) {
    try {
      await api.archiveStudent({ student_id: id }, actorFrom(session));
      notify('Student archived. History is kept.', 'success');
      setLeaving('');
      await onRefresh();
    } catch (err) {
      notify((err as Error).message, 'error');
    }
  }

  async function submit(e?: FormEvent, confirm = false) {
    e?.preventDefault();
    setDuplicate(false);
    const g = picker.current;
    if (!g) return setError('You need an assigned class with a section to add students.');
    if ((data?.students ?? []).some((s) => norm(s.admission_no) === norm(form.admission_no))) {
      return setError('That admission number already exists.');
    }
    const phone = normalizePhone(form.phone);
    if (phone === null) return setError('Enter a 10-digit mobile number, or a number with + and country code.');
    // Code.gs builds the login ID as #<roll><class><section>, so it must be unused.
    const newId = `#${form.roll.trim()}${g.cls}${g.section}`;
    if ((data?.students ?? []).some((s) => norm(s.id) === norm(newId))) {
      return setError(`Login ID ${newId} is already taken. Check the roll number.`);
    }
    setBusy(true); setError(''); setCreated(null);
    try {
      const res = await api.addStudent({
        admission_no: form.admission_no.trim(), name: form.name.trim(), roll: form.roll.trim(),
        class: g.cls, section: g.section, // Send yyyy-mm-dd: Code.gs misreads DDMMYYYY for birth days 19 and 20.
        dob: form.dob, phone, confirm_duplicate: confirm,
      }, actorFrom(session));
      if (res.duplicate_warning) return setDuplicate(true);
      setCreated({ id: res.student_id ?? '', password: res.password ?? '' });
      setForm(blank);
      notify('Student added', 'success');
      void onRefresh();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  async function copy() {
    if (!created) return;
    try {
      await navigator.clipboard.writeText(`Student ID: ${created.id}\nPassword: ${created.password}`);
      notify('Login details copied', 'success');
    } catch {
      notify('Could not copy. Write the details down instead.', 'error');
    }
  }

  const input = (key: keyof typeof blank, label: string, type = 'text') => (
    <label className="font-bold">{label}
      <input className="field" type={type} required={key !== 'phone'} value={form[key]} max={type === 'date' ? today() : undefined}
        inputMode={key === 'roll' ? 'numeric' : undefined} onChange={(e) => setForm({ ...form, [key]: e.target.value })} />
    </label>
  );

  return (
    <Page title="Add Students" props={props}>
      <form onSubmit={(e) => void submit(e)} className="glass grid gap-3 p-4 sm:grid-cols-2">
        {input('admission_no', 'Admission number')}{input('name', 'Full name')}
        <GroupSelect {...picker} disabled={busy} />
        {input('roll', 'Roll number')}{input('dob', 'Date of birth', 'date')}
        {input('phone', 'WhatsApp number (optional)', 'tel')}
        <button className="btn-primary sm:col-span-2" disabled={busy || !picker.current}>{busy ? 'Adding…' : 'Add student'}</button>
      </form>
      {error && <p role="alert" className="glass p-4 text-red-700">{error}</p>}
      {created && (
        <div role="status" className="glass space-y-2 border-2 border-warning p-4">
          <p>Student ID: <b>{created.id || 'not returned by server'}</b></p>
          <p>Password: <b>{created.password || 'not returned by server'}</b></p>
          <p className="text-amber-800">Shown only once. Give it privately to the student or parent. Do not post it in a group.</p>
          <div className="flex gap-2">
            <button className="btn-primary" onClick={copy}>Copy login details</button>
            <button className="btn-soft" onClick={() => setCreated(null)}>Hide</button>
          </div>
        </div>
      )}
      {duplicate && (
        <div role="alert" className="glass space-y-2 border-2 border-warning p-4">
          <p className="font-bold">A student with this name and date of birth already exists.</p>
          <button className="btn-soft" disabled={busy} onClick={() => void submit(undefined, true)}>Add anyway</button>
        </div>
      )}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-xl">Class {picker.current?.key} roster ({roster.length})</h3>
        <RefreshButton onRefresh={onRefresh} loading={props.loading} />
      </div>
      <ul className="space-y-2">
        {roster.map((s) => (
          <li key={String(s.id)} className="glass flex flex-wrap items-center gap-2 p-3">
            <span className="flex-1"><b>{s.name}</b>, roll {s.roll}, {s.id}</span>
            {leaving === String(s.id) ? (
              <>
                <button className="btn bg-alert text-white" onClick={() => void archive(String(s.id))}>Archive {s.name}</button>
                <button className="btn-soft" onClick={() => setLeaving('')}>Keep</button>
              </>
            ) : <button className="btn-soft" onClick={() => setLeaving(String(s.id))}>Transferred / left</button>}
          </li>
        ))}
      </ul>
    </Page>
  );
}
