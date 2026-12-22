import { Hand, RotateCcw, Shuffle, Volume2, VolumeX } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { formatStudentName, type PortalSettings, type Student } from '../lib/types';

interface ParticipationPickerViewProps {
  students: Student[];
  settings: PortalSettings;
  canEdit: boolean;
  onToggleHandRaised: (student: Student) => Promise<void>;
  onMarkPicked: (student: Student) => Promise<void>;
  onResetRound: () => Promise<void>;
}

type PoolMode = 'all' | 'raised' | 'unpicked';

export function ParticipationPickerView({
  students,
  settings,
  canEdit,
  onToggleHandRaised,
  onMarkPicked,
  onResetRound,
}: ParticipationPickerViewProps) {
  const [poolMode, setPoolMode] = useState<PoolMode>('all');
  const [spinning, setSpinning] = useState(false);
  const [highlightId, setHighlightId] = useState<string | null>(null);
  const [winner, setWinner] = useState<Student | null>(null);
  const [history, setHistory] = useState<string[]>([]);
  const [soundEnabled, setSoundEnabled] = useState(false);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current) window.clearTimeout(timerRef.current);
    };
  }, []);

  const raisedStudents = students.filter((s) => s.handRaised);
  const unpickedStudents = students.filter((s) => !s.pickedInRound);

  const eligiblePool =
    poolMode === 'raised'
      ? raisedStudents
      : poolMode === 'unpicked'
        ? unpickedStudents
        : students;

  const playChime = () => {
    if (!soundEnabled) return;
    try {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      const ctx = new AudioCtx();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(523.25, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(783.99, ctx.currentTime + 0.16);
      gain.gain.setValueAtTime(0.08, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.42);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.45);
    } catch {
      // Ignore if browser blocks audio
    }
  };

  const handlePick = () => {
    if (spinning || eligiblePool.length === 0) return;

    setSpinning(true);
    setWinner(null);

    const chosen = eligiblePool[Math.floor(Math.random() * eligiblePool.length)];
    const totalSteps = Math.min(20, Math.max(10, eligiblePool.length + 6));
    let step = 0;

    const runStep = () => {
      step += 1;
      if (step >= totalSteps) {
        setHighlightId(chosen.id);
        setWinner(chosen);
        setSpinning(false);
        playChime();
        const label = formatStudentName(chosen, settings.hideSurnames);
        setHistory((prev) => [label, ...prev].slice(0, 8));
        if (canEdit) {
          onMarkPicked(chosen).catch(() => {
            // Non-blocking UI feedback
          });
        }
        return;
      }

      const randomSt = eligiblePool[Math.floor(Math.random() * eligiblePool.length)];
      setHighlightId(randomSt.id);

      // Smooth ease-out slowdown
      const progress = step / totalSteps;
      const delay = 55 + Math.pow(progress, 2.2) * 210;
      timerRef.current = window.setTimeout(runStep, delay);
    };

    runStep();
  };

  const displayedStudent =
    winner ?? students.find((s) => s.id === highlightId) ?? null;

  return (
    <div className="space-y-6">
      {/* Selection Stage */}
      <section className="bg-white border border-[#E2E7EE] rounded-2xl p-6 sm:p-8 text-center">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
          <div className="text-left">
            <h1 className="font-display text-2xl sm:text-3xl font-semibold text-[#0F172A]">
              Söz Hakkı
            </h1>
            <p className="text-sm text-[#526071] mt-1">
              Rastgele öğrenci seçin ve parmak kaldıranlara öncelik verin.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setSoundEnabled((prev) => !prev)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#E2E7EE] text-xs font-medium text-[#526071] hover:text-[#0F172A] cursor-pointer whitespace-nowrap shrink-0"
          >
            {soundEnabled ? <Volume2 className="w-3.5 h-3.5 text-[#C8102E]" /> : <VolumeX className="w-3.5 h-3.5" />}
            <span>{soundEnabled ? 'Ses Açık' : 'Ses Kapalı'}</span>
          </button>
        </div>

        {/* Pool filter segmented control */}
        <div className="inline-flex flex-wrap items-center justify-center gap-1 p-1 bg-[#F1F5F9] rounded-lg mb-8">
          <button
            type="button"
            onClick={() => setPoolMode('all')}
            className={`px-3.5 py-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
              poolMode === 'all' ? 'bg-white text-[#0F172A] shadow-sm' : 'text-[#526071] hover:text-[#0F172A]'
            }`}
          >
            Tüm Sınıf ({students.length})
          </button>
          <button
            type="button"
            onClick={() => setPoolMode('raised')}
            className={`px-3.5 py-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
              poolMode === 'raised' ? 'bg-white text-[#0F172A] shadow-sm' : 'text-[#526071] hover:text-[#0F172A]'
            }`}
          >
            Parmak Kaldıranlar ({raisedStudents.length})
          </button>
          <button
            type="button"
            onClick={() => setPoolMode('unpicked')}
            className={`px-3.5 py-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
              poolMode === 'unpicked' ? 'bg-white text-[#0F172A] shadow-sm' : 'text-[#526071] hover:text-[#0F172A]'
            }`}
          >
            Seçilmeyenler ({unpickedStudents.length})
          </button>
        </div>

        {/* Central Spotlight */}
        <div
          className={`max-w-md mx-auto rounded-2xl border py-10 px-6 mb-7 transition-colors duration-200 ${
            winner
              ? 'border-[#C8102E] bg-[#FEF2F2]/40'
              : 'border-[#E2E7EE] bg-[#F8FAFC]'
          }`}
        >
          <p className="text-xs font-medium text-[#64748B] mb-2">
            {spinning
              ? 'Seçiliyor...'
              : winner
                ? winner.handRaised
                  ? 'Parmak Kaldırdı · Söz Hakkı Sende'
                  : 'Söz Hakkı Seçildi'
                : 'Hazır'}
          </p>
          <p
            className={`font-display text-4xl sm:text-5xl font-semibold tracking-tight transition-transform duration-150 ${
              winner ? 'text-[#C8102E] scale-[1.03]' : 'text-[#0F172A]'
            }`}
          >
            {displayedStudent
              ? formatStudentName(displayedStudent, settings.hideSurnames)
              : '—'}
          </p>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            disabled={spinning || eligiblePool.length === 0}
            onClick={handlePick}
            className="inline-flex items-center gap-2 px-6 py-3 rounded-lg bg-[#C8102E] text-white text-sm font-medium hover:bg-[#A00D24] disabled:opacity-50 transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <Shuffle className="w-4 h-4" />
            <span>{spinning ? 'Seçiliyor...' : 'Rastgele Seç'}</span>
          </button>

          {canEdit && (
            <button
              type="button"
              onClick={onResetRound}
              className="inline-flex items-center gap-2 px-4 py-3 rounded-lg border border-[#E2E7EE] text-sm font-medium text-[#334155] hover:bg-[#F8FAFC] transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <RotateCcw className="w-4 h-4" />
              <span>Turu Sıfırla</span>
            </button>
          )}
        </div>

        {eligiblePool.length === 0 && (
          <p className="text-xs text-[#B45309] mt-4">
            Seçili filtrede öğrenci bulunmuyor. Başka bir mod seçin veya turu sıfırlayın.
          </p>
        )}

        {history.length > 0 && (
          <div className="mt-6 pt-4 border-t border-[#E2E7EE] text-xs text-[#64748B]">
            <span className="font-medium text-[#334155] mr-2">Son seçilenler:</span>
            {history.join(' · ')}
          </div>
        )}
      </section>

      {/* 20 Student Roster Grid */}
      <section className="bg-white border border-[#E2E7EE] rounded-2xl p-6">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
          <h2 className="font-display text-lg font-semibold text-[#0F172A]">
            Sınıf Listesi ({students.length} Öğrenci)
          </h2>
          <p className="text-xs text-[#64748B]">
            {canEdit
              ? 'Parmak kaldıran öğrencileri işaretlemek için el simgesine tıklayın.'
              : 'Yönetici tarafından işaretlenen parmak kaldırma durumu.'}
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {students.map((st, idx) => {
            const isHighlighted = highlightId === st.id;
            const isWinner = winner?.id === st.id;
            return (
              <div
                key={st.id}
                className={`flex items-center justify-between gap-2 p-3 rounded-xl border transition-colors ${
                  isWinner
                    ? 'border-[#C8102E] bg-[#FEF2F2]/60'
                    : isHighlighted
                      ? 'border-[#0F172A] bg-[#F8FAFC]'
                      : 'border-[#E2E7EE] bg-white'
                }`}
              >
                <div className="min-w-0">
                  <p className="text-sm font-medium text-[#0F172A] truncate">
                    <span className="font-mono text-[11px] text-[#94A3B8] mr-1.5 tabular-nums">
                      {String(idx + 1).padStart(2, '0')}
                    </span>
                    {formatStudentName(st, settings.hideSurnames)}
                  </p>
                  <p className="text-[11px] text-[#64748B] mt-0.5 tabular-nums">
                    {st.pickedInRound ? 'Bu tur seçildi' : 'Sırada'}
                    {st.pickCount > 0 ? ` · ${st.pickCount}×` : ''}
                  </p>
                </div>

                <button
                  type="button"
                  disabled={!canEdit}
                  onClick={() => onToggleHandRaised(st)}
                  title={st.handRaised ? 'Parmak indir' : 'Parmak kaldırdı olarak işaretle'}
                  aria-label={`${st.firstName} parmak kaldırma durumu`}
                  className={`p-2 rounded-lg transition-colors shrink-0 ${
                    canEdit ? 'cursor-pointer' : 'cursor-default opacity-80'
                  } ${
                    st.handRaised
                      ? 'bg-[#C8102E] text-white'
                      : 'bg-[#F1F5F9] text-[#64748B] hover:text-[#0F172A]'
                  }`}
                >
                  <Hand className="w-3.5 h-3.5" />
                </button>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
