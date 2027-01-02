import { useEffect, useState } from 'react';
import { actorFrom, api, type AuthSession, type Contacts } from '../config/api';
import { normalizePhone } from '../utils/phone';
import { norm } from '../pages/student/shared';

export function useContacts(session: AuthSession) {
  const [contacts, setContacts] = useState<Contacts | null>(null);
  const [failed, setFailed] = useState(false);
  const { token } = session;
  useEffect(() => {
    let live = true;
    setContacts(null); setFailed(false);
    api.getContacts(actorFrom(session))
      .then((c) => live && setContacts(c))
      .catch(() => live && setFailed(true));
    return () => { live = false; };
    // Re-fetch only when the login changes, not on every render.
  }, [token]); // eslint-disable-line react-hooks/exhaustive-deps
  const studentPhone = (sid: unknown) => contacts?.students?.find((s) => norm(s.student_id) === norm(sid))?.phone;
  return { contacts, failed, studentPhone };
}

export function WhatsApp({ phone, name }: { phone?: string | number; name: string }) {
  const digits = normalizePhone(String(phone ?? '')) || normalizePhone(`+${phone}`);
  return digits ? (
    <a className="btn bg-success py-1 text-sm text-slate-900" href={`https://wa.me/${digits}`} target="_blank"
      rel="noopener noreferrer" aria-label={`WhatsApp ${name}`}>WhatsApp</a>
  ) : null;
}
