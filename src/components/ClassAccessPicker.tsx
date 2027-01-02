import { useState } from 'react';
import { CLASSES } from '../pages/student/shared';
import type { TimetableRow } from '../types';

const SECTIONS = [...'ABCDEFGHIJKLMNOPQRSTUVWXYZ'];

/** "Class 7-d", "7-D" and "7D" all become "7D". */
export const classToken = (value: unknown) =>
  String(value ?? '').toUpperCase().replace(/^\s*CLASS/, '').replace(/[\s-]/g, '');

/** The value saved to the assigned_classes column, for example "7D,8J". */
export const toAssignedClasses = (values: string[]) =>
  [...new Set(values.map(classToken).filter(Boolean))].join(',');

/**
 * Day and period slots that two or more of these classes both use. The timetable has no
 * teacher column, so a shared slot is only a possible clash for the admin to check.
 */
function sharedSlots(classes: string[], timetable: TimetableRow[]) {
  const slots = new Map<string, Set<string>>();
  timetable.forEach((row) => {
    const token = classToken(row.class);
    // An older entry without a section ("9") covers 9A, 9B and so on.
    if (!classes.some((c) => c === token || (/^\d+$/.test(c) && token.replace(/[A-Z]$/, '') === c))) return;
    const slot = `${String(row.day).trim()} period ${String(row.period).trim()}`;
    slots.set(slot, (slots.get(slot) ?? new Set<string>()).add(token));
  });
  return [...slots]
    .filter(([, set]) => set.size > 1)
    .map(([slot, set]) => `${slot}: ${[...set].join(', ')}`);
}

interface Props {
  value: string[];
  onChange: (value: string[]) => void;
  timetable?: TimetableRow[];
}

/** Edits a list like ["7D", "8J"] using dropdowns only. */
export default function ClassAccessPicker({ value, onChange, timetable = [] }: Props) {
  const [cls, setCls] = useState('1');
  const [section, setSection] = useState('A');
  const [duplicate, setDuplicate] = useState('');
  const tokens = value.map(classToken);
  const clashes = sharedSlots(tokens, timetable);
  const noSection = tokens.filter((t) => !/^\d{1,2}[A-Z]$/.test(t));

  function add() {
    const next = `${cls}${section}`;
    if (tokens.includes(next)) return setDuplicate(`${next} is already assigned.`);
    setDuplicate('');
    onChange([...value, next]);
  }

  return (
    <fieldset className="space-y-2">
      <legend className="font-bold">Assigned classes</legend>
      <div className="flex flex-wrap items-end gap-2">
        <label>Class
          <select className="field" value={cls} onChange={(e) => { setCls(e.target.value); setDuplicate(''); }}>
            {CLASSES.map((c) => <option key={c}>{c}</option>)}
          </select>
        </label>
        <label>Section
          <select className="field" value={section} onChange={(e) => { setSection(e.target.value); setDuplicate(''); }}>
            {SECTIONS.map((s) => <option key={s}>{s}</option>)}
          </select>
        </label>
        <button type="button" className="btn-soft" onClick={add}>Add class</button>
      </div>
      {duplicate && <p role="status" className="text-sm font-bold text-amber-800">{duplicate}</p>}
      <ul className="flex flex-wrap gap-2">
        {value.map((v) => (
          <li key={v}>
            <button type="button" className="rounded-full bg-brand px-3 py-1 font-bold text-white" aria-label={`Remove class ${v}`}
              onClick={() => onChange(value.filter((x) => x !== v))}>{v} ✕</button>
          </li>
        ))}
      </ul>
      {noSection.length > 0 && (
        <p role="status" className="text-sm font-bold text-amber-800">
          {noSection.join(', ')} has no single section. Remove it and add specific sections.
        </p>
      )}
      {clashes.length > 0 && (
        <div role="status" className="rounded-2xl border border-warning p-3 text-sm">
          <p className="font-bold text-amber-800">Possible timetable clash (you can still save):</p>
          <ul>{clashes.slice(0, 4).map((c) => <li key={c}>{c}</li>)}</ul>
          {clashes.length > 4 && <p>and {clashes.length - 4} more.</p>}
        </div>
      )}
    </fieldset>
  );
}
