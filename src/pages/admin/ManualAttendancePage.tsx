import SharedManualAttendancePage from '../teacher/ManualAttendancePage';
import { asAllClasses, type AdminPageProps } from './shared';

export default function ManualAttendancePage(props: AdminPageProps) {
  return <SharedManualAttendancePage {...asAllClasses(props)} />;
}
