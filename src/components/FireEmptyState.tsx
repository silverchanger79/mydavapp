export default function FireEmptyState({
  title = 'No scores yet',
  message = 'Rankings appear here once a teacher enters exam marks.',
}: { title?: string; message?: string }) {
  return (
    <div className="glass flex flex-col items-center p-10 text-center">
      <svg viewBox="0 0 100 120" width="110" aria-hidden="true">
        <path className="flame fill-warning" d="M50 4C62 30 88 44 88 76a38 40 0 0 1-76 0c0-20 12-30 20-40 1 10 5 15 10 17C40 36 42 20 50 4z" />
        <path className="flame flame-inner fill-alert" d="M50 46c6 16 22 24 22 43a22 24 0 0 1-44 0c0-12 7-18 12-24 0 7 3 9 6 10-2-10 0-20 4-29z" />
      </svg>
      <h2 className="mt-4 text-2xl">{title}</h2>
      <p className="mt-1 max-w-xs text-slate-600">{message}</p>
    </div>
  );
}
