import type { AllData, BookRow, OcrRow, Session, Syllabus } from '../types';

export const API_URL =
  'https://script.google.com/macros/s/AKfycbx-uo--SKi13SiTd89OjG7NbfJSVpY1bOmxfZmmjq5KhOWX73qYiGk3v_Ivm8_wuzTwGA/exec';

export type ApiResult<T = object> = T & { ok?: boolean; error?: string; message?: string };
type Payload = Record<string, unknown>;

export class ApiError extends Error {}

async function parse<T>(response: Response): Promise<T> {
  if (!response.ok) throw new ApiError(`Server returned ${response.status}. Try again.`);
  let data: ApiResult<T>;
  try {
    data = (await response.json()) as ApiResult<T>;
  } catch {
    throw new ApiError('The server sent an unreadable reply. Try again.');
  }
  if (data.ok === false || (data.ok === undefined && data.error)) throw new ApiError(data.error ?? data.message ?? 'Request failed.');
  return data;
}

export async function post<T = object>(action: string, payload: Payload = {}): Promise<ApiResult<T>> {
  // text/plain avoids a CORS preflight, which Apps Script web apps cannot answer.
  const response = await fetch(API_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'text/plain;charset=utf-8' },
    body: JSON.stringify({ ...payload, action }),
  });
  return parse<ApiResult<T>>(response);
}

/** The server issues the token and looks up role and classes itself. */
export interface Actor { token: string }
export type AuthSession = Session & Actor;
export const actorFrom = (s: AuthSession): Actor => ({ token: s.token });

export interface LoginPayload { id: string; password: string }
export interface LoginResponse {
  token?: string; role?: string; id?: string; name?: string; class?: string | number;
  section?: string; assigned_classes?: string | number;
}
export interface ScannedMarks {
  student_id: string; scores: Record<string, number | string>; confidence: number; unclear_reason?: string;
}
export interface Contacts {
  teachers?: { teacher_id: string; name: string; phone: string | number }[];
  students?: { student_id: string; phone: string | number }[];
}
export interface DoubtReply {
  id?: string; answer: string; diagram?: string; left?: number;
  deflect?: boolean; pick?: boolean; help?: boolean;
}
export interface Photo { image_base64: string; mime_type: string }
interface AttendanceInput { date: string; student_id: string; status: string; remarks: string }

const write = <T = object>(action: string, p: object, a: Actor) => post<T>(action, { ...p, token: a.token });

export const api = {
  loginAdmin: (p: LoginPayload) => post<LoginResponse>('login_admin', { ...p }),
  loginTeacher: (p: LoginPayload) => post<LoginResponse>('login_teacher', { ...p }),
  loginStudent: (p: LoginPayload) => post<LoginResponse>('login_student', { ...p }),
  refreshData: (a: Actor) => write<AllData>('refresh_data', {}, a),
  getContacts: (a: Actor) => write<Contacts>('get_contacts', {}, a),

  addAdmin: (p: { admin_id: string; name: string; password: string }, a: Actor) => write('add_admin', p, a),
  deleteAdmin: (p: { target_admin_id: string }, a: Actor) => write('delete_admin', p, a),
  addTeacher: (p: { teacher_id: string; name: string; password: string; assigned_classes: string; phone?: string }, a: Actor) =>
    write('add_teacher', p, a),
  updateTeacherAccess: (p: { teacher_id: string; assigned_classes: string; phone?: string }, a: Actor) =>
    write('update_teacher_access', p, a),
  addStudent: (p: {
    admission_no: string; name: string; class: string; section: string; roll: string; dob: string;
    phone?: string; confirm_duplicate?: boolean;
  }, a: Actor) => write<{ student_id?: string; password?: string; duplicate_warning?: boolean }>('add_student', p, a),
  archiveStudent: (p: { student_id: string }, a: Actor) => write('archive_student', p, a),
  addAttendance: (p: AttendanceInput, a: Actor) => write('add_attendance', p, a),
  updateAttendance: (p: AttendanceInput, a: Actor) => write('update_attendance', p, a),
  upsertTimetable: (p: {
    class_section: string; base_updated_at: string;
    rows: { day: string; period: string; subject: string; time: string }[];
  }, a: Actor) => write('upsert_timetable', p, a),
  addHomework: (p: {
    class_section: string; date: string;
    entries: { subject: string; task: string; due_date: string; original_subject?: string }[];
  }, a: Actor) => write('add_homework', p, a),
  saveExamMarks: (p: {
    examId: string; exam_name: string; exam_date: string; class_section: string;
    subjects: { subject: string; max: number }[];
    rows: { student_id: string; scores: Record<string, string> }[];
  }, a: Actor) => write<{ examId?: string }>('save_exam_marks', p, a),
  addNotice: (p: {
    title: string; body: string; target_class: string; priority: string;
    file_name?: string; mime_type?: string; file_base64?: string;
  }, a: Actor) => write('add_notice', p, a),
  saveBook: (p: Omit<BookRow, 'id'> & { id?: string }, a: Actor) => write('save_book', p, a),
  uploadCover: (p: Photo, a: Actor) => write<{ url?: string }>('upload_cover', p, a),

  scanAttendancePhoto: (p: Photo & { roster: unknown[] }, a: Actor) => write<{ rows: OcrRow[] }>('scan_attendance_photo', p, a),
  scanMarks: (p: Photo & { roster: unknown[]; subjects: string[] }, a: Actor) => write<{ rows?: ScannedMarks[] }>('scan_marks_photo', p, a),
  scanHomework: (p: Photo & { subjects: string[] }, a: Actor) =>
    write<{ rows?: { subject: string; task: string; due_date: string }[] }>('scan_homework_photo', p, a),

  askDoubt: (p: Partial<Photo> & { subject: string; question: string; doubt_id?: string }, a: Actor) =>
    write<DoubtReply>('ai_doubt', p, a),
  generateCustomTest: (p: { class: string; subject: string; topic: string; count: number; mode: string }, a: Actor) =>
    write<{ questions?: unknown }>('generate_custom_test', p, a),
};

const isObject = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v);

export async function loadSyllabus(): Promise<Syllabus> {
  const response = await fetch('/syllabus.json');
  if (!response.ok) throw new ApiError('Could not load the syllabus.');
  const raw: unknown = await response.json();
  const root = isObject(raw) && isObject(raw.classes) ? raw.classes : raw;
  if (!isObject(root)) throw new ApiError('syllabus.json has an unexpected format.');

  const result: Syllabus = {};
  for (const [cls, subjects] of Object.entries(root)) {
    if (!isObject(subjects)) continue;
    result[cls] = {};
    for (const [subject, chapters] of Object.entries(subjects)) {
      result[cls][subject] = Array.isArray(chapters) ? chapters.map(String) : [];
    }
  }
  if (Object.keys(result).length === 0) {
    throw new ApiError('syllabus.json has an unexpected format.');
  }
  return result;
}
