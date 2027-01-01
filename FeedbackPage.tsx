import { useState, type FormEvent } from 'react';
import { Page, identity, type StudentPageProps } from './student/shared';

export default function FeedbackPage(props: StudentPageProps) {
  const { session, data } = props;
  const [category, setCategory] = useState('Bug');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const { cls, section } = identity(session, data);
  const who = [`Name: ${session.name}`, `Role: ${session.role.replace('_', ' ')}`, `ID: ${session.id}`,
    ...(session.role === 'student' && cls ? [`Class: ${cls}-${section}`] : [])];

  function submit(e: FormEvent) {
    e.preventDefault();
    const title = encodeURIComponent(`[myDAV ${category}] ${subject.trim()}`);
    const body = encodeURIComponent(`${message.trim()}\n\n${who.join('\n')}`);
    window.location.href = `mailto:silverchanger79@gmail.com?subject=${title}&body=${body}`;
  }

  return (
    <Page title="Feedback" props={props} standalone>
      <form onSubmit={submit} className="glass space-y-3 p-4">
        <p className="text-sm text-slate-600">{who.join(', ')}</p>
        <label className="block font-bold">Category
          <select className="field" value={category} onChange={(e) => setCategory(e.target.value)}>
            <option>Bug</option><option>Feature Request</option><option>Other</option>
          </select>
        </label>
        <label className="block font-bold">Subject
          <input className="field" required maxLength={100} value={subject} onChange={(e) => setSubject(e.target.value)} />
        </label>
        <label className="block font-bold">Message
          <textarea className="field" required rows={6} maxLength={1500} value={message} onChange={(e) => setMessage(e.target.value)} />
        </label>
        <button className="btn-primary w-full">Open email to send</button>
        <p className="text-sm text-slate-600">Your email app opens with the message filled in. It is sent only when you press Send there.</p>
      </form>
    </Page>
  );
}
