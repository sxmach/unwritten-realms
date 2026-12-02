// The painted map (GDD Decisions 15–17). PLACEHOLDER art: a drawn parchment
// region until the real painted map exists. Places appear with an ink-wash
// reveal when the DM reveals them.

import type { Place } from '@ur/shared/types';

export function MapView({ places, onPlace, dm }: { places: Place[]; onPlace?: (p: Place) => void; dm?: boolean }) {
  return (
    <div className="relative overflow-hidden rounded border border-gold-dim/50">
      <svg viewBox="0 0 100 70" className="block w-full" role="img" aria-label="Map of the starting region">
        <defs>
          <radialGradient id="paper" cx="50%" cy="45%" r="75%">
            <stop offset="0%" stopColor="#d9c9a2" />
            <stop offset="70%" stopColor="#b89f6e" />
            <stop offset="100%" stopColor="#6e5a38" />
          </radialGradient>
          <filter id="rough">
            <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" result="n" />
            <feDisplacementMap in="SourceGraphic" in2="n" scale="0.8" />
          </filter>
        </defs>
        <rect width="100" height="70" fill="url(#paper)" />
        {/* hills */}
        <g fill="none" stroke="#6b5532" strokeWidth="0.35" opacity="0.7" filter="url(#rough)">
          <path d="M40 16 l4 -5 l4 5 M46 18 l5 -6 l5 6 M54 15 l3 -4 l3 4" />
          <path d="M8 22 l3 -4 l3 4 M13 25 l3 -4 l3 4" />
        </g>
        {/* forest */}
        <g fill="#4f5a35" opacity="0.55">
          {[
            [16, 26], [20, 24], [24, 27], [19, 31], [26, 32], [14, 33], [22, 35],
          ].map(([x, y], i) => (
            <circle key={i} cx={x} cy={y} r="2.1" />
          ))}
        </g>
        {/* river */}
        <path
          d="M100 30 C 85 34, 80 44, 70 46 S 58 60, 44 64 S 20 66, 0 69"
          fill="none"
          stroke="#4d6b7a"
          strokeWidth="1.8"
          opacity="0.75"
          filter="url(#rough)"
        />
        {/* roads */}
        <path d="M24 44 L43 34 L52 16 M43 34 L63 46 L75 28" fill="none" stroke="#7a5a32" strokeWidth="0.45" strokeDasharray="1.2 0.8" />
        <text x="96" y="66" textAnchor="end" fontSize="2.6" fill="#4a3a22" fontFamily="Georgia, serif" fontStyle="italic">
          Placeholder region
        </text>

        {places.map((p) => (
          <g
            key={p.id}
            className={`${p.revealed ? 'ink-reveal' : ''} ${onPlace ? 'cursor-pointer' : ''}`}
            style={{ transformOrigin: `${p.x}px ${p.y * 0.7}px` }}
            onClick={() => onPlace?.(p)}
            opacity={dm && !p.revealed ? 0.45 : 1}
          >
            <circle cx={p.x} cy={p.y * 0.7} r="1.6" fill={p.revealed ? '#8a3524' : '#3a3228'} stroke="#1a1714" strokeWidth="0.4" />
            <text x={p.x} y={p.y * 0.7 - 2.6} textAnchor="middle" fontSize="2.8" fill="#2a2016" fontFamily="Georgia, serif">
              {p.name}
              {dm && !p.revealed ? ' (hidden)' : ''}
            </text>
          </g>
        ))}
      </svg>
    </div>
  );
}
