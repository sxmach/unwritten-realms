// The guide: (1) the rules, page by page, before the screen opens, then
// (2) a tour where a dialog box points at each section and says what it does.
// Shown once per device; replayable from a button. Text lives in
// shared/content/guide.ts.

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { RULES_PAGES, type RulesPage, type TourStep } from '@ur/shared/content';
import { Button } from './kit.tsx';

type Role = 'dm' | 'player';

/** Remembers, per device, whether the rules and the tour have been seen. */
export function useGuide(role: Role) {
  const key = (part: string) => `ur.guide.${role}.${part}`;
  const [rulesDone, setRulesDone] = useState(() => localStorage.getItem(key('rules')) === 'done');
  const [tourDone, setTourDone] = useState(() => localStorage.getItem(key('tour')) === 'done');
  return {
    rulesDone,
    tourDone,
    finishRules: () => {
      localStorage.setItem(key('rules'), 'done');
      setRulesDone(true);
    },
    finishTour: () => {
      localStorage.setItem(key('tour'), 'done');
      setTourDone(true);
    },
    replayRules: () => setRulesDone(false),
    replayTour: () => setTourDone(false),
  };
}

function PageBody({ page }: { page: RulesPage }) {
  return (
    <div className="rise-in" key={page.key}>
      {page.hi && (
        <p className="font-serif text-2xl text-gold" lang="hi">
          {page.hi}
        </p>
      )}
      <h2 className="title mt-1 text-2xl">{page.title}</h2>
      <p className="mt-3 leading-relaxed">{page.intro}</p>
      {page.table && (
        <div className="mt-4 overflow-x-auto">
          <table className="w-full border-collapse font-sans text-sm">
            <thead>
              <tr>
                {page.table.head.map((h) => (
                  <th key={h} className="label border-b border-gold-dim/50 px-2 py-1.5 text-left font-normal">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {page.table.rows.map((row) => (
                <tr key={row.join('|')} className="border-b border-gold-dim/20">
                  {row.map((cell, i) => (
                    <td key={i} className={`px-2 py-1.5 ${i === 0 ? 'text-parchment' : 'text-parchment-dim'}`}>
                      {cell}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {page.bullets && (
        <ul className="mt-4 flex flex-col gap-2.5">
          {page.bullets.map((b) => (
            <li key={b} className="flex gap-2.5 leading-relaxed text-parchment-dim">
              <span className="mt-0.5 text-gold" aria-hidden="true">
                ◆
              </span>
              <span>{b}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

/** The rules, one page at a time, covering the whole screen. */
export function RulesIntro({ role, onDone }: { role: Role; onDone: () => void }) {
  const pages = RULES_PAGES.filter((p) => !p.dmOnly || role === 'dm');
  const [i, setI] = useState(0);
  const last = i === pages.length - 1;
  const scroller = useRef<HTMLDivElement>(null);

  // Braces matter: newer browsers make scrollTo() return a promise, and React
  // treats anything an effect returns as a clean-up function.
  useEffect(() => {
    scroller.current?.scrollTo({ top: 0 });
  }, [i]);

  return (
    <div className="backdrop fixed inset-0 z-[70] flex flex-col bg-charcoal" role="dialog" aria-modal="true" aria-label="How to play">
      <header className="flex items-center justify-between gap-3 border-b border-gold-dim/30 px-4 py-3">
        <span className="label">
          The rules · {i + 1} of {pages.length}
        </span>
        <Button small tone="quiet" onClick={onDone}>
          Skip
        </Button>
      </header>
      <div className="flex gap-1 px-4 pt-3" aria-hidden="true">
        {pages.map((p, n) => (
          <span key={p.key} className={`h-1 flex-1 rounded ${n <= i ? 'bg-gold' : 'bg-charcoal-high'}`} />
        ))}
      </div>
      {/* The rules unroll like a palm-leaf scroll between two rollers. */}
      <div className="mx-auto mt-4 flex min-h-0 w-full max-w-2xl flex-1 flex-col">
        <div className="scroll-roller" aria-hidden="true" />
        <div ref={scroller} className="scroll-sheet min-h-0 flex-1 overflow-y-auto">
          <div className="px-5 py-7 sm:px-9">
            <PageBody page={pages[i]!} />
          </div>
        </div>
        <div className="scroll-roller" aria-hidden="true" />
      </div>
      <footer className="mx-auto flex w-full max-w-xl gap-3 px-5 pt-3 pb-[max(1rem,env(safe-area-inset-bottom))]">
        <Button tone="ghost" className="flex-1" disabled={i === 0} onClick={() => setI(i - 1)}>
          Back
        </Button>
        <Button className="flex-[2]" onClick={() => (last ? onDone() : setI(i + 1))}>
          {last ? 'Got it — show me the screen' : 'Next'}
        </Button>
      </footer>
    </div>
  );
}

const PAD = 6;
const GAP = 10;

/** Dialog boxes that walk through each section of the screen. */
export function Tour({ steps, onDone }: { steps: TourStep[]; onDone: () => void }) {
  const [i, setI] = useState(0);
  const [rect, setRect] = useState<DOMRect | null>(null);
  const [boxH, setBoxH] = useState(200);
  const box = useRef<HTMLDivElement>(null);
  const step = steps[i]!;
  const last = i === steps.length - 1;

  const next = useCallback(() => (last ? onDone() : setI((n) => n + 1)), [last, onDone]);

  // Find the section, bring it into view, and follow it if the page moves.
  useLayoutEffect(() => {
    const el = step.target ? document.querySelector<HTMLElement>(`[data-tour="${step.target}"]`) : null;
    if (!el) {
      setRect(null);
      return;
    }
    const tall = el.getBoundingClientRect().height > window.innerHeight * 0.55;
    el.scrollIntoView({ block: tall ? 'start' : 'center', inline: 'nearest' });
    const measure = () => setRect(el.getBoundingClientRect());
    measure();
    window.addEventListener('resize', measure);
    window.addEventListener('scroll', measure, true);
    return () => {
      window.removeEventListener('resize', measure);
      window.removeEventListener('scroll', measure, true);
    };
  }, [step.target]);

  useLayoutEffect(() => {
    if (box.current) setBoxH(box.current.offsetHeight);
  }, [i, rect]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onDone();
      if (e.key === 'ArrowRight' || e.key === 'Enter') next();
      if (e.key === 'ArrowLeft') setI((n) => Math.max(0, n - 1));
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [next, onDone]);

  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const width = Math.min(380, vw - 24);

  // The highlighted area, kept on screen.
  const hole = rect && {
    top: Math.max(rect.top - PAD, 4),
    left: Math.max(rect.left - PAD, 4),
    right: Math.min(rect.right + PAD, vw - 4),
    bottom: Math.min(rect.bottom + PAD, vh - 4),
  };

  // Put the box below the section, else above it, else over its bottom edge.
  let top = (vh - boxH) / 2;
  let left = (vw - width) / 2;
  if (hole) {
    if (vh - hole.bottom >= boxH + GAP * 2) top = hole.bottom + GAP;
    else if (hole.top >= boxH + GAP * 2) top = hole.top - boxH - GAP;
    else top = vh - boxH - 12;
    left = Math.min(Math.max(hole.left, 12), vw - width - 12);
  }

  return (
    <div className="fixed inset-0 z-[70]" role="dialog" aria-modal="true" aria-label={step.title}>
      {/* The dimmed page, with a window cut around the current section. Clicks are blocked during the tour. */}
      {hole ? (
        <div
          className="pointer-events-none fixed rounded-md border-2 border-gold transition-all duration-300"
          style={{
            top: hole.top,
            left: hole.left,
            width: hole.right - hole.left,
            height: hole.bottom - hole.top,
            boxShadow: '0 0 0 9999px rgba(12, 10, 8, 0.74)',
          }}
        />
      ) : (
        <div className="fixed inset-0 bg-ink/75" />
      )}

      <div
        ref={box}
        className="panel rise-in fixed p-4 shadow-2xl transition-[top,left] duration-300"
        style={{ top, left, width }}
        key={i}
      >
        <p className="label">
          {i + 1} of {steps.length}
        </p>
        <h3 className="title mt-1 text-xl">{step.title}</h3>
        <p className="mt-2 text-sm leading-relaxed text-parchment-dim">{step.text}</p>
        <div className="mt-4 flex items-center gap-2">
          <Button small tone="quiet" onClick={onDone}>
            Skip tour
          </Button>
          <span className="flex-1" />
          {i > 0 && (
            <Button small tone="ghost" onClick={() => setI(i - 1)}>
              Back
            </Button>
          )}
          <Button small onClick={next}>
            {last ? 'Start playing' : 'Next'}
          </Button>
        </div>
      </div>
    </div>
  );
}
