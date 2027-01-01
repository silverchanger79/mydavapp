import { useState } from 'react';
import { CLASSES, classKey } from '../pages/student/shared';

/** Edits a list like ["7-A", "9"] using dropdowns only. */
export default function ClassAccessPicker({ value, onChange }: { value: string[]; onChange: (v: string[]) => void }) {
  const [cls, setCls] = useState('1');
  const [section, setSection] = useState('A');
  const next = section ? `${cls}-${section}` : cls;
  return (
    <fieldset className="space-y-2">
      <legend className="font-bold">Assigned classes</legend>
      <div className="flex flex-wrap items-end gap-2">
        <label>Class
          <select className="field" value={cls} onChange={(e) => setCls(e.target.value)}>
            {CLASSES.map((c) => <option key={c}>{c}</option>)}
          </select>
        </label>
        <label>Section
          <select className="field" value={section} onChange={(e) => setSection(e.target.value)}>
            {[...'ABCDEFGH'].map((s) => <option key={s}>{s}</option>)}
            <option value="">All sections</option>
          </select>
        </label>
        <button type="button" className="btn-soft" onClick={() => !value.some((v) => classKey(v) === classKey(next)) && onChange([...value, next])}>Add class</button>
      </div>
      <ul className="flex flex-wrap gap-2">
        {value.map((v) => (
          <li key={v}>
            <button type="button" className="rounded-full bg-brand px-3 py-1 font-bold text-white" aria-label={`Remove class ${v}`}
              onClick={() => onChange(value.filter((x) => x !== v))}>{v} ✕</button>
          </li>
        ))}
      </ul>
    </fieldset>
  );
}
