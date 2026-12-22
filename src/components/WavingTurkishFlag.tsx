import { useId } from 'react';

interface WavingTurkishFlagProps {
  className?: string;
}

/**
 * Official-proportion (3:2) waving Turkish flag rendered with layered
 * SVG slices using compositor-only CSS transforms for smooth, crisp motion
 * at any DPI while honoring prefers-reduced-motion.
 */
export function WavingTurkishFlag({ className = '' }: WavingTurkishFlagProps) {
  const uid = useId().replace(/:/g, '');
  const sliceCount = 12;
  const width = 300;
  const height = 200;
  const sliceWidth = width / sliceCount;

  // Official geometric layout for a 300x200 flag (G = 200)
  // Outer crescent circle: cx = 100, cy = 100, r = 50
  // Inner crescent circle: cx = 112.5, cy = 100, r = 40
  // Five-pointed star pointing left toward crescent: center approx x = 165.8, y = 100, R = 25
  const starPoints = buildStarPoints(165.8, 100, 25, 9.6, -180);

  return (
    <div
      className={`relative inline-flex items-start select-none ${className}`}
      role="img"
      aria-label="Dalgalanan Türk Bayrağı"
    >
      {/* Brass flagpole */}
      <div className="relative flex flex-col items-center shrink-0 z-10 mr-[-2px]">
        <div
          className="w-3.5 h-3.5 rounded-full shadow-sm"
          style={{
            background: 'radial-gradient(circle at 35% 35%, #FDE68A, #B45309 75%, #78350F)',
          }}
        />
        <div
          className="w-2 h-[184px] sm:h-[214px] rounded-b-sm shadow-sm"
          style={{
            background: 'linear-gradient(90deg, #78350F 0%, #D97706 42%, #FCD34D 62%, #92400E 100%)',
          }}
        />
      </div>

      {/* Layered waving flag slices */}
      <div className="flag-stage relative w-[210px] h-[140px] sm:w-[258px] sm:h-[172px] rounded-r-[3px] shadow-[0_14px_28px_-10px_rgba(200,16,46,0.38)] overflow-visible mt-[6px]">
        {Array.from({ length: sliceCount }).map((_, i) => {
          const x = i * sliceWidth;
          // Overlap 0.8px to prevent subpixel seam lines during skew/translate
          const clipW = i === sliceCount - 1 ? sliceWidth : sliceWidth + 0.8;
          const delay = `${(i * 0.14).toFixed(2)}s`;
          const shadeAlpha = i % 2 === 0 ? 0.04 : 0;

          return (
            <div
              key={i}
              className="flag-slice absolute top-0 bottom-0 overflow-hidden"
              style={{
                left: `${(i / sliceCount) * 100}%`,
                width: `${(clipW / width) * 100}%`,
                animationDelay: delay,
              }}
            >
              <svg
                viewBox={`${x} 0 ${clipW} ${height}`}
                preserveAspectRatio="none"
                className="w-full h-full block"
                aria-hidden="true"
              >
                <defs>
                  <linearGradient id={`red-${uid}-${i}`} x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#E11D38" />
                    <stop offset="50%" stopColor="#D6112E" />
                    <stop offset="100%" stopColor="#B80E27" />
                  </linearGradient>
                  <mask id={`crescent-${uid}-${i}`}>
                    <rect x={x} y="0" width={clipW} height={height} fill="white" />
                    <circle cx="112.5" cy="100" r="40" fill="black" />
                  </mask>
                </defs>

                {/* Crimson field */}
                <rect x={x} y="0" width={clipW} height={height} fill={`url(#red-${uid}-${i})`} />

                {/* Official white crescent */}
                <circle
                  cx="100"
                  cy="100"
                  r="50"
                  fill="#FFFFFF"
                  mask={`url(#crescent-${uid}-${i})`}
                />

                {/* Official white 5-pointed star */}
                <polygon points={starPoints} fill="#FFFFFF" />

                {/* Subtle cloth fold depth */}
                {shadeAlpha > 0 && (
                  <rect
                    x={x}
                    y="0"
                    width={clipW}
                    height={height}
                    fill={`rgba(0,0,0,${shadeAlpha})`}
                  />
                )}
              </svg>
            </div>
          );
        })}

        {/* Moving daylight silk sheen */}
        <div className="pointer-events-none absolute inset-0 overflow-hidden rounded-r-[3px]">
          <div
            className="flag-sheen absolute inset-y-0 w-24"
            style={{
              background:
                'linear-gradient(90deg, transparent 0%, rgba(255,255,255,0.28) 50%, transparent 100%)',
            }}
          />
        </div>
      </div>
    </div>
  );
}

function buildStarPoints(
  cx: number,
  cy: number,
  outerR: number,
  innerR: number,
  startAngleDeg: number
): string {
  const points: string[] = [];
  for (let i = 0; i < 10; i++) {
    const r = i % 2 === 0 ? outerR : innerR;
    const angle = ((startAngleDeg + i * 36) * Math.PI) / 180;
    points.push(`${(cx + r * Math.cos(angle)).toFixed(2)},${(cy + r * Math.sin(angle)).toFixed(2)}`);
  }
  return points.join(' ');
}
