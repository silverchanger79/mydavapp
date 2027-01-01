import { useState, type FormEvent } from 'react';
import MathText from '../../components/MathText';
import { RefreshButton } from '../../components/Header';
import { actorFrom, api, type DoubtReply } from '../../config/api';
import { prepareImage } from '../teacher/shared';
import { Empty, Page, formatDate, norm, type StudentPageProps } from './shared';

const Diagram = ({ svg }: { svg: string }) => (
  // Shown as an image, so scripts and outside links inside the SVG cannot run or load.
  <figure className="qr-pad rounded-2xl p-2">
    <img src={`data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`} alt="Diagram for this answer" className="mx-auto max-h-80 w-full" />
    <figcaption className="text-center text-xs">AI-drawn diagram. Check it against your textbook.</figcaption>
  </figure>
);

export default function DoubtSolverPage(props: StudentPageProps) {
  const { session, data, loading, onRefresh } = props;
  const [subject, setSubject] = useState('');
  const [question, setQuestion] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [fileKey, setFileKey] = useState(0);
  const [thread, setThread] = useState<{ id: string; left: number; turns: { q: string; reply: DoubtReply }[] } | null>(null);
  const [notice, setNotice] = useState<DoubtReply | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const clearInput = () => { setQuestion(''); setFile(null); setFileKey((n) => n + 1); };
  const reset = () => { clearInput(); setThread(null); setNotice(null); setError(''); };
  const past = (data?.doubts ?? []).filter((d) => norm(d.student_id) === norm(session.id)).slice().reverse();

  async function ask(e: FormEvent) {
    e.preventDefault();
    const q = question.trim();
    if (!q && !file) return setError('Type your doubt or attach one photo.');
    setBusy(true); setError(''); setNotice(null);
    try {
      const reply = await api.askDoubt({
        subject, question: q, ...(thread ? { doubt_id: thread.id } : {}), ...(file ? await prepareImage(file) : {}),
      }, actorFrom(session));
      clearInput();
      if (reply.deflect || reply.pick || reply.help || !reply.id) return setNotice(reply);
      setThread({ id: reply.id, left: reply.left ?? 0, turns: [...(thread?.turns ?? []), { q: q || 'Photo doubt', reply }] });
      void onRefresh();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <Page title="DOUBTIFY" props={props} standalone>
      <div className="flex flex-wrap gap-2">
        <button className="btn-soft" onClick={reset}>New Doubt</button>
        <button className="btn-soft" onClick={() => { clearInput(); setNotice(null); setError(''); }}>Wrong upload? Reset</button>
        <RefreshButton onRefresh={onRefresh} loading={loading} />
      </div>
      {thread?.turns.map((t, i) => (
        <article key={i} className="glass space-y-2 p-4">
          <h3 className="text-lg">{t.q}</h3>
          <div className="whitespace-pre-wrap"><MathText text={t.reply.answer} /></div>
          {t.reply.diagram && <Diagram svg={t.reply.diagram} />}
        </article>
      ))}
      {notice?.answer && <p role="status" className="glass p-4 font-bold">{notice.answer}</p>}
      {notice?.help && (
        <p role="alert" className="glass border-2 border-alert p-4">
          If you are hurt, unsafe or thinking of harming yourself, tell a teacher or a trusted adult now.
          You can call <b>Childline 1098</b>, <b>Tele-MANAS 14416</b> or <b>112</b> in an emergency.
        </p>
      )}
      {thread && thread.left <= 0 ? <Empty>No follow-ups left for this doubt. Press New Doubt.</Empty> : (
        <form onSubmit={ask} className="glass space-y-3 p-4">
          {thread && <p className="font-bold">Follow-up on this doubt ({thread.left} left)</p>}
          <label className="block font-bold">Subject<input className="field" required value={subject} onChange={(e) => setSubject(e.target.value)} /></label>
          <label className="block font-bold">Your doubt (one question)
            <textarea className="field" rows={4} maxLength={2000} value={question} onChange={(e) => setQuestion(e.target.value)} />
          </label>
          <label className="block font-bold">Or one photo of the question
            <input key={fileKey} className="field" type="file" accept="image/*" onChange={(e) => setFile(e.target.files?.[0] ?? null)} />
          </label>
          <button className="btn-primary w-full" disabled={busy}>{busy ? 'Solving…' : 'Solve my doubt'}</button>
        </form>
      )}
      {error && <p role="alert" className="glass p-4 text-red-700">{error}</p>}
      <p className="text-sm text-slate-600">Answers can be wrong. Check with your teacher. Need help at school? Tell any teacher.</p>
      <h3 className="text-xl">Your past doubts</h3>
      {!past.length && <Empty>No past doubts yet.</Empty>}
      {past.map((d) => (
        <details key={String(d.id)} className="glass p-4">
          <summary className="cursor-pointer font-bold">{d.subject}: {d.question}</summary>
          <p className="text-sm">{formatDate(d.timestamp)}</p>
          <div className="whitespace-pre-wrap"><MathText text={d.answer} /></div>
        </details>
      ))}
    </Page>
  );
}
