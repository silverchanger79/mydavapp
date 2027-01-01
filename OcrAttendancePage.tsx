import { useState, type FormEvent } from 'react';
import { useToast } from '../../components/Toast';
import { actorFrom, api } from '../../config/api';
import { OCR_CONFIDENCE_THRESHOLD, type OcrRow } from '../../types';
import { Empty, Page, norm } from '../student/shared';
import { GroupSelect, StatusPicker, STATUSES, prepareImage as prepare, rosterOf, today, useGroup, type Status, type TeacherPageProps } from './shared';

export default function OcrAttendancePage(props: TeacherPageProps) {
  const { session, data, onRefresh } = props;
  const picker = useGroup(session.assignedClasses, data);
  const [date, setDate] = useState(today());
  const [file, setFile] = useState<File | null>(null);
  const [rows, setRows] = useState<OcrRow[]>([]);
  const [scanned, setScanned] = useState<{ date: string; group: string } | null>(null);
  const [checked, setChecked] = useState(false);
  const [busy, setBusy] = useState('');
  const [error, setError] = useState('');
  const [confirming, setConfirming] = useState(false);
  const notify = useToast();

  const roster = rosterOf(data, picker.current);
  const nameOf = (id: unknown) => roster.find((s) => norm(s.id) === norm(id));
  const isLow = (r: OcrRow) => !(Number(r.confidence) >= OCR_CONFIDENCE_THRESHOLD);
  const valid = (r: OcrRow) => STATUSES.includes(r.status as Status);
  const stale = !!scanned && (scanned.date !== date || scanned.group !== picker.current?.key);
  const ready = rows.length > 0 && !stale && rows.every(valid) && (checked || !rows.some(isLow));
  const missing = roster.filter((s) => !rows.some((r) => norm(r.student_id) === norm(s.id)));
  const clear = () => { setRows([]); setScanned(null); setChecked(false); };

  async function scan() {
    setConfirming(false);
    if (!file || !roster.length || !date) return;
    setBusy('Scanning…'); setError(''); clear();
    try {
      // Send only what matching needs: no dates of birth or PINs.
      const slim = roster.map(({ id, name, roll, class: cls, section }) => ({ id, name, roll, class: cls, section }));
      const res = await api.scanAttendancePhoto({ ...(await prepare(file)), roster: slim }, actorFrom(session));
      const found = new Map<string, OcrRow>();
      for (const r of res.rows ?? []) {
        if (nameOf(r.student_id)) {
          found.set(norm(r.student_id), { ...r, status: String(r.status).trim().charAt(0).toUpperCase() });
        }
      }
      if (!found.size) throw new Error('No students from this class were read. Try a clearer photo.');
      setRows([...found.values()]);
      setScanned({ date, group: picker.current!.key });
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy('');
    }
  }

  async function commit() {
    setError('');
    let done = 0;
    try {
      for (const r of rows) {
        setBusy(`Saving ${done + 1} of ${rows.length}…`);
        await api.updateAttendance({ date, student_id: String(r.student_id), status: r.status, remarks: 'OCR' }, actorFrom(session));
        done++;
      }
      clear();
      notify(`Saved attendance for ${done}`, 'success');
    } catch (err) {
      setRows(rows.slice(done));
      setError(`Saved ${done}. The rest are still listed, so you can retry. ${(err as Error).message}`);
    }
    await onRefresh();
    setBusy('');
  }

  return (
    <Page title="Attendance Photo OCR" props={props}>
      <form onSubmit={(e: FormEvent) => { e.preventDefault(); setConfirming(true); }} className="glass grid gap-3 p-4 sm:grid-cols-3">
        <label className="font-bold">Date
          <input className="field" type="date" max={today()} value={date} required disabled={!!busy} onChange={(e) => setDate(e.target.value)} />
        </label>
        <GroupSelect {...picker} disabled={!!busy} />
        <label className="font-bold">Register photo
          <input className="field" type="file" accept="image/*" required disabled={!!busy} onChange={(e) => { setFile(e.target.files?.[0] ?? null); clear(); }} />
        </label>
        <button className="btn-primary sm:col-span-3" disabled={!!busy || !file || !roster.length || !date}>{busy || 'Verify photo'}</button>
      </form>
      {confirming && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div role="dialog" aria-modal="true" aria-label="Confirm attendance date" className="glass w-full max-w-sm space-y-3 bg-white/95 p-5">
            <h3 className="text-xl">{date < today() ? 'Adding older attendance' : "Adding today's attendance"}</h3>
            <label className="block font-bold">Attendance date
              <input className="field" type="date" autoFocus max={today()} value={date} onChange={(e) => setDate(e.target.value)} />
            </label>
            <div className="flex justify-end gap-2">
              <button className="btn-soft" onClick={() => setConfirming(false)}>Cancel</button>
              <button className="btn-primary" disabled={!date} onClick={() => void scan()}>Verify</button>
            </div>
          </div>
        </div>
      )}
      {!roster.length && <Empty>No students in this class yet.</Empty>}
      {error && <p role="alert" className="glass p-4 text-red-700">{error}</p>}
      {stale && <p role="alert" className="glass p-4 text-amber-800">Date or class changed. Scan again before saving.</p>}
      {rows.length > 0 && !stale && (
        <>
          <ul className="space-y-2" aria-label="Review queue">
            {rows.map((r, i) => (
              <li key={String(r.student_id)} className={`glass flex flex-wrap items-center gap-3 p-3 ${isLow(r) ? 'border-2 border-warning' : ''}`}>
                <span className="flex-1">
                  <b>{nameOf(r.student_id)?.name}</b>, roll {nameOf(r.student_id)?.roll}
                  {isLow(r) && <span className="ml-2 rounded-full bg-warning px-2 text-sm font-bold text-slate-900">Check this</span>}
                  {isLow(r) && <span className="block text-amber-800">{r.unclear_reason || 'Low confidence reading.'}</span>}
                </span>
                <StatusPicker label={nameOf(r.student_id)?.name ?? ''} value={r.status} disabled={!!busy}
                  onChange={(status) => setRows(rows.map((x, j) => (j === i ? { ...x, status } : x)))} />
              </li>
            ))}
          </ul>
          {missing.length > 0 && <p className="glass p-4 text-amber-800">Not read, so not saved: {missing.map((s) => s.name).join(', ')}. Mark them in Manual Attendance.</p>}
          {rows.some(isLow) && (
            <label className="flex gap-2 font-bold"><input type="checkbox" checked={checked} onChange={(e) => setChecked(e.target.checked)} />I checked every flagged row against the register</label>
          )}
          <button className="btn-primary w-full" disabled={!!busy || !ready} onClick={commit}>{busy || `Save ${rows.length} rows`}</button>
        </>
      )}
    </Page>
  );
}
