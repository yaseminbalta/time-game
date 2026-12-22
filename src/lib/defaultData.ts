import { getCurrentWeekKey, getWeekDates } from './dates';
import type {
  AttendanceRecord,
  GameItem,
  Homework,
  HomeworkCheck,
  LessonPlanItem,
  ResourceItem,
  Student,
} from './types';

export interface SeedStudentDef {
  id: string;
  firstName: string;
  surnameInitial: string;
  inWeeklyTracker: boolean;
}

// 20 Turkish students: first 10 are enabled for Weekly Tracking by default,
// and all 20 participate in the Söz Hakkı (Participation Picker) menu.
export const INITIAL_STUDENTS: SeedStudentDef[] = [
  { id: 'ogr-01', firstName: 'Elif', surnameInitial: 'K', inWeeklyTracker: true },
  { id: 'ogr-02', firstName: 'Kerem', surnameInitial: 'Y', inWeeklyTracker: true },
  { id: 'ogr-03', firstName: 'Zeynep', surnameInitial: 'A', inWeeklyTracker: true },
  { id: 'ogr-04', firstName: 'Ege', surnameInitial: 'D', inWeeklyTracker: true },
  { id: 'ogr-05', firstName: 'Defne', surnameInitial: 'S', inWeeklyTracker: true },
  { id: 'ogr-06', firstName: 'Arda', surnameInitial: 'T', inWeeklyTracker: true },
  { id: 'ogr-07', firstName: 'Azra', surnameInitial: 'M', inWeeklyTracker: true },
  { id: 'ogr-08', firstName: 'Yusuf', surnameInitial: 'B', inWeeklyTracker: true },
  { id: 'ogr-09', firstName: 'İpek', surnameInitial: 'Ç', inWeeklyTracker: true },
  { id: 'ogr-10', firstName: 'Mert', surnameInitial: 'Ö', inWeeklyTracker: true },
  { id: 'ogr-11', firstName: 'Nehir', surnameInitial: 'G', inWeeklyTracker: false },
  { id: 'ogr-12', firstName: 'Kaan', surnameInitial: 'Ş', inWeeklyTracker: false },
  { id: 'ogr-13', firstName: 'Asya', surnameInitial: 'H', inWeeklyTracker: false },
  { id: 'ogr-14', firstName: 'Emir', surnameInitial: 'E', inWeeklyTracker: false },
  { id: 'ogr-15', firstName: 'Miray', surnameInitial: 'U', inWeeklyTracker: false },
  { id: 'ogr-16', firstName: 'Çınar', surnameInitial: 'P', inWeeklyTracker: false },
  { id: 'ogr-17', firstName: 'Ece', surnameInitial: 'R', inWeeklyTracker: false },
  { id: 'ogr-18', firstName: 'Doruk', surnameInitial: 'N', inWeeklyTracker: false },
  { id: 'ogr-19', firstName: 'Bade', surnameInitial: 'Z', inWeeklyTracker: false },
  { id: 'ogr-20', firstName: 'Alper', surnameInitial: 'V', inWeeklyTracker: false },
];

export function buildLocalFallbackStudents(): Student[] {
  return INITIAL_STUDENTS.map((s, idx) => ({
    id: s.id,
    firstName: s.firstName,
    surnameInitial: s.surnameInitial,
    orderIndex: idx,
    inWeeklyTracker: s.inWeeklyTracker,
    handRaised: idx % 3 === 0,
    pickedInRound: false,
    pickCount: 0,
  }));
}

export function buildInitialHomework(weekKey = getCurrentWeekKey()): Homework[] {
  const days = getWeekDates(weekKey);
  return [
    {
      id: 'odev-01',
      weekKey,
      title: 'Paragrafta Ana Düşünce Çalışma Kağıdı',
      subject: 'Türkçe',
      dueDate: days[2]?.dateKey ?? weekKey,
      description: 'Sayfa 42–45 arasındaki metinleri okuyup ana düşünce sorularını defterinize yazınız.',
      authorId: 'seed',
    },
    {
      id: 'odev-02',
      weekKey,
      title: 'Kesirlerle Toplama ve Çıkarma Problemleri',
      subject: 'Matematik',
      dueDate: days[3]?.dateKey ?? weekKey,
      description: 'Ders kitabındaki 10 problemi çözüm basamaklarıyla birlikte tamamlayınız.',
      authorId: 'seed',
    },
    {
      id: 'odev-03',
      weekKey,
      title: 'Okuma Saati: 20 Sayfa ve Kısa Özet',
      subject: 'Okuma',
      dueDate: days[4]?.dateKey ?? weekKey,
      description: 'Sınıf kitaplığınızdan seçtiğiniz kitaptan 20 sayfa okuyup 3 cümlelik özet çıkarınız.',
      authorId: 'seed',
    },
  ];
}

export function buildInitialHomeworkChecks(weekKey = getCurrentWeekKey()): HomeworkCheck[] {
  const tracked = INITIAL_STUDENTS.slice(0, 10);
  const hwIds = ['odev-01', 'odev-02', 'odev-03'];
  const statuses: HomeworkCheck['status'][] = ['done', 'done', 'done', 'missing', 'pending', 'done', 'excused', 'done', 'done', 'pending'];
  const list: HomeworkCheck[] = [];

  hwIds.forEach((hwId, hIdx) => {
    tracked.forEach((st, sIdx) => {
      const status = statuses[(sIdx + hIdx * 2) % statuses.length];
      list.push({
        id: `${hwId}_${st.id}`,
        homeworkId: hwId,
        studentId: st.id,
        weekKey,
        status: hIdx === 2 ? 'pending' : status,
      });
    });
  });

  return list;
}

export function buildInitialAttendance(weekKey = getCurrentWeekKey()): AttendanceRecord[] {
  const tracked = INITIAL_STUDENTS.slice(0, 10);
  const days = getWeekDates(weekKey);
  const list: AttendanceRecord[] = [];

  days.slice(0, 3).forEach((d, dIdx) => {
    tracked.forEach((st, sIdx) => {
      let status: AttendanceRecord['status'] = 'present';
      if (dIdx === 1 && sIdx === 3) status = 'absent';
      else if (dIdx === 0 && sIdx === 6) status = 'late';
      else if (dIdx === 2 && sIdx === 8) status = 'excused';
      list.push({
        id: `${d.dateKey}_${st.id}`,
        studentId: st.id,
        weekKey,
        dateKey: d.dateKey,
        status,
      });
    });
  });

  return list;
}

export function buildInitialLessonPlans(weekKey = getCurrentWeekKey()): LessonPlanItem[] {
  return [
    {
      id: 'plan-01',
      weekKey,
      dayIndex: 0,
      timeSlot: '09:00 – 09:40',
      subject: 'Türkçe',
      topic: 'Metinde Ana Fikir ve Yardımcı Fikirler',
      materials: 'Türkçe ders kitabı, metin kartları',
      notes: 'Grup halinde kısa metin incelemesi yapılacak.',
      resourceUrl: '',
      authorId: 'seed',
    },
    {
      id: 'plan-02',
      weekKey,
      dayIndex: 1,
      timeSlot: '10:00 – 10:40',
      subject: 'Matematik',
      topic: 'Kesirlerle Toplama ve Çıkarma Uygulamaları',
      materials: 'Kesir takımı, kareli defter',
      notes: 'Görsel modelleme üzerinden günlük hayat problemleri.',
      resourceUrl: '',
      authorId: 'seed',
    },
    {
      id: 'plan-03',
      weekKey,
      dayIndex: 2,
      timeSlot: '11:00 – 11:40',
      subject: 'Fen Bilimleri',
      topic: 'Maddenin Halleri ve Isı Etkisi',
      materials: 'Gözlem formu, deney videosu',
      notes: 'Öğrenciler kısa gözlem notlarını paylaşacak.',
      resourceUrl: '',
      authorId: 'seed',
    },
    {
      id: 'plan-04',
      weekKey,
      dayIndex: 3,
      timeSlot: '09:00 – 09:40',
      subject: 'Sosyal Bilgiler',
      topic: 'Kültürel Mirasımız ve Yerel Değerler',
      materials: 'Harita, fotoğraf seçkisi',
      notes: 'Sözlü sunumlar için Söz Hakkı seçicisi kullanılabilir.',
      resourceUrl: '',
      authorId: 'seed',
    },
    {
      id: 'plan-05',
      weekKey,
      dayIndex: 4,
      timeSlot: '13:30 – 14:10',
      subject: 'Okuma ve Değerlendirme',
      topic: 'Haftalık Kitap Paylaşımı ve Geri Bildirim',
      materials: 'Okuma günlükleri',
      notes: 'Haftalık ödev kontrollerinin değerlendirilmesi.',
      resourceUrl: '',
      authorId: 'seed',
    },
  ];
}

export function buildInitialResources(): ResourceItem[] {
  return [
    {
      id: 'kaynak-01',
      kind: 'duyuru',
      title: 'Yeni Haftaya Hoş Geldiniz',
      content: 'Bu haftaki ödevlerimizi "Haftalık Takip" bölümünden inceleyebilir, teslim tarihlerini tek tıkla Google Takviminize ekleyebilirsiniz.',
      url: '',
      pinned: true,
      authorId: 'seed',
      createdAtMs: Date.now() - 86400000,
    },
    {
      id: 'kaynak-02',
      kind: 'not',
      title: 'Paragraf Sorularında Dikkat Edilecek 3 İpucu',
      content: '1) Önce soru kökünü okuyun. 2) Anahtar kelimelerin altını çizin. 3) Kendi yorumunuz yerine metnin söylediği fikre odaklanın.',
      url: '',
      pinned: false,
      authorId: 'seed',
      createdAtMs: Date.now() - 43200000,
    },
    {
      id: 'kaynak-03',
      kind: 'kaynak',
      title: 'Türk Dil Kurumu Güncel Sözlük',
      content: 'Kelime anlamları ve yazım kurallarını kontrol etmek için güvenilir başvuru kaynağı.',
      url: 'https://sozluk.gov.tr',
      pinned: false,
      authorId: 'seed',
      createdAtMs: Date.now() - 21600000,
    },
  ];
}

export function buildInitialGames(): GameItem[] {
  return [
    {
      id: 'oyun-penguin',
      name: 'Penguen Oyunu',
      url: 'https://penguin-ybxm9b.my.canva.site/',
      category: 'Eğitici Oyun',
      orderIndex: 0,
      authorId: 'seed',
    },
  ];
}

