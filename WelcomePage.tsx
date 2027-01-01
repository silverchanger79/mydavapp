import { useCallback, useState } from 'react';
import { Award, Bell, BookOpen, CheckCircle2, FilePen, MessageCircleQuestion, NotebookPen } from 'lucide-react';
import LoginModal, { type LoginKind } from '../components/LoginModal';
import { LiveClock, ThemeToggle } from '../components/Header';
import type { AuthSession } from '../config/api';

const features = [
  { icon: BookOpen, title: 'Books Library', text: 'PDF books sorted by class and subject.' },
  { icon: FilePen, title: 'Custom Test Generator', text: 'Practise any chapter with a test made for you.' },
  { icon: MessageCircleQuestion, title: 'DOUBTIFY', text: 'One homework doubt at a time, with a worked example.' },
  { icon: CheckCircle2, title: 'Attendance', text: 'See the days you were marked present.' },
  { icon: Award, title: 'Leaderboard', text: 'Follow exam rankings.' },
  { icon: Bell, title: 'Notices', text: 'School circulars in one place.' },
];

export default function WelcomePage({ onLogin }: { onLogin: (session: AuthSession) => void }) {
  const [login, setLogin] = useState<LoginKind | null>(null);
  const close = useCallback(() => setLogin(null), []);

  return (
    <main className="mx-auto max-w-5xl px-4 py-10">
      <section className="grid items-center gap-8 md:grid-cols-2">
        <div>
          <div className="mb-3 flex items-center gap-3"><ThemeToggle /><LiveClock /></div>
          <h1 className="text-6xl md:text-7xl">myDAV</h1>
          <p className="mt-2 text-xl font-bold">DAV Public School, Khagaul</p>
          <p className="mt-3 max-w-sm text-slate-700">Books, attendance, marks and notices for students, teachers and staff.</p>
          <div className="mt-6 flex flex-wrap gap-3">
            <button className="btn-primary" onClick={() => setLogin('student')}>Student login</button>
            <button className="btn-soft" onClick={() => setLogin('teacher')}>Teacher login</button>
            <button className="btn-soft" onClick={() => setLogin('admin')}>Admin login</button>
          </div>
        </div>
        <div aria-hidden="true" className="space-y-4">
          <div className="glass flex w-64 items-center gap-3 p-4 md:ml-auto">
            <CheckCircle2 className="text-success" /><b>Attendance at a glance</b>
          </div>
          <div className="glass flex w-64 items-center gap-3 p-4">
            <NotebookPen className="text-brand" /><b>Homework by class</b>
          </div>
          <div className="glass flex w-64 items-center gap-3 p-4 md:mx-auto">
            <Award className="text-warning" /><b>Exam marks</b>
          </div>
        </div>
      </section>
      <section className="mt-14 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {features.map(({ icon: Icon, title, text }) => (
          <article key={title} className="glass p-5">
            <Icon className="text-brand" />
            <h2 className="mt-2 text-lg">{title}</h2>
            <p className="text-slate-600">{text}</p>
          </article>
        ))}
      </section>
      {login && <LoginModal initial={login} onClose={close} onLogin={onLogin} />}
    </main>
  );
}
