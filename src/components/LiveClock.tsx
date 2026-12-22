import { useEffect, useState } from 'react';
import { formatFullTurkishDate } from '../lib/dates';

export function LiveClock() {
  const [now, setNow] = useState<Date>(() => new Date());

  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  const hours = now.getHours();
  const minutes = now.getMinutes();
  const seconds = now.getSeconds();

  const secondAngle = seconds * 6;
  const minuteAngle = minutes * 6 + seconds * 0.1;
  const hourAngle = (hours % 12) * 30 + minutes * 0.5;

  const hh = String(hours).padStart(2, '0');
  const mm = String(minutes).padStart(2, '0');
  const ss = String(seconds).padStart(2, '0');

  return (
    <section
      aria-label="Canlı saat"
      className="bg-white border border-[#E2E7EE] rounded-2xl p-5"
    >
      <div className="flex items-center justify-between mb-4">
        <h2 className="font-sans text-sm font-semibold text-[#0F172A]">Saat</h2>
        <span className="font-mono text-xs text-[#526071] tabular-nums">TR</span>
      </div>

      <div className="flex flex-col items-center">
        {/* Minimalist analog clock */}
        <svg
          viewBox="0 0 120 120"
          className="w-32 h-32 mb-4"
          aria-hidden="true"
        >
          <circle
            cx="60"
            cy="60"
            r="56"
            fill="#F8FAFC"
            stroke="#E2E7EE"
            strokeWidth="1.5"
          />
          {Array.from({ length: 12 }).map((_, i) => {
            const angle = (i * 30 * Math.PI) / 180;
            const isMajor = i % 3 === 0;
            const r1 = isMajor ? 45 : 48;
            const r2 = 52;
            const x1 = 60 + r1 * Math.sin(angle);
            const y1 = 60 - r1 * Math.cos(angle);
            const x2 = 60 + r2 * Math.sin(angle);
            const y2 = 60 - r2 * Math.cos(angle);
            return (
              <line
                key={i}
                x1={x1}
                y1={y1}
                x2={x2}
                y2={y2}
                stroke={isMajor ? '#0F172A' : '#94A3B8'}
                strokeWidth={isMajor ? '2' : '1.2'}
                strokeLinecap="round"
              />
            );
          })}

          {/* Hour hand */}
          <line
            x1="60"
            y1="60"
            x2="60"
            y2="34"
            stroke="#0F172A"
            strokeWidth="3"
            strokeLinecap="round"
            transform={`rotate(${hourAngle} 60 60)`}
          />
          {/* Minute hand */}
          <line
            x1="60"
            y1="60"
            x2="60"
            y2="22"
            stroke="#334155"
            strokeWidth="2"
            strokeLinecap="round"
            transform={`rotate(${minuteAngle} 60 60)`}
          />
          {/* Second hand */}
          <line
            x1="60"
            y1="68"
            x2="60"
            y2="18"
            stroke="#C8102E"
            strokeWidth="1.25"
            strokeLinecap="round"
            transform={`rotate(${secondAngle} 60 60)`}
          />
          <circle cx="60" cy="60" r="3" fill="#C8102E" />
        </svg>

        <div className="font-mono text-2xl font-semibold tracking-tight text-[#0F172A] tabular-nums">
          {hh}:{mm}
          <span className="text-[#C8102E]">:{ss}</span>
        </div>
        <p className="text-xs text-[#526071] mt-1.5 text-center">
          {formatFullTurkishDate(now)}
        </p>
      </div>
    </section>
  );
}
