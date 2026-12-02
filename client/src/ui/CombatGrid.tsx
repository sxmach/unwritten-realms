// The tactical grid (GDD Decision 36): square grid, 1 square = 1.5 m.
// Used by the DM (drag-free: tap a token, then tap a square) and by players
// (on your turn, reachable squares glow; tap one to move, tap an enemy to attack).

import { CONDITIONS } from '@ur/shared/content';
import type { Combat, Combatant } from '@ur/shared/types';

interface Props {
  combat: Combat;
  /** HP for PC tokens comes from the character sheets. */
  pcHp: (characterId: string) => { hp: number; hpMax: number } | null;
  highlight?: Set<string>; // "x,y" squares to glow (reachable)
  targetable?: Set<string>; // combatant ids that can be attacked now
  selectedId?: string | null;
  mineId?: string | null;
  onSquare?: (x: number, y: number) => void;
  onToken?: (c: Combatant) => void;
}

const CELL = 40;

export function CombatGrid({ combat, pcHp, highlight, targetable, selectedId, mineId, onSquare, onToken }: Props) {
  const { width, height } = combat.grid;
  const currentId = combat.round > 0 ? combat.order[combat.turnIndex] : null;
  const tokens = Object.values(combat.combatants);

  return (
    <div className="overflow-x-auto rounded border border-gold-dim/40 bg-ink/70">
      <svg
        viewBox={`0 0 ${width * CELL} ${height * CELL}`}
        className="block w-full min-w-[480px] touch-manipulation select-none"
        role="grid"
        aria-label="Combat grid"
      >
        <defs>
          <pattern id="floor" width={CELL} height={CELL} patternUnits="userSpaceOnUse">
            <rect width={CELL} height={CELL} fill="#1f1b16" />
            <path d={`M ${CELL} 0 L 0 0 0 ${CELL}`} fill="none" stroke="#3a3228" strokeWidth="1" />
          </pattern>
        </defs>
        <rect width={width * CELL} height={height * CELL} fill="url(#floor)" />

        {/* Clickable squares */}
        {Array.from({ length: width * height }, (_, i) => {
          const x = i % width;
          const y = Math.floor(i / width);
          const lit = highlight?.has(`${x},${y}`);
          return (
            <rect
              key={i}
              x={x * CELL + 1}
              y={y * CELL + 1}
              width={CELL - 2}
              height={CELL - 2}
              fill={lit ? 'rgba(111,154,122,0.28)' : 'transparent'}
              stroke={lit ? 'rgba(111,154,122,0.6)' : 'none'}
              onClick={() => onSquare?.(x, y)}
              className={onSquare ? 'cursor-pointer' : ''}
            />
          );
        })}

        {tokens.map((t) => {
          const isPc = t.kind === 'pc';
          const hp = isPc && t.characterId ? pcHp(t.characterId) : { hp: t.hp, hpMax: t.hpMax };
          const down = t.defeated || (hp ? hp.hp <= 0 : false);
          const cx = t.x * CELL + CELL / 2;
          const cy = t.y * CELL + CELL / 2;
          const ring = t.id === currentId ? '#c9a65a' : t.id === selectedId ? '#e9dec4' : targetable?.has(t.id) ? '#cf4f33' : 'none';
          const pct = hp && hp.hpMax > 0 ? Math.max(0, hp.hp / hp.hpMax) : 0;
          return (
            <g
              key={t.id}
              onClick={(e) => {
                e.stopPropagation();
                onToken?.(t);
              }}
              className={onToken ? 'cursor-pointer' : ''}
              opacity={down ? 0.4 : 1}
              role="gridcell"
              aria-label={`${t.name}${t.id === currentId ? ', taking their turn' : ''}${down ? ', down' : ''}`}
            >
              {t.id === currentId && <circle cx={cx} cy={cy} r={CELL / 2 - 1} fill="none" stroke="#c9a65a" strokeWidth="2" strokeDasharray="4 3" />}
              <circle
                cx={cx}
                cy={cy}
                r={CELL / 2 - 6}
                fill={isPc ? (t.id === mineId ? '#6a7fb0' : '#5b4a2c') : '#6a2a1e'}
                stroke={ring === 'none' ? (isPc ? '#c9a65a' : '#cf4f33') : ring}
                strokeWidth={ring === 'none' ? 1.5 : 3}
              />
              <text x={cx} y={cy + 4} textAnchor="middle" fontSize="12" fontWeight="700" fill="#e9dec4" fontFamily="system-ui">
                {t.name
                  .split(' ')
                  .map((w) => w[0])
                  .join('')
                  .slice(0, 2)
                  .toUpperCase()}
                {t.kind === 'enemy' && /\d+$/.test(t.name) ? t.name.match(/\d+$/)![0] : ''}
              </text>
              {/* health bar */}
              <rect x={t.x * CELL + 6} y={t.y * CELL + CELL - 6} width={CELL - 12} height={3} fill="#121010" />
              <rect
                x={t.x * CELL + 6}
                y={t.y * CELL + CELL - 6}
                width={(CELL - 12) * pct}
                height={3}
                fill={pct <= 0.25 ? '#cf4f33' : '#6f9a7a'}
              />
              {t.conditions.length > 0 && (
                <text x={t.x * CELL + CELL - 4} y={t.y * CELL + 11} textAnchor="end" fontSize="10" fill="#c9a65a">
                  {t.conditions.map((c) => CONDITIONS[c.key]?.icon ?? '?').join('')}
                </text>
              )}
            </g>
          );
        })}
      </svg>
    </div>
  );
}

/** Turn order list. */
export function TurnOrder({ combat }: { combat: Combat }) {
  if (combat.round === 0) return <p className="text-sm text-parchment-dim">Waiting for initiative…</p>;
  return (
    <ol className="flex flex-wrap gap-1.5 text-sm">
      {combat.order.map((id, i) => {
        const c = combat.combatants[id];
        if (!c) return null;
        const now = i === combat.turnIndex;
        return (
          <li
            key={id}
            className={`rounded border px-2 py-0.5 ${now ? 'border-gold bg-gold/20 text-parchment' : 'border-gold-dim/40 text-parchment-dim'} ${c.defeated ? 'line-through opacity-50' : ''}`}
          >
            <span className="tabular-nums text-parchment-faint">{c.initiative}</span> {c.name}
          </li>
        );
      })}
    </ol>
  );
}
