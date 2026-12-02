// The session log / journal: newest at the bottom, auto-scrolling.

import { useEffect, useRef } from 'react';
import { formatDate } from '@ur/shared/rules';
import type { LogEntry } from '@ur/shared/types';

const KIND_STYLE: Record<LogEntry['kind'], string> = {
  narration: 'font-serif text-parchment italic',
  roll: 'text-parchment-dim',
  combat: 'text-parchment-dim',
  event: 'text-parchment',
  system: 'text-parchment-faint text-xs',
};

export function LogList({ log, showVisibility, className = 'max-h-96' }: { log: LogEntry[]; showVisibility?: boolean; className?: string }) {
  const end = useRef<HTMLDivElement>(null);
  useEffect(() => {
    end.current?.scrollIntoView({ block: 'end', behavior: 'smooth' });
  }, [log.length]);

  let lastDay = '';
  return (
    <div className={`overflow-y-auto pr-1 text-sm ${className}`}>
      <ul className="flex flex-col gap-1.5">
        {log.map((e) => {
          const day = formatDate(e.gameMinutes).split(' · ')[0]!;
          const header = day !== lastDay;
          lastDay = day;
          return (
            <li key={e.id}>
              {header && <p className="label mt-2 mb-1">{day}</p>}
              <p className={KIND_STYLE[e.kind]}>
                {showVisibility && e.visibility.kind !== 'public' && (
                  <span className="mr-1 rounded bg-indigo/30 px-1 text-[10px] uppercase text-indigo">
                    {e.visibility.kind === 'dm' ? 'DM only' : 'private'}
                  </span>
                )}
                {e.text}
              </p>
            </li>
          );
        })}
      </ul>
      <div ref={end} />
    </div>
  );
}
