import { useCallback, useEffect, useState, type FormEvent } from 'react';
import MathText from '../../components/MathText';
import { downloadResultCard } from '../../utils/resultCard';
import { actorFrom, api, loadSyllabus } from '../../config/api';
import type { Syllabus } from '../../types';
import { CLASSES, Page, identity, norm, normClass, type StudentPageProps } from './shared';

interface Question { q: string; options: string[]; answer: string; explanation: string; correct: number }
const strip = (v: unknown) => norm(v).replace(/^[a-d][).:]\s*/, '');

function parse(raw: unknown): Question[] {
  if (!Array.isArray(raw)) return [];
  return raw.flatMap((item: Record<string, unknown>) => {
    const q = String(item?.q ?? item?.question ?? '').trim();
    if (!q) return [];
    const o = item.options ?? item.choices;
    const options = o && typeof o === 'object' ? Object.values(o).map(String).filter((x) => x.trim()) : [];
    const answer = String(item.answer ?? item.correct_answer ?? '').trim();
    let correct = options.findIndex((x) => strip(x) === strip(answer));
    const letter = /^\(?([a-d])(?:[).:]|$)/i.exec(answer);
    if (correct < 0 && letter) correct = 'abcd'.indexOf(letter[1].toLowerCase());
    if (correct >= options.length) correct = -1;
    return [{ q, options, answer, correct, explanation: String(item.explanation ?? '') }];
  });
}

export default function CustomTestPage(props: StudentPageProps) {
  const [syllabus, setSyllabus] = useState<Syllabus | null>(null);
  const [syllabusError, setSyllabusError] = useState('');
  const own = normClass(identity(props.session, props.data).cls);
  const [cls, setCls] = useState(CLASSES.includes(own) ? own : '1');
  const [subject, setSubject] = useState('');
  const [chapter, setChapter] = useState('');
  const [custom, setCustom] = useState('');
  const [count, setCount] = useState(5);
  const [mode, setMode] = useState('MCQ');
  const [difficulty, setDifficulty] = useState('Medium');
  const [meta, setMeta] = useState({ cls: '', subject: '', topic: '' });
  const [submitted, setSubmitted] = useState(false);
  const [solved, setSolved] = useState(false);
  const [written, setWritten] = useState<Record<number, string>>({});
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [questions, setQuestions] = useState<Question[]>([]);
  // Per question: chosen option index for MCQs, or 1 / 0 for self-marked answers.
  const [picks, setPicks] = useState<Record<number, number>>({});

  const load = useCallback(() => {
    setSyllabusError('');
    loadSyllabus().then(setSyllabus).catch((e: Error) => setSyllabusError(e.message));
  }, []);
  useEffect(load, [load]);

  const entry = Object.entries(syllabus ?? {}).find(([k]) => normClass(k) === cls)?.[1] ?? {};
  const chapters = entry[subject] ?? [];
  const topic = custom.trim() || chapter;
  const [attempt, setAttempt] = useState(0);
  const reset = () => { setPicks({}); setWritten({}); setSubmitted(false); setSolved(false); setAttempt((n) => n + 1); };

  async function generate(e: FormEvent) {
    e.preventDefault();
    setBusy(true); setError('');
    try {
      // Code.gs takes only these five fields, so the other choices travel inside `topic`.
      const format = mode === 'MCQ' ? 'every item has exactly 4 options'
        : mode === 'Short Answer' ? 'every item has an empty options array'
        : 'mix items with exactly 4 options and short answer items with an empty options array';
      const full = `${[chapter, custom.trim()].filter(Boolean).join(' - ')}. Difficulty: ${difficulty}; ${format}. Write maths as $...$ LaTeX and escape every backslash for JSON`;
      const res = await api.generateCustomTest({ class: cls, subject: subject.trim(), topic: full, count, mode }, actorFrom(props.session));
      const next = parse((res as { questions?: unknown }).questions);
      if (!next.length) throw new Error('No usable questions came back. Please generate again.');
      reset();
      setMeta({ cls, subject: subject.trim(), topic });
      setQuestions(mode === 'Short Answer' ? next.map((x) => ({ ...x, options: [], correct: -1 })) : next);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  const gradable = (q: Question) => q.correct >= 0;
  const score = questions.filter((q, i) => (gradable(q) ? picks[i] === q.correct : picks[i] === 1)).length;
  const reveal = submitted || solved;
  const subjects = Object.keys(entry);

  return (
    <Page title="Custom Test Generator" props={props} standalone>
      {syllabusError && <p role="alert" className="glass p-4 text-red-700">{syllabusError} <button className="btn-soft" onClick={load}>Try again</button></p>}
      {!syllabus && !syllabusError && <p role="status">Loading syllabus…</p>}
      <form onSubmit={generate} className="glass grid gap-3 p-4 sm:grid-cols-2">
        <label className="font-bold">Class
          <select className="field" value={cls} onChange={(e) => { setCls(e.target.value); setSubject(''); setChapter(''); }}>
            {CLASSES.map((c) => <option key={c}>{c}</option>)}
          </select>
        </label>
        <label className="font-bold">Subject
          {subjects.length ? (
            <select className="field" required value={subject} onChange={(e) => { setSubject(e.target.value); setChapter(''); }}>
              <option value="">Choose a subject</option>
              {subjects.map((x) => <option key={x}>{x}</option>)}
            </select>
          ) : <input className="field" required placeholder="Type the subject" value={subject} onChange={(e) => setSubject(e.target.value)} />}
        </label>
        <label className="font-bold">Chapter
          <select className="field" value={chapter} disabled={!chapters.length} onChange={(e) => setChapter(e.target.value)}>
            <option value="">{chapters.length ? 'Choose a chapter' : 'No chapter list: type a topic'}</option>
            {chapters.map((x) => <option key={x}>{x}</option>)}
          </select>
        </label>
        <label className="font-bold">Custom topic (optional)
          <input className="field" value={custom} maxLength={150} onChange={(e) => setCustom(e.target.value)} />
        </label>
        <label className="font-bold">Questions
          <select className="field" value={count} onChange={(e) => setCount(Number(e.target.value))}>
            {[5, 10, 15, 20].map((n) => <option key={n}>{n}</option>)}
          </select>
        </label>
        <label className="font-bold">Difficulty
          <select className="field" value={difficulty} onChange={(e) => setDifficulty(e.target.value)}>
            <option>Easy</option><option>Medium</option><option>Hard</option>
          </select>
        </label>
        <label className="font-bold">Mode
          <select className="field" value={mode} onChange={(e) => setMode(e.target.value)}>
            <option>MCQ</option><option>Short Answer</option><option>Mixed</option>
          </select>
        </label>
        <button className="btn-primary sm:col-span-2" disabled={busy || !subject.trim() || !topic}>{busy ? 'Generating…' : 'Generate test'}</button>
      </form>
      {error && <p role="alert" className="glass p-4 text-red-700">{error}</p>}
      {questions.length > 0 && (
        <>
          <div className="glass flex flex-wrap items-center justify-between gap-2 p-4">
            <p role="status" className="font-bold">
              {submitted ? `Score ${score} of ${questions.length}` : solved ? 'Solved examples' : 'Interactive Test Mode'}
            </p>
            <label className="flex items-center gap-2">
              <input type="checkbox" checked={solved} disabled={submitted} onChange={(e) => setSolved(e.target.checked)} />
              Show as Solved Examples
            </label>
          </div>
          <ol className="space-y-3">
            {questions.map((q, i) => (
              <li key={`${attempt}-${i}`} className="glass space-y-2 p-4">
                <p className="font-bold">{i + 1}. <MathText text={q.q} /></p>
                {q.options.map((o, j) => (
                  <button key={j} type="button" aria-pressed={picks[i] === j} disabled={reveal} onClick={() => setPicks({ ...picks, [i]: j })}
                    className={`flex w-full gap-2 rounded-2xl border p-3 text-left ${reveal && j === q.correct ? 'border-success bg-emerald-50' : picks[i] === j ? 'border-brand bg-sky-mid' : 'border-sky-top bg-white'}`}>
                    <b>{'ABCDEF'[j]}.</b>
                    <span><MathText text={o.replace(/^\(?[A-Fa-f][).:]\s+/, '')} />{reveal && j === q.correct && ' (correct)'}{submitted && picks[i] === j && j !== q.correct && gradable(q) && ' (your answer)'}</span>
                  </button>
                ))}
                {!q.options.length && !solved && (
                  <textarea className="field" aria-label={`Your answer to question ${i + 1}`} placeholder="Write your answer" readOnly={submitted}
                    value={written[i] ?? ''} onChange={(e) => setWritten({ ...written, [i]: e.target.value })} />
                )}
                {reveal && (
                  <div>
                    <p><b>Answer:</b> <MathText text={q.answer || 'Not provided'} /></p>
                    {q.explanation && <p><MathText text={q.explanation} /></p>}
                    {submitted && !gradable(q) && (
                      <div className="mt-2 flex gap-2">
                        <button className="btn-soft" aria-pressed={picks[i] === 1} onClick={() => setPicks({ ...picks, [i]: 1 })}>I got it right{picks[i] === 1 && ' ✓'}</button>
                        <button className="btn-soft" aria-pressed={picks[i] === 0} onClick={() => setPicks({ ...picks, [i]: 0 })}>I missed it{picks[i] === 0 && ' ✓'}</button>
                      </div>
                    )}
                  </div>
                )}
              </li>
            ))}
          </ol>
          {submitted && (
            <button className="btn-primary w-full" onClick={() => downloadResultCard({
              name: props.session.name, ...meta, score, total: questions.length,
            }).catch((e: Error) => setError(e.message))}>Download Result Card</button>
          )}
          <a className="btn w-full bg-success text-slate-900" target="_blank" rel="noopener noreferrer"
            href={`https://wa.me/?text=${encodeURIComponent(`Join this fun challenge quizzle on myDAV! ${meta.subject}: ${meta.topic} ${window.location.origin}`)}`}>
            Share Challenge on WhatsApp
          </a>
          {submitted ? <button className="btn-soft w-full" onClick={reset}>Retake</button>
            : !solved && <button className="btn-primary w-full" onClick={() => setSubmitted(true)}>Submit Test</button>}
        </>
      )}
    </Page>
  );
}
