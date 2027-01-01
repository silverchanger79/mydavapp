import { useCallback, useRef, useState, type ComponentType } from 'react';
import BottomNav from './components/BottomNav';
import CloudBackground from './components/CloudBackground';
import Navbar from './components/Navbar';
import Sidebar, { type PageId } from './components/Sidebar';
import { ToastProvider } from './components/Toast';
import { api, type AuthSession } from './config/api';
import Feedback from './pages/FeedbackPage';
import WelcomePage from './pages/WelcomePage';
import AdminDashboard from './pages/admin/AdminDashboard';
import AllRosters from './pages/admin/AllRostersPage';
import BooksManage from './pages/admin/BooksManagePage';
import AdminAttendance from './pages/admin/ManualAttendancePage';
import NoticesManage from './pages/admin/NoticesManagePage';
import AdminOcr from './pages/admin/OcrAttendancePage';
import SubAdmins from './pages/admin/SubAdminsPage';
import TeachersManage from './pages/admin/TeachersManagePage';
import Attendance from './pages/student/AttendancePage';
import Books from './pages/student/BooksLibraryPage';
import CustomTest from './pages/student/CustomTestPage';
import DoubtSolver from './pages/student/DoubtSolverPage';
import Guild from './pages/student/GuildPage';
import Leaderboard from './pages/student/LeaderboardPage';
import Notices from './pages/student/NoticesPage';
import Profile from './pages/student/ProfilePage';
import StudentDashboard from './pages/student/StudentDashboard';
import { norm, type StudentPageProps } from './pages/student/shared';
import AddStudent from './pages/teacher/AddStudentPage';
import TeacherBooks from './pages/teacher/BooksLibraryPage';
import TeacherAcademics from './pages/teacher/AcademicsPage';
import Daily from './pages/DailyPage';
import Records from './pages/teacher/RecordsPage';
import StudentAcademics from './pages/student/AcademicsPage';
import TeacherAttendance from './pages/teacher/ManualAttendancePage';
import MyClasses from './pages/teacher/MyClassesPage';
import TeacherOcr from './pages/teacher/OcrAttendancePage';
import PostNotice from './pages/teacher/PostNoticePage';
import TeacherDashboard from './pages/teacher/TeacherDashboard';
import type { AllData, Role } from './types';

/** Secrets and phone numbers never enter app state, even if the server still sends them. */
function scrub(all: AllData): AllData {
  const clean = <T,>(rows: T[] = []) => rows.map((row) => {
    const { pin, dob, password, phone, ...rest } = row as Record<string, unknown>;
    return rest as T;
  });
  return { ...all, students: clean(all.students), teachers: clean(all.teachers), admins: clean(all.admins) };
}

type Routes = Partial<Record<PageId, ComponentType<StudentPageProps>>>;

const admin: Routes = {
  dashboard: AdminDashboard, books: BooksManage, teachers: TeachersManage, notices: NoticesManage,
  attendance: AdminAttendance, ocr: AdminOcr, rosters: AllRosters, feedback: Feedback,
};
// Each role has its own table, so a page from another role can never be reached.
const ROUTES: Record<Role, Routes> = {
  master_admin: { ...admin, subadmins: SubAdmins },
  admin,
  teacher: {
    dashboard: TeacherDashboard, 'add-student': AddStudent, attendance: TeacherAttendance, ocr: TeacherOcr,
    academics: TeacherAcademics, daily: Daily, records: Records, notices: PostNotice, books: TeacherBooks, classes: MyClasses, feedback: Feedback,
  },
  student: {
    dashboard: StudentDashboard, daily: Daily, academics: StudentAcademics, attendance: Attendance, books: Books, test: CustomTest, doubt: DoubtSolver,
    guild: Guild, leaderboard: Leaderboard, notices: Notices, profile: Profile, feedback: Feedback,
  },
};

export default function App() {
  const [session, setSession] = useState<AuthSession | null>(null);
  const [page, setPage] = useState<PageId>('dashboard');
  const [data, setData] = useState<AllData | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [collapsed, setCollapsed] = useState(false);
  const [drawer, setDrawer] = useState(false);
  // Drops replies that arrive after a newer sync or a logout.
  const request = useRef(0);

  const sync = useCallback(async (who: AuthSession) => {
    const id = ++request.current;
    setLoading(true); setError('');
    try {
      const next = await api.refreshData(who);
      if (id === request.current) setData(scrub(next));
    } catch (err) {
      if (id === request.current && (err as Error).message.startsWith('SESSION_EXPIRED')) {
        setSession(null); setData(null);
      } else if (id === request.current) {
        setError(err instanceof TypeError ? 'No connection. Check your internet and try again.' : (err as Error).message);
      }
    } finally {
      if (id === request.current) setLoading(false);
    }
  }, []);

  function login(next: AuthSession) {
    setSession(next); setPage('dashboard');
    void sync(next);
  }

  function logout() {
    request.current++;
    setSession(null); setData(null); setError(''); setLoading(false); setDrawer(false); setPage('dashboard');
  }

  function navigate(next: PageId) {
    setPage(next); setDrawer(false);
    window.scrollTo(0, 0);
  }

  let content;
  if (!session) {
    content = <WelcomePage onLogin={login} />;
  } else {
    // The teachers sheet wins over the login reply, so access changes apply on the next sync.
    const record = data?.teachers?.find((t) => norm(t.teacher_id) === norm(session.id));
    const current: AuthSession = session.role === 'teacher' && record
      ? { ...session, assignedClasses: String(record.assigned_classes).split(',').map((c) => c.trim()).filter(Boolean) }
      : session;
    const active: PageId = ROUTES[current.role][page] ? page : 'dashboard';
    const Screen = ROUTES[current.role][active]!;

    content = (
      <>
        <div className="flex min-h-screen">
          <Sidebar role={current.role} active={active} onNavigate={navigate} onLogout={logout}
            collapsed={collapsed} onToggle={() => setCollapsed((c) => !c)} mobileOpen={drawer} onClose={() => setDrawer(false)} />
          <div className="min-w-0 flex-1">
            <Navbar title="myDAV"
              subtitle={`${current.name}, ${current.role.replace('_', ' ')}`}
              syncing={loading} onSync={() => void sync(current)} onMenu={() => setDrawer(true)} />
            <main>
              <Screen key={active} session={current} data={data} loading={loading} error={error} onRefresh={() => sync(current)} onNavigate={navigate} />
            </main>
          </div>
        </div>
        <BottomNav role={current.role} active={active} onNavigate={navigate} />
      </>
    );
  }

  return (
    <ToastProvider>
      <CloudBackground />
      <div className="relative z-10">{content}</div>
    </ToastProvider>
  );
}
