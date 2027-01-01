import { useState } from 'react';
import { useToast } from '../../components/Toast';
import { CLASSES, type StudentPageProps } from '../student/shared';

export type AdminPageProps = StudentPageProps;

/** Admins act on every class, so the shared attendance screens receive all of them. */
export const asAllClasses = (props: AdminPageProps): AdminPageProps => ({
  ...props,
  session: { ...props.session, assignedClasses: CLASSES },
});

/** One write at a time, with error text, success toast and data refresh. */
export function useWrite(onRefresh: () => void | Promise<void>) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const notify = useToast();

  async function run(task: () => Promise<unknown>, success: string) {
    setBusy(true); setError('');
    try {
      await task();
      notify(success, 'success');
      await onRefresh();
      return true;
    } catch (err) {
      setError((err as Error).message);
      return false;
    } finally {
      setBusy(false);
    }
  }
  return { busy, error, setError, run };
}

export const ErrorNote = ({ text }: { text: string }) =>
  text ? <p role="alert" className="glass p-4 text-red-700">{text}</p> : null;
