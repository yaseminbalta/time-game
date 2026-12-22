export const ADMIN_EMAIL = 'yaseminbalta2016@gmail.com';

// Blueprint validation constraints kept in sync with firebase-blueprint.json & firestore.rules
export const LIMITS = {
  firstName: 60,
  surnameInitial: 4,
  lastName: 60,
  teacherNote: 500,
  homeworkTitle: 140,
  subject: 60,
  homeworkDesc: 600,
  gameName: 80,
  gameCategory: 40,
  url: 500,
  timeSlot: 40,
  topic: 200,
  materials: 300,
  planNotes: 600,
  resourceTitle: 140,
  resourceContent: 2000,
  welcomeNote: 400,
} as const;

export const URL_REGEX = /^https?:\/\/.+/;
export const DATE_KEY_REGEX = /^\d{4}-\d{2}-\d{2}$/;

export function isSafeHttpUrl(url: string): boolean {
  const trimmed = url.trim();
  if (!trimmed) return false;
  if (trimmed.length > LIMITS.url) return false;
  if (!URL_REGEX.test(trimmed)) return false;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

export function normalizeUrl(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return '';
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  if (/^[a-zA-Z0-9-]+(\.[a-zA-Z0-9-]+)+/.test(trimmed)) {
    return `https://${trimmed}`;
  }
  return trimmed;
}

export interface PortalSettings {
  hideSurnames: boolean;
  seeded: boolean;
  welcomeNote: string;
}

export interface Student {
  id: string;
  firstName: string;
  surnameInitial: string;
  orderIndex: number;
  inWeeklyTracker: boolean;
  handRaised: boolean;
  pickedInRound: boolean;
  pickCount: number;
}

export interface StudentPrivate {
  lastName: string;
  teacherNote: string;
}

export type HomeworkStatus = 'done' | 'missing' | 'pending' | 'excused';
export type AttendanceStatus = 'present' | 'absent' | 'late' | 'excused';
export type ResourceKind = 'duyuru' | 'not' | 'kaynak';

export interface Homework {
  id: string;
  weekKey: string;
  title: string;
  subject: string;
  dueDate: string;
  description: string;
  authorId: string;
}

export interface HomeworkCheck {
  id: string;
  homeworkId: string;
  studentId: string;
  weekKey: string;
  status: HomeworkStatus;
}

export interface AttendanceRecord {
  id: string;
  studentId: string;
  weekKey: string;
  dateKey: string;
  status: AttendanceStatus;
}

export interface GameItem {
  id: string;
  name: string;
  url: string;
  category: string;
  orderIndex: number;
  authorId: string;
}

export interface LessonPlanItem {
  id: string;
  weekKey: string;
  dayIndex: number; // 0 = Pazartesi ... 4 = Cuma
  timeSlot: string;
  subject: string;
  topic: string;
  materials: string;
  notes: string;
  resourceUrl: string;
  authorId: string;
}

export interface ResourceItem {
  id: string;
  kind: ResourceKind;
  title: string;
  content: string;
  url: string;
  pinned: boolean;
  authorId: string;
  createdAtMs?: number;
}

export type NavTab = 'overview' | 'tracking' | 'picker' | 'plans' | 'resources';

export function formatStudentName(
  student: Student,
  hideSurnames: boolean,
  privateSurname?: string,
  showFullForAdmin?: boolean
): string {
  const first = student.firstName.trim();
  if (showFullForAdmin && !hideSurnames && privateSurname && privateSurname.trim()) {
    return `${first} ${privateSurname.trim()}`;
  }
  if (hideSurnames) {
    return student.surnameInitial ? `${first} ${student.surnameInitial}.` : first;
  }
  return student.surnameInitial ? `${first} ${student.surnameInitial}.` : first;
}
