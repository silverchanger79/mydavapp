import type { AuthSession } from '../config/api';
import type { AllData } from '../types';
import { assignedGroups, rosterOf } from '../pages/teacher/shared';
import { norm } from '../pages/student/shared';
import { WhatsApp, useContacts } from './contacts';

export default function TeacherContacts({ session, data }: { session: AuthSession; data: AllData | null }) {
  const { contacts, failed, studentPhone } = useContacts(session);
  const students = assignedGroups(session.assignedClasses, data)
    .flatMap((g) => rosterOf(data, g).map((s) => ({ ...s, group: g.key })))
    .filter((s) => studentPhone(s.id));
  const staff = (contacts?.teachers ?? []).filter((t) => norm(t.teacher_id) !== norm(session.id));
  return (
    <article className="glass p-4">
      <h3 className="text-lg">WhatsApp contacts</h3>
      {!contacts && <p role="status">{failed ? 'Contacts are not available right now.' : 'Loading contacts…'}</p>}
      {contacts && !students.length && !staff.length && <p>No numbers have been added yet.</p>}
      <ul className="max-h-64 divide-y divide-sky-top overflow-y-auto">
        {students.map((s) => (
          <li key={String(s.id)} className="flex items-center justify-between gap-2 py-2">
            <span>{s.name}, class {s.group}</span><WhatsApp phone={studentPhone(s.id)} name={s.name} />
          </li>
        ))}
        {staff.map((t) => (
          <li key={t.teacher_id} className="flex items-center justify-between gap-2 py-2">
            <span>{t.name} (teacher)</span><WhatsApp phone={t.phone} name={t.name} />
          </li>
        ))}
      </ul>
    </article>
  );
}
