import type { PieceMotif } from '../../types/catalogue';

interface PieceIllustrationProps {
  motif: PieceMotif;
  className?: string;
}

export function PieceIllustration({ motif, className = '' }: PieceIllustrationProps) {
  return (
    <svg
      viewBox="0 0 280 220"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      {/* Subtle architectural parchment framing */}
      <rect x="12" y="12" width="256" height="196" stroke="#9A6B22" strokeOpacity="0.22" strokeWidth="1" />
      <rect x="18" y="18" width="244" height="184" stroke="#181615" strokeOpacity="0.08" strokeWidth="1" />

      {motif === 'chandbali-haar' && (
        <g>
          {/* Resham dori upper cords */}
          <path d="M84 38 C76 58, 72 72, 74 88" stroke="#7B2D26" strokeWidth="2.5" strokeLinecap="round" />
          <path d="M196 38 C204 58, 208 72, 206 88" stroke="#7B2D26" strokeWidth="2.5" strokeLinecap="round" />
          {/* Necklace collar arc */}
          <path d="M74 86 C80 144, 198 144, 206 86" stroke="#9A6B22" strokeWidth="12" strokeLinecap="round" />
          <path d="M74 86 C80 144, 198 144, 206 86" stroke="#D4A64A" strokeWidth="6" strokeDasharray="8 6" strokeLinecap="round" />
          {/* Polki collets */}
          {[88, 108, 140, 172, 192].map((cx, idx) => {
            const cy = idx === 2 ? 131 : idx === 1 || idx === 3 ? 123 : 106;
            return (
              <g key={cx}>
                <circle cx={cx} cy={cy} r="7" fill="#FAF9F6" stroke="#9A6B22" strokeWidth="2" />
                {idx === 2 && <circle cx={cx} cy={cy} r="3.5" fill="#14452F" />}
              </g>
            );
          })}
          {/* Chandbali crescent pendant */}
          <path d="M116 146 A24 24 0 1 0 164 146 A18 18 0 1 1 116 146 Z" fill="#D4A64A" stroke="#9A6B22" strokeWidth="1.5" />
          <circle cx="140" cy="148" r="6" fill="#FAF9F6" stroke="#9A6B22" strokeWidth="2" />
          {/* Pearl drops */}
          {[122, 131, 140, 149, 158].map((px, i) => (
            <g key={px}>
              <line x1={px} y1={168} x2={px} y2={i === 2 ? 180 : 175} stroke="#9A6B22" strokeWidth="1" />
              <circle cx={px} cy={i === 2 ? 185 : 179} r={i === 2 ? 4.5 : 3.2} fill="#FAF9F6" stroke="#181615" strokeOpacity="0.25" />
            </g>
          ))}
        </g>
      )}

      {motif === 'guluband-choker' && (
        <g>
          <path d="M58 68 L74 86" stroke="#7B2D26" strokeWidth="2.5" strokeLinecap="round" />
          <path d="M222 68 L206 86" stroke="#7B2D26" strokeWidth="2.5" strokeLinecap="round" />
          {[0, 1, 2, 3, 4, 5, 6].map((i) => {
            const x = 74 + i * 19;
            const y = 84 + Math.sin((i / 6) * Math.PI) * 14;
            return (
              <g key={i}>
                <rect
                  x={x - 8}
                  y={y - 16}
                  width="16"
                  height="32"
                  fill={i % 2 === 0 ? '#14452F' : '#7B2D26'}
                  stroke="#D4A64A"
                  strokeWidth="2"
                />
                <circle cx={x} cy={y} r="4.5" fill="#FAF9F6" stroke="#9A6B22" strokeWidth="1.2" />
                <circle cx={x} cy={y + 23} r="3" fill="#FAF9F6" stroke="#9A6B22" strokeWidth="1" />
              </g>
            );
          })}
          {/* Solar Medallion */}
          <circle cx="140" cy="100" r="14" fill="#D4A64A" stroke="#9A6B22" strokeWidth="2" />
          <circle cx="140" cy="100" r="7" fill="#FAF9F6" stroke="#14452F" strokeWidth="1.5" />
        </g>
      )}

      {motif === 'jadau-hansli' && (
        <g>
          <path d="M72 64 C56 128, 96 158, 140 158 C184 158, 224 128, 208 64" stroke="#9A6B22" strokeWidth="16" strokeLinecap="round" />
          <path d="M72 64 C56 128, 96 158, 140 158 C184 158, 224 128, 208 64" stroke="#D4A64A" strokeWidth="8" strokeLinecap="round" />
          {/* Emerald cabochon center */}
          <ellipse cx="140" cy="158" rx="11" ry="13" fill="#14452F" stroke="#D4A64A" strokeWidth="2.5" />
          {[96, 116, 164, 184].map((x, idx) => {
            const y = idx === 0 || idx === 3 ? 132 : 148;
            return (
              <circle key={x} cx={x} cy={y} r="5.5" fill="#FAF9F6" stroke="#9A6B22" strokeWidth="1.8" />
            );
          })}
          {/* Moti cluster */}
          {[126, 133, 140, 147, 154].map((px, i) => (
            <circle key={px} cx={px} cy={176 + (i === 2 ? 4 : 0)} r="3.4" fill="#FAF9F6" stroke="#9A6B22" strokeWidth="1" />
          ))}
        </g>
      )}

      {motif === 'bridal-satlada' && (
        <g>
          <path d="M84 44 C78 60, 78 72, 82 82" stroke="#7B2D26" strokeWidth="2.5" strokeLinecap="round" />
          <path d="M196 44 C202 60, 202 72, 198 82" stroke="#7B2D26" strokeWidth="2.5" strokeLinecap="round" />
          {[0, 1, 2, 3].map((tier) => {
            const rx = 56 + tier * 14;
            const ry = 26 + tier * 14;
            return (
              <path
                key={tier}
                d={`M ${140 - rx} ${76} A ${rx} ${ry} 0 0 0 ${140 + rx} ${76}`}
                stroke={tier === 0 ? '#D4A64A' : '#9A6B22'}
                strokeWidth={tier === 0 ? 7 : 2.5}
                strokeDasharray={tier === 0 ? undefined : '4 5'}
              />
            );
          })}
          <circle cx="140" cy="102" r="7" fill="#14452F" stroke="#D4A64A" strokeWidth="2" />
          <circle cx="140" cy="158" r="9" fill="#FAF9F6" stroke="#9A6B22" strokeWidth="2.5" />
          <circle cx="140" cy="176" r="4.5" fill="#14452F" />
        </g>
      )}

      {(motif === 'polki-jhumka' || motif === 'meenakari-chandbali') && (
        <g>
          {[96, 184].map((cx) => (
            <g key={cx}>
              <circle cx={cx} cy="64" r="10" fill="#FAF9F6" stroke="#9A6B22" strokeWidth="2.5" />
              <circle cx={cx} cy="64" r="4" fill="#14452F" />
              {motif === 'polki-jhumka' ? (
                <>
                  <path d={`M ${cx - 22} 118 C ${cx - 20} 84, ${cx + 20} 84, ${cx + 22} 118 Z`} fill="#D4A64A" stroke="#9A6B22" strokeWidth="2" />
                  <path d={`M ${cx - 16} 106 H ${cx + 16}`} stroke="#14452F" strokeWidth="3" />
                </>
              ) : (
                <>
                  <path d={`M ${cx - 24} 96 A 24 24 0 1 0 ${cx + 24} 96 A 16 16 0 1 1 ${cx - 24} 96 Z`} fill="#14452F" stroke="#D4A64A" strokeWidth="2" />
                  <circle cx={cx} cy="98" r="5.5" fill="#FAF9F6" stroke="#9A6B22" strokeWidth="1.5" />
                </>
              )}
              {[-14, -7, 0, 7, 14].map((dx, i) => (
                <circle
                  key={dx}
                  cx={cx + dx}
                  cy={128 + (i === 2 ? 4 : 0)}
                  r="3.2"
                  fill="#FAF9F6"
                  stroke="#9A6B22"
                  strokeWidth="1"
                />
              ))}
            </g>
          ))}
        </g>
      )}
    </svg>
  );
}
