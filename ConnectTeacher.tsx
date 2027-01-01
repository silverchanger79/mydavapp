import type { AuthSession } from '../config/api';
import { WhatsApp, useContacts } from './contacts';

export default function ConnectTeacher({ session }: { session: AuthSession }) {
  const { contacts, failed } = useContacts(session);
  const teachers = contacts?.teachers ?? [];
  return (
    <article className="glass p-4">
      <h3 className="text-lg">Connect with Teacher</h3>
      {!contacts && <p role="status">{failed ? 'Contacts are not available right now.' : 'Loading contacts…'}</p>}
      {contacts && !teachers.length && <p>No class teacher number has been added yet.</p>}
      <ul>
        {teachers.map((t) => (
          <li key={t.teacher_id} className="flex items-center justify-between gap-2 py-1">
            <b>{t.name}</b><WhatsApp phone={t.phone} name={t.name} />
          </li>
        ))}
      </ul>
    </article>
  );
}
