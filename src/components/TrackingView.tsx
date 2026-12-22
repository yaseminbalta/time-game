import {
  CalendarPlus,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  Download,
  Minus,
  Plus,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import { useState, type FormEvent } from 'react';
import {
  buildGoogleCalendarUrl,
  downloadHomeworkIcs,
  formatTurkishDateShort,
  formatWeekRange,
  getCurrentWeekKey,
  getWeekDates,
  shiftWeekKey,
} from '../lib/dates';
import {
  formatStudentName,
  LIMITS,
  type AttendanceRecord,
  type AttendanceStatus,
  type Homework,
  type HomeworkCheck,
  type HomeworkStatus,
  type PortalSettings,
  type Student,
} from '../lib/types';

interface TrackingViewProps {
  weekKey: string;
  onWeekChange: (next: string) => void;
  students: Student[];
  settings: PortalSettings;
  homeworkList: Homework[];
  homeworkChecks: HomeworkCheck[];
  attendanceRecords: AttendanceRecord[];
  canEdit: boolean;
  onOpenAdminStudents: () => void;
  onAddHomework: (hw: { title: string; subject: string; dueDate: string; description: string }) => Promise<void>;
  onDeleteHomework: (id: string) => Promise<void>;
  onCycleHomeworkCheck: (homeworkId: string, studentId: string, current: HomeworkStatus) => Promise<void>;
  onCycleAttendance: (dateKey: string, studentId: string, current: AttendanceStatus) => Promise<void>;
}

const HW_STATUS_META: Record<HomeworkStatus, { label: string; colorClass: string; Icon: typeof Check }> = {
  done: { label: 'Yapıldı', colorClass: 'text-[#047857]', Icon: Check },
  missing: { label: 'Eksik', colorClass: 'text-[#B91C1C]', Icon: X },
  pending: { label: 'Bekliyor', colorClass: 'text-[#64748B]', Icon: Minus },
  excused: { label: 'İzinli', colorClass: 'text-[#B45309]', Icon: Clock },
};

const ATT_STATUS_META: Record<AttendanceStatus, { label: string; colorClass: string; Icon: typeof Check }> = {
  present: { label: 'Var', colorClass: 'text-[#047857]', Icon: Check },
  absent: { label: 'Yok', colorClass: 'text-[#B91C1C]', Icon: X },
  late: { label: 'Geç', colorClass: 'text-[#B45309]', Icon: Clock },
  excused: { label: 'İzinli', colorClass: 'text-[#475569]', Icon: Minus },
};

export function TrackingView({
  weekKey,
  onWeekChange,
  students,
  settings,
  homeworkList,
  homeworkChecks,
  attendanceRecords,
  canEdit,
  onOpenAdminStudents,
  onAddHomework,
  onDeleteHomework,
  onCycleHomeworkCheck,
  onCycleAttendance,
}: TrackingViewProps) {
  const [subTab, setSubTab] = useState<'homework' | 'attendance'>('homework');
  const [showAddForm, setShowAddForm] = useState(false);

  const weekDates = getWeekDates(weekKey);
  const trackedStudents = students.filter((s) => s.inWeeklyTracker);
  const weekHomework = homeworkList.filter((h) => h.weekKey === weekKey);

  // Add homework form state
  const [title, setTitle] = useState('');
  const [subject, setSubject] = useState('Türkçe');
  const [dueDate, setDueDate] = useState(weekDates[4]?.dateKey ?? weekKey);
  const [description, setDescription] = useState('');
  const [formErr, setFormErr] = useState('');
  const [saving, setSaving] = useState(false);

  const getCheckStatus = (hwId: string, studentId: string): HomeworkStatus => {
    const found = homeworkChecks.find((c) => c.homeworkId === hwId && c.studentId === studentId);
    return found?.status ?? 'pending';
  };

  const getAttendanceStatus = (dateKey: string, studentId: string): AttendanceStatus => {
    const found = attendanceRecords.find((a) => a.dateKey === dateKey && a.studentId === studentId);
    return found?.status ?? 'present';
  };

  const handleSubmitHw = async (e: FormEvent) => {
    e.preventDefault();
    setFormErr('');
    if (!title.trim()) {
      setFormErr('Ödev başlığını yazın.');
      return;
    }
    if (!subject.trim()) {
      setFormErr('Ders adını yazın.');
      return;
    }
    setSaving(true);
    try {
      await onAddHomework({
        title: title.trim().slice(0, LIMITS.homeworkTitle),
        subject: subject.trim().slice(0, LIMITS.subject),
        dueDate: dueDate || weekDates[4]?.dateKey || weekKey,
        description: description.trim().slice(0, LIMITS.homeworkDesc),
      });
      setTitle('');
      setDescription('');
      setShowAddForm(false);
    } catch {
      setFormErr('Ödev eklenirken hata oluştu.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Page header + Week selector */}
      <section className="bg-white border border-[#E2E7EE] rounded-2xl p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="font-display text-2xl sm:text-3xl font-semibold text-[#0F172A]">
              Haftalık Takip
            </h1>
            <p className="text-sm text-[#526071] mt-1">
              Ödev teslim durumları ve haftalık devamsızlık çizelgesi ({trackedStudents.length} öğrenci).
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => onWeekChange(shiftWeekKey(weekKey, -1))}
              aria-label="Önceki hafta"
              className="p-2 rounded-lg border border-[#E2E7EE] text-[#334155] hover:bg-[#F8FAFC] cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => onWeekChange(getCurrentWeekKey())}
              className="px-3 py-2 rounded-lg border border-[#E2E7EE] font-mono text-xs font-medium text-[#0F172A] hover:bg-[#F8FAFC] tabular-nums whitespace-nowrap shrink-0 cursor-pointer"
              title="Bu haftaya dön"
            >
              {formatWeekRange(weekKey)}
            </button>
            <button
              type="button"
              onClick={() => onWeekChange(shiftWeekKey(weekKey, 1))}
              aria-label="Sonraki hafta"
              className="p-2 rounded-lg border border-[#E2E7EE] text-[#334155] hover:bg-[#F8FAFC] cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Sub-tab switch + Admin actions */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-[#E2E7EE]">
          <div className="inline-flex items-center gap-1 p-1 bg-[#F1F5F9] rounded-lg">
            <button
              type="button"
              onClick={() => setSubTab('homework')}
              className={`px-4 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                subTab === 'homework'
                  ? 'bg-white text-[#0F172A] shadow-sm'
                  : 'text-[#526071] hover:text-[#0F172A]'
              }`}
            >
              Ödev Takibi
            </button>
            <button
              type="button"
              onClick={() => setSubTab('attendance')}
              className={`px-4 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                subTab === 'attendance'
                  ? 'bg-white text-[#0F172A] shadow-sm'
                  : 'text-[#526071] hover:text-[#0F172A]'
              }`}
            >
              Devamsızlık Takibi
            </button>
          </div>

          {canEdit && (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onOpenAdminStudents}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#E2E7EE] text-xs font-medium text-[#334155] hover:bg-[#F8FAFC] whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Users className="w-3.5 h-3.5" />
                <span>Öğrenciler</span>
              </button>
              {subTab === 'homework' && (
                <button
                  type="button"
                  onClick={() => {
                    setDueDate(weekDates[4]?.dateKey ?? weekKey);
                    setShowAddForm((prev) => !prev);
                  }}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#C8102E] text-white text-xs font-medium hover:bg-[#A00D24] whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>{showAddForm ? 'Formu Kapat' : 'Ödev Ekle'}</span>
                </button>
              )}
            </div>
          )}
        </div>

        {/* Admin add homework form */}
        {canEdit && subTab === 'homework' && showAddForm && (
          <form onSubmit={handleSubmitHw} className="pt-4 border-t border-[#E2E7EE] space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="sm:col-span-2">
                <label htmlFor="hw-title" className="block text-xs font-medium text-[#526071] mb-1">
                  Ödev Başlığı
                </label>
                <input
                  id="hw-title"
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  maxLength={LIMITS.homeworkTitle}
                  placeholder="Örn: Kitap Özeti ve Değerlendirme"
                  className="w-full px-3 py-2 text-sm border border-[#E2E7EE] rounded-lg focus:outline-none focus:border-[#C8102E]"
                />
              </div>
              <div>
                <label htmlFor="hw-subject" className="block text-xs font-medium text-[#526071] mb-1">
                  Ders
                </label>
                <input
                  id="hw-subject"
                  type="text"
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  maxLength={LIMITS.subject}
                  placeholder="Örn: Türkçe"
                  className="w-full px-3 py-2 text-sm border border-[#E2E7EE] rounded-lg focus:outline-none focus:border-[#C8102E]"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label htmlFor="hw-due" className="block text-xs font-medium text-[#526071] mb-1">
                  Teslim Tarihi
                </label>
                <input
                  id="hw-due"
                  type="date"
                  value={dueDate}
                  onChange={(e) => setDueDate(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-[#E2E7EE] rounded-lg focus:outline-none focus:border-[#C8102E]"
                />
              </div>
              <div className="sm:col-span-2">
                <label htmlFor="hw-desc" className="block text-xs font-medium text-[#526071] mb-1">
                  Açıklama
                </label>
                <input
                  id="hw-desc"
                  type="text"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  maxLength={LIMITS.homeworkDesc}
                  placeholder="Sayfa aralığı veya kısa yönerge..."
                  className="w-full px-3 py-2 text-sm border border-[#E2E7EE] rounded-lg focus:outline-none focus:border-[#C8102E]"
                />
              </div>
            </div>

            {formErr && <p className="text-xs text-[#C8102E]">{formErr}</p>}
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowAddForm(false)}
                className="px-4 py-2 rounded-lg text-xs font-medium text-[#526071] hover:bg-[#F1F5F9] cursor-pointer"
              >
                Vazgeç
              </button>
              <button
                type="submit"
                disabled={saving}
                className="px-4 py-2 rounded-lg bg-[#C8102E] text-white text-xs font-medium hover:bg-[#A00D24] disabled:opacity-60 cursor-pointer"
              >
                {saving ? 'Ekleniyor...' : 'Ödevi Kaydet'}
              </button>
            </div>
          </form>
        )}
      </section>

      {subTab === 'homework' ? (
        <>
          {/* Homework cards with Google Calendar add */}
          <section className="bg-white border border-[#E2E7EE] rounded-2xl p-6">
            <h2 className="font-display text-lg font-semibold text-[#0F172A] mb-4">
              Haftalık Ödev Listesi
            </h2>
            {weekHomework.length === 0 ? (
              <p className="text-sm text-[#64748B] py-4">
                Bu hafta için kayıtlı ödev bulunmuyor.
              </p>
            ) : (
              <ul className="divide-y divide-[#EEF2F6]">
                {weekHomework.map((hw) => (
                  <li key={hw.id} className="py-4 first:pt-0 last:pb-0 flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                    <div className="min-w-0 space-y-1">
                      <div className="text-xs text-[#64748B] flex items-center gap-2">
                        <span className="font-medium text-[#334155]">{hw.subject}</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono tabular-nums">Teslim: {formatTurkishDateShort(hw.dueDate)}</span>
                      </div>
                      <h3 className="text-[15px] font-semibold text-[#0F172A]">{hw.title}</h3>
                      {hw.description && (
                        <p className="text-sm text-[#526071] leading-relaxed">{hw.description}</p>
                      )}
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <a
                        href={buildGoogleCalendarUrl(hw)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#CBD5E1] text-xs font-medium text-[#0F172A] hover:border-[#C8102E] hover:text-[#C8102E] transition-colors whitespace-nowrap shrink-0"
                      >
                        <CalendarPlus className="w-3.5 h-3.5" />
                        <span>Google Takvime Ekle</span>
                      </a>
                      <button
                        type="button"
                        onClick={() => downloadHomeworkIcs(hw)}
                        title="ICS dosyası indir"
                        aria-label={`${hw.title} ICS indir`}
                        className="p-1.5 rounded-lg border border-[#E2E7EE] text-[#526071] hover:text-[#0F172A] cursor-pointer"
                      >
                        <Download className="w-3.5 h-3.5" />
                      </button>
                      {canEdit && (
                        <button
                          type="button"
                          onClick={() => onDeleteHomework(hw.id)}
                          aria-label={`${hw.title} ödevini sil`}
                          className="p-1.5 rounded-lg text-[#94A3B8] hover:text-[#C8102E] hover:bg-[#FEF2F2] cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>

          {/* Homework Tracking Matrix */}
          <section className="bg-white border border-[#E2E7EE] rounded-2xl overflow-hidden">
            <div className="px-6 py-4 border-b border-[#E2E7EE] flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-display text-lg font-semibold text-[#0F172A]">
                Ödev Kontrol Çizelgesi
              </h2>
              <p className="text-xs text-[#64748B]">
                {canEdit
                  ? 'Durumu değiştirmek için hücreye tıklayın.'
                  : 'Salt okunur öğrenci görünümü.'}
              </p>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse min-w-[540px]">
                <thead>
                  <tr className="border-b border-[#E2E7EE] bg-[#F8FAFC] text-xs font-medium text-[#526071]">
                    <th className="py-3 px-5 sticky left-0 bg-[#F8FAFC] z-10 w-44">Öğrenci</th>
                    {weekHomework.length === 0 ? (
                      <th className="py-3 px-4">Ödev</th>
                    ) : (
                      weekHomework.map((hw) => (
                        <th key={hw.id} className="py-3 px-4 min-w-[140px]">
                          <span className="block text-[#0F172A] truncate max-w-[180px]">{hw.subject}</span>
                          <span className="block font-normal text-[#64748B] truncate max-w-[180px]">
                            {hw.title}
                          </span>
                        </th>
                      ))
                    )}
                    <th className="py-3 px-4 text-right whitespace-nowrap">Tamamlanan</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EEF2F6] text-sm">
                  {trackedStudents.map((st, idx) => {
                    const doneCount = weekHomework.filter(
                      (hw) => getCheckStatus(hw.id, st.id) === 'done'
                    ).length;
                    return (
                      <tr key={st.id} className="hover:bg-[#FAFBFD]">
                        <td className="py-3 px-5 sticky left-0 bg-white font-medium text-[#0F172A] whitespace-nowrap">
                          <span className="font-mono text-xs text-[#94A3B8] mr-2.5 tabular-nums">
                            {String(idx + 1).padStart(2, '0')}
                          </span>
                          {formatStudentName(st, settings.hideSurnames)}
                        </td>
                        {weekHomework.length === 0 ? (
                          <td className="py-3 px-4 text-xs text-[#94A3B8]">—</td>
                        ) : (
                          weekHomework.map((hw) => {
                            const status = getCheckStatus(hw.id, st.id);
                            const meta = HW_STATUS_META[status];
                            const Icon = meta.Icon;
                            return (
                              <td key={hw.id} className="py-2.5 px-4">
                                {canEdit ? (
                                  <button
                                    type="button"
                                    onClick={() => onCycleHomeworkCheck(hw.id, st.id, status)}
                                    className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-medium hover:bg-[#F1F5F9] transition-colors cursor-pointer whitespace-nowrap ${meta.colorClass}`}
                                  >
                                    <Icon className="w-3.5 h-3.5" />
                                    <span>{meta.label}</span>
                                  </button>
                                ) : (
                                  <span
                                    className={`inline-flex items-center gap-1.5 text-xs font-medium whitespace-nowrap ${meta.colorClass}`}
                                  >
                                    <Icon className="w-3.5 h-3.5" />
                                    <span>{meta.label}</span>
                                  </span>
                                )}
                              </td>
                            );
                          })
                        )}
                        <td className="py-3 px-4 text-right font-mono text-xs text-[#334155] tabular-nums whitespace-nowrap">
                          {doneCount}/{weekHomework.length}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>
        </>
      ) : (
        /* Attendance Matrix */
        <section className="bg-white border border-[#E2E7EE] rounded-2xl overflow-hidden">
          <div className="px-6 py-4 border-b border-[#E2E7EE] flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-display text-lg font-semibold text-[#0F172A]">
              Haftalık Devamsızlık Çizelgesi
            </h2>
            <p className="text-xs text-[#64748B]">
              {canEdit
                ? 'Hücreye tıklayarak Var / Yok / Geç / İzinli değiştirin.'
                : 'Salt okunur öğrenci görünümü.'}
            </p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[600px]">
              <thead>
                <tr className="border-b border-[#E2E7EE] bg-[#F8FAFC] text-xs font-medium text-[#526071]">
                  <th className="py-3 px-5 sticky left-0 bg-[#F8FAFC] z-10 w-44">Öğrenci</th>
                  {weekDates.map((d) => (
                    <th key={d.dateKey} className="py-3 px-3 text-center">
                      <span className="block text-[#0F172A]">{d.shortDay}</span>
                      <span className="block font-mono font-normal text-[#64748B] tabular-nums">
                        {d.dayNumber}
                      </span>
                    </th>
                  ))}
                  <th className="py-3 px-4 text-right whitespace-nowrap">Katılım</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EEF2F6] text-sm">
                {trackedStudents.map((st, idx) => {
                  const presentCount = weekDates.filter(
                    (d) => getAttendanceStatus(d.dateKey, st.id) !== 'absent'
                  ).length;
                  return (
                    <tr key={st.id} className="hover:bg-[#FAFBFD]">
                      <td className="py-3 px-5 sticky left-0 bg-white font-medium text-[#0F172A] whitespace-nowrap">
                        <span className="font-mono text-xs text-[#94A3B8] mr-2.5 tabular-nums">
                          {String(idx + 1).padStart(2, '0')}
                        </span>
                        {formatStudentName(st, settings.hideSurnames)}
                      </td>
                      {weekDates.map((d) => {
                        const status = getAttendanceStatus(d.dateKey, st.id);
                        const meta = ATT_STATUS_META[status];
                        const Icon = meta.Icon;
                        return (
                          <td key={d.dateKey} className="py-2.5 px-2 text-center">
                            {canEdit ? (
                              <button
                                type="button"
                                onClick={() => onCycleAttendance(d.dateKey, st.id, status)}
                                className={`inline-flex items-center justify-center gap-1 px-2.5 py-1.5 rounded-md text-xs font-medium hover:bg-[#F1F5F9] transition-colors cursor-pointer whitespace-nowrap ${meta.colorClass}`}
                              >
                                <Icon className="w-3.5 h-3.5" />
                                <span>{meta.label}</span>
                              </button>
                            ) : (
                              <span
                                className={`inline-flex items-center justify-center gap-1 text-xs font-medium whitespace-nowrap ${meta.colorClass}`}
                              >
                                <Icon className="w-3.5 h-3.5" />
                                <span>{meta.label}</span>
                              </span>
                            )}
                          </td>
                        );
                      })}
                      <td className="py-3 px-4 text-right font-mono text-xs text-[#334155] tabular-nums whitespace-nowrap">
                        {presentCount}/{weekDates.length}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  );
}
