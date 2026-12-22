import {
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Plus,
  Trash2,
} from 'lucide-react';
import { useState, type FormEvent } from 'react';
import {
  formatWeekRange,
  getCurrentWeekKey,
  getWeekDates,
  shiftWeekKey,
  TURKISH_DAYS,
} from '../lib/dates';
import {
  isSafeHttpUrl,
  LIMITS,
  normalizeUrl,
  type LessonPlanItem,
} from '../lib/types';

interface LessonPlansViewProps {
  weekKey: string;
  onWeekChange: (next: string) => void;
  plans: LessonPlanItem[];
  canEdit: boolean;
  onAddPlan: (plan: {
    dayIndex: number;
    timeSlot: string;
    subject: string;
    topic: string;
    materials: string;
    notes: string;
    resourceUrl: string;
  }) => Promise<void>;
  onDeletePlan: (id: string) => Promise<void>;
}

export function LessonPlansView({
  weekKey,
  onWeekChange,
  plans,
  canEdit,
  onAddPlan,
  onDeletePlan,
}: LessonPlansViewProps) {
  const [showForm, setShowForm] = useState(false);
  const [dayIndex, setDayIndex] = useState(0);
  const [timeSlot, setTimeSlot] = useState('09:00 – 09:40');
  const [subject, setSubject] = useState('Türkçe');
  const [topic, setTopic] = useState('');
  const [materials, setMaterials] = useState('');
  const [notes, setNotes] = useState('');
  const [resourceUrl, setResourceUrl] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const weekDates = getWeekDates(weekKey);
  const weekPlans = plans.filter((p) => p.weekKey === weekKey);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    if (!subject.trim() || !topic.trim()) {
      setError('Ders ve konu/kazanım alanları zorunludur.');
      return;
    }
    const normalized = normalizeUrl(resourceUrl);
    if (normalized && !isSafeHttpUrl(normalized)) {
      setError('Kaynak bağlantısı http:// veya https:// ile başlamalıdır.');
      return;
    }

    setSaving(true);
    try {
      await onAddPlan({
        dayIndex,
        timeSlot: timeSlot.trim().slice(0, LIMITS.timeSlot),
        subject: subject.trim().slice(0, LIMITS.subject),
        topic: topic.trim().slice(0, LIMITS.topic),
        materials: materials.trim().slice(0, LIMITS.materials),
        notes: notes.trim().slice(0, LIMITS.planNotes),
        resourceUrl: normalized.slice(0, LIMITS.url),
      });
      setTopic('');
      setMaterials('');
      setNotes('');
      setResourceUrl('');
      setShowForm(false);
    } catch {
      setError('Ders planı eklenemedi.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <section className="bg-white border border-[#E2E7EE] rounded-2xl p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="font-display text-2xl sm:text-3xl font-semibold text-[#0F172A]">
              Haftalık Ders Planları
            </h1>
            <p className="text-sm text-[#526071] mt-1">
              Haftalık kazanımlar, ders saatleri ve materyal akışı.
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

        {canEdit && (
          <div className="pt-4 border-t border-[#E2E7EE] flex justify-end">
            <button
              type="button"
              onClick={() => setShowForm((prev) => !prev)}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#C8102E] text-white text-xs font-medium hover:bg-[#A00D24] cursor-pointer whitespace-nowrap shrink-0"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{showForm ? 'Formu Kapat' : 'Ders Planı Ekle'}</span>
            </button>
          </div>
        )}

        {canEdit && showForm && (
          <form onSubmit={handleSubmit} className="pt-4 border-t border-[#E2E7EE] space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label htmlFor="plan-day" className="block text-xs font-medium text-[#526071] mb-1">
                  Gün
                </label>
                <select
                  id="plan-day"
                  value={dayIndex}
                  onChange={(e) => setDayIndex(Number(e.target.value))}
                  className="w-full px-3 py-2 text-sm border border-[#E2E7EE] rounded-lg focus:outline-none focus:border-[#C8102E] bg-white"
                >
                  {TURKISH_DAYS.map((day, i) => (
                    <option key={day} value={i}>
                      {day}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="plan-time" className="block text-xs font-medium text-[#526071] mb-1">
                  Saat Aralığı
                </label>
                <input
                  id="plan-time"
                  type="text"
                  value={timeSlot}
                  onChange={(e) => setTimeSlot(e.target.value)}
                  maxLength={LIMITS.timeSlot}
                  placeholder="09:00 – 09:40"
                  className="w-full px-3 py-2 text-sm border border-[#E2E7EE] rounded-lg focus:outline-none focus:border-[#C8102E]"
                />
              </div>
              <div>
                <label htmlFor="plan-subj" className="block text-xs font-medium text-[#526071] mb-1">
                  Ders
                </label>
                <input
                  id="plan-subj"
                  type="text"
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  maxLength={LIMITS.subject}
                  className="w-full px-3 py-2 text-sm border border-[#E2E7EE] rounded-lg focus:outline-none focus:border-[#C8102E]"
                />
              </div>
            </div>

            <div>
              <label htmlFor="plan-topic" className="block text-xs font-medium text-[#526071] mb-1">
                Konu / Kazanım
              </label>
              <input
                id="plan-topic"
                type="text"
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
                maxLength={LIMITS.topic}
                placeholder="Örn: Metinde Ana Fikir ve Yardımcı Fikirler"
                className="w-full px-3 py-2 text-sm border border-[#E2E7EE] rounded-lg focus:outline-none focus:border-[#C8102E]"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label htmlFor="plan-mat" className="block text-xs font-medium text-[#526071] mb-1">
                  Materyaller
                </label>
                <input
                  id="plan-mat"
                  type="text"
                  value={materials}
                  onChange={(e) => setMaterials(e.target.value)}
                  maxLength={LIMITS.materials}
                  placeholder="Kitap, çalışma kağıdı, video..."
                  className="w-full px-3 py-2 text-sm border border-[#E2E7EE] rounded-lg focus:outline-none focus:border-[#C8102E]"
                />
              </div>
              <div>
                <label htmlFor="plan-url" className="block text-xs font-medium text-[#526071] mb-1">
                  Bağlantı (İsteğe bağlı)
                </label>
                <input
                  id="plan-url"
                  type="text"
                  value={resourceUrl}
                  onChange={(e) => setResourceUrl(e.target.value)}
                  maxLength={LIMITS.url}
                  placeholder="https://..."
                  className="w-full px-3 py-2 text-sm border border-[#E2E7EE] rounded-lg focus:outline-none focus:border-[#C8102E]"
                />
              </div>
            </div>

            <div>
              <label htmlFor="plan-notes" className="block text-xs font-medium text-[#526071] mb-1">
                Notlar
              </label>
              <textarea
                id="plan-notes"
                rows={2}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                maxLength={LIMITS.planNotes}
                placeholder="Sınıf içi uygulama notları..."
                className="w-full px-3 py-2 text-sm border border-[#E2E7EE] rounded-lg focus:outline-none focus:border-[#C8102E]"
              />
            </div>

            {error && <p className="text-xs text-[#C8102E]">{error}</p>}
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowForm(false)}
                className="px-4 py-2 rounded-lg text-xs font-medium text-[#526071] hover:bg-[#F1F5F9] cursor-pointer"
              >
                Vazgeç
              </button>
              <button
                type="submit"
                disabled={saving}
                className="px-4 py-2 rounded-lg bg-[#C8102E] text-white text-xs font-medium hover:bg-[#A00D24] disabled:opacity-60 cursor-pointer"
              >
                {saving ? 'Kaydediliyor...' : 'Planı Kaydet'}
              </button>
            </div>
          </form>
        )}
      </section>

      {/* Day-by-Day Editorial List */}
      <div className="space-y-4">
        {weekDates.map((d, idx) => {
          const dayItems = weekPlans
            .filter((p) => p.dayIndex === idx)
            .sort((a, b) => a.timeSlot.localeCompare(b.timeSlot, 'tr-TR'));
          return (
            <section
              key={d.dateKey}
              className="bg-white border border-[#E2E7EE] rounded-2xl p-6"
            >
              <div className="flex items-baseline justify-between gap-2 pb-3 border-b border-[#E2E7EE]">
                <h2 className="font-display text-lg font-semibold text-[#0F172A]">
                  {d.dayName}
                </h2>
                <span className="font-mono text-xs text-[#64748B] tabular-nums">
                  {d.label}
                </span>
              </div>

              {dayItems.length === 0 ? (
                <p className="text-sm text-[#94A3B8] pt-3">
                  Bu gün için plan eklenmedi.
                </p>
              ) : (
                <ul className="divide-y divide-[#EEF2F6]">
                  {dayItems.map((item) => {
                    const hasLink = Boolean(item.resourceUrl && isSafeHttpUrl(item.resourceUrl));
                    return (
                      <li key={item.id} className="py-3.5 last:pb-0 flex items-start justify-between gap-4">
                        <div className="min-w-0 space-y-1">
                          <div className="flex flex-wrap items-center gap-2 text-xs text-[#64748B]">
                            {item.timeSlot && (
                              <>
                                <span className="font-mono tabular-nums">{item.timeSlot}</span>
                                <span aria-hidden="true">·</span>
                              </>
                            )}
                            <span className="font-medium text-[#334155]">{item.subject}</span>
                          </div>
                          <h3 className="text-[15px] font-semibold text-[#0F172A]">
                            {item.topic}
                          </h3>
                          {item.materials && (
                            <p className="text-xs text-[#526071]">
                              Materyal: {item.materials}
                            </p>
                          )}
                          {item.notes && (
                            <p className="text-sm text-[#526071] leading-relaxed">
                              {item.notes}
                            </p>
                          )}
                          {hasLink && (
                            <a
                              href={item.resourceUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 text-xs font-medium text-[#C8102E] hover:underline pt-1"
                            >
                              <span>Plan bağlantısını aç</span>
                              <ExternalLink className="w-3.5 h-3.5" />
                            </a>
                          )}
                        </div>
                        {canEdit && (
                          <button
                            type="button"
                            onClick={() => onDeletePlan(item.id)}
                            aria-label={`${item.topic} planını sil`}
                            className="p-1.5 rounded-lg text-[#94A3B8] hover:text-[#C8102E] hover:bg-[#FEF2F2] cursor-pointer shrink-0"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </li>
                    );
                  })}
                </ul>
              )}
            </section>
          );
        })}
      </div>
    </div>
  );
}
