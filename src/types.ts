// Replaces src/types/index.ts: delete that file, because this one takes precedence over it.
// Feedback is sent by email and test questions are local to CustomTestPage, so AllData has neither.
/** Google Sheets may return numeric-looking cells as numbers. */
export type Cell = string | number;

export type Role = 'master_admin' | 'admin' | 'teacher' | 'student';
export type AttendanceStatus = string;

// ---- Sheet tabs (exact column names) ----
export interface StudentRow {
  id: Cell; admission_no: Cell; name: string; class: Cell; section: string;
  roll: Cell; dob: string; pin: Cell; added_by: string;
}
export interface StudentLoginRow {
  student_id: Cell; admission_no: Cell; name: string; class: Cell; section: string;
  roll: Cell; dob: string; password: string; added_by: string;
}
export interface TeacherRow {
  teacher_id: Cell; name: string; pin: Cell; assigned_classes: Cell;
}
export interface TeacherLoginRow {
  teacher_id: Cell; name: string; password: string; assigned_classes: Cell; created_at: string;
}
export interface AttendanceRow {
  date: string; student_id: Cell; status: AttendanceStatus; remarks: string;
}
export interface MarksRow {
  student_id: Cell; exam: string; subject: string; score: Cell; max_score: Cell; exam_id?: string;
}
export interface PtmRow {
  date: string; class: Cell; time: string; room: Cell; remarks: string;
}
export interface HomeworkRow {
  date: string; class: Cell; subject: string; task: string; due_date: string;
}
export interface TimetableRow {
  class: Cell; day: string; period: Cell; subject: string; time: string; updated_at?: string;
}
export interface PdfRow {
  title: string; class: Cell; subject: string; url: string;
}
export interface BookRow {
  id: string; title: string; classLevel: Cell; subject: string; cover_url: string;
  description: string; pages: Cell; book_url: string;
}
export interface PhotoRow {
  timestamp: string; title: string; url: string; uploader: string;
}
export interface AdminRow {
  admin_id: string; name: string; password: string; created_by: string;
  created_at: string; status: string;
}
export interface NoticeRow {
  id: Cell; timestamp: string; title: string; body: string; target_class: Cell;
  priority: string; posted_by: string; expires_on: string; attachment_url: string;
}
export interface LeaderboardRow {
  exam_name: string; class: Cell; section: string; student_id: Cell; student_name: string;
  roll: Cell; total_marks: Cell; max_marks: Cell; updated_by: string; updated_at: string;
  exam_id?: string; exam_date?: string;
}
export interface DoubtRow {
  id: Cell; timestamp: string; student_id: Cell; class: Cell; subject: string;
  question: string; answer: string; model_used: string;
}

// ---- Client-safe views: the UI must never hold secrets ----
export type PublicStudent = Omit<StudentRow, 'pin' | 'dob'>;
export type PublicTeacher = Omit<TeacherRow, 'pin'>;
export type PublicAdmin = Omit<AdminRow, 'password'>;

export interface AllData {
  admins: PublicAdmin[];
  students: PublicStudent[];
  teachers: PublicTeacher[];
  attendance: AttendanceRow[];
  marks: MarksRow[];
  ptm: PtmRow[];
  homework: HomeworkRow[];
  timetable: TimetableRow[];
  pdfs: PdfRow[];
  photos: PhotoRow[];
  books?: BookRow[];
  notices: NoticeRow[];
  leaderboard: LeaderboardRow[];
  doubts: DoubtRow[];
}

export interface Session {
  role: Role;
  id: string;
  name: string;
  class?: string;
  section?: string;
  assignedClasses?: string[];
}

// ---- Attendance OCR ----
export const OCR_CONFIDENCE_THRESHOLD = 0.8;
export interface OcrRow {
  student_id: Cell;
  status: AttendanceStatus;
  confidence: number;
  unclear_reason: string;
}

// ---- Syllabus: class -> subject -> chapter names ----
export type Syllabus = Record<string, Record<string, string[]>>;
