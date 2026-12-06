// Small building blocks used by both the DM console and the player app.

import { useState, type ButtonHTMLAttributes, type ReactNode } from 'react';
import { ATTRIBUTES, CLASSES, type AttributeKey } from '@ur/shared/content';
import { OUTCOME_LABEL, type Outcome } from '@ur/shared/rules';
import { useConnected } from './socket.ts';
import { useToasts } from './toast.ts';

type Tone = 'gold' | 'ghost' | 'danger' | 'quiet';

export function Button({
  tone = 'gold',
  small,
  className = '',
  ...rest
}: ButtonHTMLAttributes<HTMLButtonElement> & { tone?: Tone; small?: boolean }) {
  // The materials live in index.css: cast bronze, rusted iron, sindoor lacquer.
  const tones: Record<Tone, string> = {
    gold: 'btn-bronze',
    ghost: 'btn-iron',
    danger: 'btn-rust',
    quiet: 'btn-quiet',
  };
  return (
    <button
      type="button"
      {...rest}
      className={`btn ${small ? 'min-h-8 px-2.5 text-sm' : 'min-h-11 px-4 text-[17px]'} rounded-sm disabled:cursor-not-allowed disabled:opacity-40 ${tones[tone]} ${className}`}
    />
  );
}

export function Panel({
  title,
  right,
  children,
  className = '',
  tour,
  fold,
  startFolded = false,
}: {
  title?: ReactNode;
  right?: ReactNode;
  children: ReactNode;
  className?: string;
  /** Lets the guided tour point at this panel (see ui/Guide.tsx). */
  tour?: string;
  /** Makes the title a fold/unfold switch; the choice is remembered on this device under this name. */
  fold?: string;
  startFolded?: boolean;
}) {
  const [folded, setFolded] = useFolded(fold, startFolded);
  return (
    <section className={`panel p-4 ${className}`} data-tour={tour}>
      {(title || right) && (
        <header className={`${folded ? '' : 'mb-3'} flex items-center gap-3`}>
          {title && (
            <h2 className="title text-lg">
              {fold ? (
                <button type="button" aria-expanded={!folded} onClick={() => setFolded(!folded)} className="flex items-center gap-2">
                  {title}
                  <span aria-hidden="true" className="text-xs opacity-70">
                    {folded ? '▸' : '▾'}
                  </span>
                </button>
              ) : (
                title
              )}
            </h2>
          )}
          {title && <span className="panel-rule" aria-hidden="true" />}
          {right && <div className="ml-auto shrink-0">{right}</div>}
        </header>
      )}
      {!folded && children}
    </section>
  );
}

function useFolded(name: string | undefined, startFolded: boolean): [boolean, (v: boolean) => void] {
  const key = name ? `ur.fold.${name}` : null;
  const [folded, setFoldedState] = useState(() => {
    if (!key) return false;
    const saved = localStorage.getItem(key);
    return saved === null ? startFolded : saved === '1';
  });
  const setFolded = (v: boolean) => {
    setFoldedState(v);
    if (key) localStorage.setItem(key, v ? '1' : '0');
  };
  return [folded, setFolded];
}

/** A track shown as pips (exhaustion 0–6, Corruption 0–10). */
export function Pips({ value, max, tone = 'gold', label }: { value: number; max: number; tone?: 'gold' | 'vermilion' | 'indigo'; label: string }) {
  const on = { gold: 'bg-gold border-gold', vermilion: 'bg-vermilion border-vermilion', indigo: 'bg-indigo border-indigo' }[tone];
  return (
    <div className="flex items-center gap-1" role="meter" aria-label={label} aria-valuenow={value} aria-valuemin={0} aria-valuemax={max}>
      {Array.from({ length: max }, (_, i) => (
        <span key={i} className={`h-3 w-3 rotate-45 border ${i < value ? on : 'border-parchment-faint/50'}`} />
      ))}
    </div>
  );
}

const BAR_FILL = {
  jade: 'linear-gradient(180deg, #8fd1b6, #4f8f78 55%, #35685a)',
  indigo: 'linear-gradient(180deg, #a9b8e6, #6a7cb3 55%, #4a5a8c)',
  vermilion: 'linear-gradient(180deg, #f08a62, #c4482b 55%, #8e2f19)',
};

export function Bar({ value, max, tone = 'jade', thick }: { value: number; max: number; tone?: 'jade' | 'indigo' | 'vermilion'; thick?: boolean }) {
  const pct = max > 0 ? Math.max(0, Math.min(100, (value / max) * 100)) : 0;
  // Low HP turns the bar red whatever its colour.
  const fill = BAR_FILL[pct <= 25 ? 'vermilion' : tone];
  return (
    <div className={`track ${thick ? 'h-3' : 'h-2'} w-full overflow-hidden rounded-full`}>
      <div className="track-fill h-full rounded-full transition-[width] duration-500" style={{ width: `${pct}%`, background: fill }} />
    </div>
  );
}

/** A world term: Devanagari on top, English below (GDD Decision 54). */
export function Term({ hi, en, className = '' }: { hi: string; en: string; className?: string }) {
  return (
    <span className={`inline-flex flex-col leading-tight ${className}`}>
      <span className="font-serif text-gold" lang="hi">
        {hi}
      </span>
      <span className="text-[11px] text-parchment-dim">{en}</span>
    </span>
  );
}

export function attrName(key: AttributeKey) {
  return ATTRIBUTES[key].name;
}

export function className(key: string) {
  return CLASSES[key]?.name ?? key;
}

export function signed(n: number) {
  return n >= 0 ? `+${n}` : `${n}`;
}

const OUTCOME_TONE: Record<Outcome, string> = {
  exceptional: 'text-gold',
  success: 'text-jade',
  cost: 'text-ember',
  consequence: 'text-vermilion-text',
  failure: 'text-vermilion-text',
  mishap: 'text-vermilion-text',
};

export function OutcomeTag({ outcome }: { outcome: Outcome | null }) {
  if (!outcome) return null;
  return <span className={`font-semibold ${OUTCOME_TONE[outcome]}`}>{OUTCOME_LABEL[outcome]}</span>;
}

/** Live-connection badge. */
export function ConnectionDot() {
  const connected = useConnected();
  return (
    <span className="inline-flex items-center gap-1.5 text-xs text-parchment-dim" role="status">
      <span className={`h-2 w-2 rounded-full ${connected ? 'bg-jade' : 'animate-pulse bg-vermilion'}`} aria-hidden="true" />
      {connected ? 'Live' : 'Reconnecting…'}
    </span>
  );
}

export function Toasts() {
  const toasts = useToasts();
  return (
    <div className="pointer-events-none fixed inset-x-0 top-3 z-50 flex flex-col items-center gap-2 px-3">
      {toasts.map((t) => (
        <div
          key={t.id}
          role={t.tone === 'error' ? 'alert' : 'status'}
          className={`toast rise-in pointer-events-auto max-w-md rounded-sm border px-4 py-2 font-serif text-sm shadow-lg ${
            t.tone === 'error' ? 'border-vermilion bg-vermilion-dim/90' : 'border-gold-dim bg-charcoal-high/95'
          }`}
        >
          {t.text}
        </div>
      ))}
    </div>
  );
}

/** A simple modal sheet that slides up on phones. */
export function Sheet({ title, onClose, children }: { title: string; onClose?: () => void; children: ReactNode }) {
  return (
    <div className="fixed inset-0 z-40 flex items-end justify-center bg-ink/70 p-0 sm:items-center sm:p-6" role="dialog" aria-modal="true" aria-label={title}>
      <div className="panel panel-sheet rise-in max-h-[92dvh] w-full max-w-lg overflow-y-auto p-5">
        <header className="mb-3 flex items-center justify-between">
          <h2 className="title text-xl">{title}</h2>
          {onClose && (
            <Button tone="quiet" small onClick={onClose} aria-label="Close">
              ✕
            </Button>
          )}
        </header>
        {children}
      </div>
    </div>
  );
}

export function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="flex flex-col gap-1">
      <span className="label">{label}</span>
      {children}
    </label>
  );
}

/** A number with − and + buttons, for DM adjustments. */
export function Stepper({ onStep, label }: { onStep: (delta: number) => void; label: string }) {
  const [amount, setAmount] = useState(1);
  return (
    <div className="flex items-center gap-1" aria-label={label}>
      <Button small tone="ghost" onClick={() => onStep(-amount)} aria-label={`${label} minus`}>
        −
      </Button>
      <input
        type="number"
        min={1}
        value={amount}
        onChange={(e) => setAmount(Math.max(1, Number(e.target.value) || 1))}
        className="w-14 px-1 py-1 text-center text-sm"
        aria-label={`${label} amount`}
      />
      <Button small tone="ghost" onClick={() => onStep(amount)} aria-label={`${label} plus`}>
        +
      </Button>
    </div>
  );
}
