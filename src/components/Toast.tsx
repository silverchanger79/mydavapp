import { createContext, useCallback, useContext, useRef, useState, type ReactNode } from 'react';

type Tone = 'success' | 'error' | 'info';
type Notify = (message: string, tone?: Tone) => void;
const ToastContext = createContext<Notify>(() => {});
export const useToast = () => useContext(ToastContext);

const tones: Record<Tone, string> = { success: 'bg-success', error: 'bg-alert', info: 'bg-brand-deep' };

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toast, setToast] = useState<{ message: string; tone: Tone } | null>(null);
  const timer = useRef<number>();
  const notify = useCallback<Notify>((message, tone = 'info') => {
    window.clearTimeout(timer.current);
    setToast({ message, tone });
    timer.current = window.setTimeout(() => setToast(null), 4000);
  }, []);

  return (
    <ToastContext.Provider value={notify}>
      {children}
      <div role="status" aria-live="polite" className="pointer-events-none fixed inset-x-4 bottom-24 z-[60] flex justify-center md:bottom-6">
        {toast && (
          <p className={`rounded-2xl px-5 py-3 font-bold text-white shadow-cloud ${tones[toast.tone]}`}>{toast.message}</p>
        )}
      </div>
    </ToastContext.Provider>
  );
}
