import { useState } from 'react';
import { dayKey, norm, normClass, type StudentPageProps } from '../student/shared';
import type { AllData, PublicStudent } from '../../types';

export type TeacherPageProps = StudentPageProps;
export type Status = 'P' | 'A' | 'L';
export const STATUSES: Status[] = ['P', 'A', 'L'];

export interface Group { key: string; cls: string; section: string }
const group = (cls: string, section: string): Group => {
  const c = normClass(cls).toUpperCase(), s = section.trim().toUpperCase();
  return { key: s ? `${c}-${s}` : c, cls: c, section: s };
};

/** Class-sections a teacher may act on. "8" covers every section of class 8; "8-A" or "8A" only one. */
export function assignedGroups(assigned: string[] = [], data: AllData | null): Group[] {
  const found = new Map<string, Group>();
  for (const token of assigned) {
    const m = /^(\d{1,2})\s*-?\s*([a-z]?)$/.exec(normClass(token));
    if (!m) continue;
    const sections = m[2] ? [m[2]] : (data?.students ?? [])
      .filter((s) => normClass(s.class) === m[1]).map((s) => String(s.section));
    for (const section of sections) {
      const g = group(m[1], section);
      found.set(g.key, g);
    }
  }
  return [...found.values()].sort((a, b) => a.key.localeCompare(b.key, undefined, { numeric: true }));
}

export const rosterOf = (data: AllData | null, g?: Group): PublicStudent[] =>
  !g ? [] : (data?.students ?? [])
    .filter((s) => normClass(s.class) === norm(g.cls) && norm(s.section) === norm(g.section))
    .sort((a, b) => String(a.roll).localeCompare(String(b.roll), undefined, { numeric: true }));

export function useGroup(assigned: string[] | undefined, data: AllData | null) {
  const groups = assignedGroups(assigned, data);
  const [key, setKey] = useState('');
  const current = groups.find((g) => g.key === key) ?? groups[0];
  return { groups, current, setKey };
}

export function GroupSelect({ groups, current, setKey, disabled }: ReturnType<typeof useGroup> & { disabled?: boolean }) {
  return (
    <label className="block font-bold">Class and section
      <select className="field" value={current?.key ?? ''} disabled={disabled || !groups.length} onChange={(e) => setKey(e.target.value)}>
        {!groups.length && <option value="">No assigned classes found</option>}
        {groups.map((g) => <option key={g.key}>{g.key}</option>)}
      </select>
    </label>
  );
}

export function StatusPicker({ value, onChange, label, disabled }: {
  value?: string; onChange: (s: Status) => void; label: string; disabled?: boolean;
}) {
  const tone: Record<Status, string> = { P: 'bg-success', A: 'bg-alert', L: 'bg-warning' };
  return (
    <div role="group" aria-label={`Attendance for ${label}`} className="flex gap-1">
      {STATUSES.map((s) => (
        <button key={s} type="button" disabled={disabled} aria-pressed={value === s} onClick={() => onChange(s)}
          className={`h-10 w-10 rounded-xl font-bold ${value === s ? `${tone[s]} text-slate-900` : 'bg-white text-brand-deep'}`}>{s}</button>
      ))}
    </div>
  );
}

export { dayKey };
export const today = () => dayKey(new Date().toISOString());

export const toDataUrl = (file: Blob) =>
  new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error('Could not read the file.'));
    reader.readAsDataURL(file);
  });

/** Phone photos are large: shrink to 1600px JPEG before upload. */
export async function prepareImage(file: File) {
  const bitmap = await createImageBitmap(file).catch(() => null);
  if (!bitmap) throw new Error('That image could not be opened. Use a JPG or PNG photo.');
  const scale = Math.min(1, 1600 / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext('2d')!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  return { image_base64: canvas.toDataURL('image/jpeg', 0.85), mime_type: 'image/jpeg' };
}
