import SharedOcrAttendancePage from '../teacher/OcrAttendancePage';
import { asAllClasses, type AdminPageProps } from './shared';

export default function OcrAttendancePage(props: AdminPageProps) {
  return <SharedOcrAttendancePage {...asAllClasses(props)} />;
}
