// The animated dice result everyone sees (GDD Decision 49: the server rolls,
// every player sees the animated result). Shows each new roll result that
// arrives after this screen opened, one at a time.

import { useEffect, useRef, useState } from 'react';
import type { RollResult } from '@ur/shared/types';
import { OutcomeTag, signed } from './kit.tsx';

export function DiceReveal({ results }: { results: RollResult[] }) {
  const seen = useRef<Set<string> | null>(null);
  const [queue, setQueue] = useState<RollResult[]>([]);
  const [rolling, setRolling] = useState(true);

  useEffect(() => {
    // On first render, treat everything already there as seen.
    if (seen.current === null) {
      seen.current = new Set(results.map((r) => r.id));
      return;
    }
    const fresh = results.filter((r) => !seen.current!.has(r.id));
    fresh.forEach((r) => seen.current!.add(r.id));
    if (fresh.length) setQueue((q) => [...q, ...fresh].slice(-4));
  }, [results]);

  const current = queue[0];

  useEffect(() => {
    if (!current) return;
    setRolling(true);
    const settle = setTimeout(() => setRolling(false), 700);
    const done = setTimeout(() => setQueue((q) => q.slice(1)), 3200);
    return () => {
      clearTimeout(settle);
      clearTimeout(done);
    };
  }, [current]);

  if (!current) return null;
  const twoDice = current.dice.length > 1;

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-24 z-30 flex justify-center px-4 sm:bottom-8" aria-live="polite">
      <div
        className="panel rise-in pointer-events-auto flex min-w-64 max-w-sm items-center gap-4 px-5 py-3"
        onClick={() => setQueue((q) => q.slice(1))}
      >
        <div className="flex gap-1.5">
          {current.dice.map((d, i) => (
            <div
              key={`${current.id}-${i}`}
              className={`dice-tumble flex h-12 w-12 items-center justify-center border-2 font-sans text-xl font-bold tabular-nums ${
                twoDice && d !== current.natural ? 'border-parchment-faint text-parchment-faint' : 'border-gold text-gold'
              }`}
              style={{ clipPath: 'polygon(50% 0, 100% 25%, 100% 75%, 50% 100%, 0 75%, 0 25%)', animationDelay: `${i * 90}ms` }}
            >
              {rolling ? '·' : d}
            </div>
          ))}
        </div>
        <div className="min-w-0">
          <p className="truncate text-sm text-parchment-dim">
            {current.characterName} · {current.label}
            {current.secret && <span className="ml-1 text-indigo">(secret)</span>}
          </p>
          {rolling ? (
            <p className="text-parchment-faint">Rolling…</p>
          ) : (
            <p className="rise-in">
              <span className="mr-2 font-sans text-2xl font-bold tabular-nums">{current.total}</span>
              <span className="text-xs text-parchment-faint">
                {current.mode !== 'death' && current.modifier !== 0 && `(${current.natural} ${signed(current.modifier)}) `}
                {current.dc !== null && `vs ${current.mode === 'attack' ? 'AC' : 'DC'} ${current.dc}`}
              </span>
              <br />
              <OutcomeTag outcome={current.outcome} />
              {current.mode === 'attack' && current.cost && <span className="ml-2 text-sm text-parchment-dim">{current.cost}</span>}
              {current.playerEntered && <span className="ml-2 text-xs text-parchment-faint">(physical die)</span>}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
