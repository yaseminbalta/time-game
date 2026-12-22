import type { Homework } from './types';

export const TURKISH_DAYS = [
  'Pazartesi',
  'Salı',
  'Çarşamba',
  'Perşembe',
  'Cuma',
] as const;

export const TURKISH_DAYS_SHORT = ['Pzt', 'Sal', 'Çar', 'Per', 'Cum'] as const;

const TURKISH_MONTHS = [
  'Ocak',
  'Şubat',
  'Mart',
  'Nisan',
  'Mayıs',
  'Haziran',
  'Temmuz',
  'Ağustos',
  'Eylül',
  'Ekim',
  'Kasım',
  'Aralık',
] as const;

const TURKISH_FULL_DAYS = [
  'Pazar',
  'Pazartesi',
  'Salı',
  'Çarşamba',
  'Perşembe',
  'Cuma',
  'Cumartesi',
] as const;

function pad(n: number): string {
  return String(n).padStart(2, '0');
}

export function toDateKey(date: Date): string {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

export function parseDateKey(dateKey: string): Date {
  const [y, m, d] = dateKey.split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
}

export function getMondayDate(date: Date): Date {
  const copy = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  const day = copy.getDay(); // 0 = Sunday
  const diff = day === 0 ? -6 : 1 - day;
  copy.setDate(copy.getDate() + diff);
  return copy;
}

export function getCurrentWeekKey(): string {
  return toDateKey(getMondayDate(new Date()));
}

export function shiftWeekKey(weekKey: string, deltaWeeks: number): string {
  const monday = parseDateKey(weekKey);
  monday.setDate(monday.getDate() + deltaWeeks * 7);
  return toDateKey(monday);
}

export function getWeekDates(weekKey: string): { dateKey: string; dayName: string; shortDay: string; dayNumber: string; label: string }[] {
  const monday = parseDateKey(weekKey);
  return TURKISH_DAYS.map((dayName, idx) => {
    const d = new Date(monday);
    d.setDate(monday.getDate() + idx);
    return {
      dateKey: toDateKey(d),
      dayName,
      shortDay: TURKISH_DAYS_SHORT[idx],
      dayNumber: `${d.getDate()} ${TURKISH_MONTHS[d.getMonth()].slice(0, 3)}`,
      label: `${d.getDate()} ${TURKISH_MONTHS[d.getMonth()]}`,
    };
  });
}

export function formatWeekRange(weekKey: string): string {
  const start = parseDateKey(weekKey);
  const end = new Date(start);
  end.setDate(start.getDate() + 4);
  if (start.getMonth() === end.getMonth()) {
    return `${start.getDate()} – ${end.getDate()} ${TURKISH_MONTHS[end.getMonth()]} ${end.getFullYear()}`;
  }
  return `${start.getDate()} ${TURKISH_MONTHS[start.getMonth()]} – ${end.getDate()} ${TURKISH_MONTHS[end.getMonth()]} ${end.getFullYear()}`;
}

export function formatTurkishDateShort(dateKey: string): string {
  const d = parseDateKey(dateKey);
  return `${d.getDate()} ${TURKISH_MONTHS[d.getMonth()]} ${d.getFullYear()}`;
}

export function formatFullTurkishDate(date: Date): string {
  return `${date.getDate()} ${TURKISH_MONTHS[date.getMonth()]} ${date.getFullYear()}, ${TURKISH_FULL_DAYS[date.getDay()]}`;
}

export function buildGoogleCalendarUrl(hw: Homework): string {
  const start = hw.dueDate.replaceAll('-', '');
  const nextDate = parseDateKey(hw.dueDate);
  nextDate.setDate(nextDate.getDate() + 1);
  const end = toDateKey(nextDate).replaceAll('-', '');

  const title = `[${hw.subject}] ${hw.title}`;
  const detailsParts = [
    hw.description.trim() || 'Haftalık ödev hatırlatması.',
    '',
    'Yasemin BALTA Portalı üzerinden eklendi.',
  ];

  const params = new URLSearchParams({
    action: 'TEMPLATE',
    text: title,
    dates: `${start}/${end}`,
    details: detailsParts.join('\n'),
  });

  return `https://calendar.google.com/calendar/render?${params.toString()}`;
}

function escapeIcsText(val: string): string {
  return val
    .replaceAll('\\', '\\\\')
    .replaceAll('\n', '\\n')
    .replaceAll(',', '\\,')
    .replaceAll(';', '\\;');
}

export function downloadHomeworkIcs(hw: Homework): void {
  const start = hw.dueDate.replaceAll('-', '');
  const nextDate = parseDateKey(hw.dueDate);
  nextDate.setDate(nextDate.getDate() + 1);
  const end = toDateKey(nextDate).replaceAll('-', '');
  const stamp = new Date().toISOString().replace(/[-:]/g, '').split('.')[0] + 'Z';

  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Yasemin BALTA Portali//TR',
    'BEGIN:VEVENT',
    `UID:${hw.id}@yaseminbalta-portal`,
    `DTSTAMP:${stamp}`,
    `DTSTART;VALUE=DATE:${start}`,
    `DTEND;VALUE=DATE:${end}`,
    `SUMMARY:${escapeIcsText(`[${hw.subject}] ${hw.title}`)}`,
    `DESCRIPTION:${escapeIcsText(hw.description || 'Haftalık ödev hatırlatması.')}`,
    'BEGIN:VALARM',
    'TRIGGER:-PT12H',
    'ACTION:DISPLAY',
    'DESCRIPTION:Ödev teslim hatırlatması',
    'END:VALARM',
    'END:VEVENT',
    'END:VCALENDAR',
  ];

  const blob = new Blob([lines.join('\r\n')], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `odev-${hw.dueDate}.ics`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
