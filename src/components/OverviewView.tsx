import { ArrowRight, CalendarPlus, Download, ExternalLink, Pin } from 'lucide-react';
import { useState } from 'react';
import {
  buildGoogleCalendarUrl,
  downloadHomeworkIcs,
  formatTurkishDateShort,
  formatWeekRange,
} from '../lib/dates';
import {
  isSafeHttpUrl,
  type Homework,
  type LessonPlanItem,
  type NavTab,
  type ResourceItem,
} from '../lib/types';
import { WavingTurkishFlag } from './WavingTurkishFlag';

const HERO_IMAGE = '/src/assets/images/portal_study_header_1797967712159.jpg';

interface OverviewViewProps {
  currentWeekKey: string;
  trackedCount: number;
  totalStudentsCount: number;
  weeklyHomework: Homework[];
  weeklyPlans: LessonPlanItem[];
  resources: ResourceItem[];
  welcomeNote: string;
  onNavigate: (tab: NavTab) => void;
}

export function OverviewView({
  currentWeekKey,
  trackedCount,
  totalStudentsCount,
  weeklyHomework,
  weeklyPlans,
  resources,
  welcomeNote,
  onNavigate,
}: OverviewViewProps) {
  const [imgFailed, setImgFailed] = useState(false);

  const sortedResources = [...resources]
    .sort((a, b) => Number(b.pinned) - Number(a.pinned) || (b.createdAtMs ?? 0) - (a.createdAtMs ?? 0))
    .slice(0, 3);

  const kindLabel: Record<ResourceItem['kind'], string> = {
    duyuru: 'Duyuru',
    not: 'Ders Notu',
    kaynak: 'Kaynak',
  };

  return (
    <div className="space-y-6">
      {/* Centerpiece Hero with Waving Turkish Flag */}
      <section className="relative overflow-hidden bg-white border border-[#E2E7EE] rounded-2xl">
        {/* Subtle right-side architectural photography backdrop */}
        <div className="absolute inset-0 pointer-events-none">
          {!imgFailed ? (
            <img
              src={HERO_IMAGE}
              alt="Klasik Türk edebiyatı kitapları ve çalışma masası"
              referrerPolicy="no-referrer"
              onError={() => setImgFailed(true)}
              className="w-full h-full object-cover object-center opacity-22"
            />
          ) : (
            <div className="w-full h-full bg-gradient-to-br from-[#F8FAFC] via-[#FFFFFF] to-[#F1F5F9]" />
          )}
          <div className="absolute inset-0 bg-gradient-to-b from-white/88 via-white/82 to-white/95" />
        </div>

        <div className="relative px-6 py-8 sm:px-10 sm:py-10 flex flex-col items-center text-center">
          <WavingTurkishFlag className="mb-6" />

          <h1
            className="font-display text-3xl sm:text-4xl font-semibold tracking-tight text-[#0F172A] max-w-xl"
            style={{ textWrap: 'balance' }}
          >
            Yasemin BALTA Portalı
          </h1>
          <p className="mt-2.5 text-sm sm:text-[15px] text-[#475569] max-w-lg leading-relaxed">
            {welcomeNote ||
              'Haftalık ödev ve devamsızlık takibi, söz hakkı seçimi, ders planları ve kaynak paylaşımı tek çatı altında.'}
          </p>

          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => onNavigate('tracking')}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#C8102E] text-white text-sm font-medium hover:bg-[#A00D24] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <span>Haftalık Takibi Aç</span>
              <ArrowRight className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => onNavigate('picker')}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-white border border-[#CBD5E1] text-[#0F172A] text-sm font-medium hover:bg-[#F8FAFC] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <span>Söz Hakkı Seç</span>
            </button>
          </div>
        </div>

        {/* Quiet unboxed summary strip */}
        <div className="relative border-t border-[#E2E7EE] bg-white/90 px-6 py-3.5 grid grid-cols-2 sm:grid-cols-4 gap-4 text-center">
          <div>
            <p className="font-mono text-lg font-semibold text-[#0F172A] tabular-nums">{trackedCount}</p>
            <p className="text-xs text-[#64748B]">Takip Öğrencisi</p>
          </div>
          <div>
            <p className="font-mono text-lg font-semibold text-[#0F172A] tabular-nums">{totalStudentsCount}</p>
            <p className="text-xs text-[#64748B]">Söz Hakkı Havuzu</p>
          </div>
          <div>
            <p className="font-mono text-lg font-semibold text-[#0F172A] tabular-nums">{weeklyHomework.length}</p>
            <p className="text-xs text-[#64748B]">Bu Hafta Ödev</p>
          </div>
          <div>
            <p className="font-mono text-lg font-semibold text-[#0F172A] tabular-nums">{weeklyPlans.length}</p>
            <p className="text-xs text-[#64748B]">Haftalık Ders Planı</p>
          </div>
        </div>
      </section>

      {/* This Week's Homework with direct Google Calendar Export */}
      <section className="bg-white border border-[#E2E7EE] rounded-2xl p-6">
        <div className="flex flex-wrap items-baseline justify-between gap-2 pb-4 border-b border-[#E2E7EE]">
          <div>
            <h2 className="font-display text-xl font-semibold text-[#0F172A]">
              Bu Haftanın Ödevleri
            </h2>
            <p className="text-xs text-[#64748B] mt-0.5 font-mono tabular-nums">
              {formatWeekRange(currentWeekKey)}
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('tracking')}
            className="text-xs font-medium text-[#C8102E] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
          >
            Takip çizelgesini gör →
          </button>
        </div>

        {weeklyHomework.length === 0 ? (
          <p className="py-8 text-center text-sm text-[#64748B]">
            Bu hafta için henüz ödev eklenmedi.
          </p>
        ) : (
          <ul className="divide-y divide-[#EEF2F6]">
            {weeklyHomework.map((hw) => (
              <li
                key={hw.id}
                className="py-4 first:pt-4 last:pb-0 flex flex-col sm:flex-row sm:items-start justify-between gap-4"
              >
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-[#64748B]">
                    <span className="font-medium text-[#334155]">{hw.subject}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono tabular-nums">
                      Teslim: {formatTurkishDateShort(hw.dueDate)}
                    </span>
                  </div>
                  <h3 className="text-[15px] font-semibold text-[#0F172A] leading-snug">
                    {hw.title}
                  </h3>
                  {hw.description && (
                    <p className="text-sm text-[#526071] leading-relaxed max-w-2xl">
                      {hw.description}
                    </p>
                  )}
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <a
                    href={buildGoogleCalendarUrl(hw)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[#CBD5E1] text-xs font-medium text-[#0F172A] hover:border-[#C8102E] hover:text-[#C8102E] transition-colors whitespace-nowrap shrink-0"
                  >
                    <CalendarPlus className="w-3.5 h-3.5" />
                    <span>Google Takvime Ekle</span>
                  </a>
                  <button
                    type="button"
                    onClick={() => downloadHomeworkIcs(hw)}
                    title="Takvim dosyası (.ics) indir"
                    aria-label={`${hw.title} için takvim dosyası indir`}
                    className="p-2 rounded-lg border border-[#E2E7EE] text-[#526071] hover:text-[#0F172A] hover:bg-[#F8FAFC] transition-colors cursor-pointer shrink-0"
                  >
                    <Download className="w-3.5 h-3.5" />
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* Latest Announcements, Notes & Resources */}
      <section className="bg-white border border-[#E2E7EE] rounded-2xl p-6">
        <div className="flex flex-wrap items-baseline justify-between gap-2 pb-4 border-b border-[#E2E7EE]">
          <h2 className="font-display text-xl font-semibold text-[#0F172A]">
            Duyurular ve Kaynaklar
          </h2>
          <button
            type="button"
            onClick={() => onNavigate('resources')}
            className="text-xs font-medium text-[#C8102E] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
          >
            Tümünü görüntüle →
          </button>
        </div>

        {sortedResources.length === 0 ? (
          <p className="py-8 text-center text-sm text-[#64748B]">
            Henüz duyuru veya kaynak paylaşılmadı.
          </p>
        ) : (
          <ul className="divide-y divide-[#EEF2F6]">
            {sortedResources.map((item) => {
              const hasLink = Boolean(item.url && isSafeHttpUrl(item.url));
              return (
                <li key={item.id} className="py-4 last:pb-0 space-y-1.5">
                  <div className="flex items-center gap-2 text-xs text-[#64748B]">
                    <span className="font-medium text-[#334155]">{kindLabel[item.kind]}</span>
                    {item.pinned && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="inline-flex items-center gap-1 text-[#C8102E]">
                          <Pin className="w-3 h-3" />
                          Sabitli
                        </span>
                      </>
                    )}
                  </div>
                  <h3 className="text-[15px] font-semibold text-[#0F172A]">{item.title}</h3>
                  {item.content && (
                    <p className="text-sm text-[#526071] leading-relaxed">{item.content}</p>
                  )}
                  {hasLink && (
                    <a
                      href={item.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-xs font-medium text-[#C8102E] hover:underline pt-1"
                    >
                      <span>Bağlantıyı aç</span>
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}
