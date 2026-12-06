// The session log / journal: newest at the bottom, auto-scrolling.

import { useLayoutEffect, useRef } from 'react';
import { EXTRAS } from '@ur/shared/content';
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
  const box = useRef<HTMLDivElement>(null);
  const pinned = useRef(true); // was the reader at the bottom before this update?
  // Follow new lines only inside the log box (never the whole page), and only if
  // the reader was already at the bottom, so scrolling back to read isn't undone.
  useLayoutEffect(() => {
    const el = box.current;
    if (el && pinned.current) el.scrollTop = el.scrollHeight;
  }, [log.length]);
  const onScroll = () => {
    const el = box.current;
    if (el) pinned.current = el.scrollHeight - el.scrollTop - el.clientHeight < 40;
  };

  let lastDay = '';
  return (
    <div ref={box} onScroll={onScroll} className={`overflow-y-auto overscroll-contain pr-1 text-sm ${className}`}>
      <ul className="flex flex-col gap-1.5">
        {log.map((e) => {
          const day = formatDate(e.gameMinutes).split(' · ')[0]!;
          const header = EXTRAS.calendar && day !== lastDay;
          lastDay = day;
          return (
            <li key={e.id}>
              {header && <p className="label mt-2 mb-1">{day}</p>}
              <p className={KIND_STYLE[e.kind]}>
                {/* Players see "Private" on things only some of them were told; the DM also sees "DM only". */}
                {e.visibility.kind !== 'public' && (showVisibility || e.visibility.kind !== 'dm') && (
                  <span className="mr-1.5 rounded-sm bg-indigo/25 px-1.5 py-px font-sans text-[11px] not-italic text-indigo">
                    {e.visibility.kind === 'dm' ? 'DM only' : 'Private'}
                  </span>
                )}
                {/* Older saves wrote "(Private)" into the text itself. */}
                {e.text.replace(/^\(Private\) /, '')}
              </p>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
