// Character creation in seven steps on the phone (GDD "Characters"):
// ancestry → origin → class → attributes → skills → equipment → personal details.

import { useMemo, useState } from 'react';
import {
  ANCESTRIES,
  ANCESTRY_KEYS,
  ATTRIBUTE_KEYS,
  ATTRIBUTES,
  CLASS_KEYS,
  CLASSES,
  EXTRAS,
  ITEMS,
  ORIGIN_KEYS,
  ORIGINS,
  SKILLS,
  type AttributeKey,
} from '@ur/shared/content';
import {
  POINT_BUY_BUDGET,
  POINT_BUY_MAX,
  POINT_BUY_MIN,
  STANDARD_ARRAY,
  attributeModifier,
  focusMax,
  hpMax,
  pointBuyTotal,
} from '@ur/shared/rules';
import type { PlayerView } from '@ur/shared/types';
import { Button, Field, Panel, Term, signed } from '../ui/kit.tsx';
import { send } from '../ui/socket.ts';
import { check } from '../ui/toast.ts';

const STEPS = ['Ancestry', 'Origin', 'Class', 'Attributes', 'Skills', 'Equipment', 'Details'] as const;

function Choice({ selected, onClick, title, sub, children }: { selected: boolean; onClick: () => void; title: React.ReactNode; sub?: string; children?: React.ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={selected}
      className={`w-full rounded border p-3 text-left transition-colors ${selected ? 'border-gold bg-gold/15' : 'border-gold-dim/40 hover:bg-charcoal-high'}`}
    >
      <div className="flex items-baseline justify-between gap-2">
        <span className="font-serif text-lg">{title}</span>
        {sub && <span className="text-xs text-parchment-dim">{sub}</span>}
      </div>
      {children && <div className="mt-1 text-sm text-parchment-dim">{children}</div>}
    </button>
  );
}

export function CreateCharacter({ view, onCancel, onCreated }: { view: PlayerView; onCancel?: () => void; onCreated: (pin: string) => void }) {
  const [step, setStep] = useState(0);
  const [ancestry, setAncestry] = useState('human');
  const [origin, setOrigin] = useState('');
  const [classKey, setClassKey] = useState('');
  const [method, setMethod] = useState<'standardArray' | 'pointBuy'>('standardArray');
  // Standard array: which number each attribute gets (index into STANDARD_ARRAY).
  const [assign, setAssign] = useState<Record<AttributeKey, number>>({ bala: 0, phurti: 1, dum: 2, buddhi: 3, soojh: 4, prabhav: 5 });
  const [buy, setBuy] = useState<Record<AttributeKey, number>>({ bala: 8, phurti: 8, dum: 8, buddhi: 8, soojh: 8, prabhav: 8 });
  const [skills, setSkills] = useState<string[]>([]);
  const [details, setDetails] = useState({ name: '', look: '', bond: '', fear: '', secret: '' });
  const [busy, setBusy] = useState(false);

  const cls = CLASSES[classKey];
  const org = ORIGINS[origin];
  const anc = ANCESTRIES[ancestry]!;

  const base: Record<AttributeKey, number> = useMemo(
    () =>
      method === 'standardArray'
        ? (Object.fromEntries(ATTRIBUTE_KEYS.map((k) => [k, STANDARD_ARRAY[assign[k]]!])) as Record<AttributeKey, number>)
        : buy,
    [method, assign, buy],
  );
  const final = useMemo(() => {
    const f = { ...base };
    if (org) {
      f[org.plus2] += 2;
      f[org.plus1] += 1;
    }
    return f;
  }, [base, org]);

  const arrayValid = new Set(Object.values(assign)).size === 6;
  const spent = pointBuyTotal(Object.values(buy));
  const attributesValid = method === 'standardArray' ? arrayValid : spent <= POINT_BUY_BUDGET;
  const skillLimit = (cls?.skillChoices.count ?? 0) + anc.extraSkills;

  const stepValid = [
    true,
    !!org,
    !!cls,
    attributesValid,
    skills.length === skillLimit,
    true,
    details.name.trim().length > 0,
  ][step];

  async function create() {
    setBusy(true);
    const reply = await send('character:create', {
      name: details.name.trim(),
      ancestry,
      origin,
      classKey,
      method,
      scores: ATTRIBUTE_KEYS.map((k) => base[k]),
      skills,
      look: details.look,
      bond: details.bond,
      fear: details.fear,
      secret: details.secret,
    });
    setBusy(false);
    if (check(reply) && reply.ok) onCreated(String(reply.data?.pin ?? ''));
  }

  const ancestries = ANCESTRY_KEYS.filter((k) => !ANCESTRIES[k]!.rare || view.charter.rareAncestries);

  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col gap-4 p-4 pb-28">
      <header>
        <p className="label">
          Step {step + 1} of {STEPS.length}
        </p>
        <h1 className="title text-2xl">{STEPS[step]}</h1>
        <div className="mt-2 flex gap-1" aria-hidden="true">
          {STEPS.map((s, i) => (
            <span key={s} className={`h-1 flex-1 rounded ${i <= step ? 'bg-gold' : 'bg-charcoal-high'}`} />
          ))}
        </div>
      </header>

      {step === 0 && (
        <div className="flex flex-col gap-2">
          {ancestries.map((k) => {
            const a = ANCESTRIES[k]!;
            return (
              <Choice key={k} selected={ancestry === k} onClick={() => setAncestry(k)} title={a.name} sub={a.rare ? 'Rare lineage' : 'Common'}>
                <ul className="list-inside list-disc">
                  {a.traits.map((t) => (
                    <li key={t}>{t}</li>
                  ))}
                </ul>
                {a.rare && <p className="mt-1 text-vermilion-text">Cost: {a.complication}</p>}
              </Choice>
            );
          })}
        </div>
      )}

      {step === 1 && (
        <div className="flex flex-col gap-2">
          {ORIGIN_KEYS.map((k) => {
            const o = ORIGINS[k]!;
            return (
              <Choice key={k} selected={origin === k} onClick={() => setOrigin(k)} title={o.name} sub={`+2 ${ATTRIBUTES[o.plus2].name}, +1 ${ATTRIBUTES[o.plus1].name}`}>
                Skills: {o.skills.map((s) => SKILLS[s]?.name).join(', ')} · Item: {ITEMS[o.itemId]?.name}
                {EXTRAS.favours && (
                  <>
                    <br />
                    Contact: {o.contact}
                  </>
                )}
              </Choice>
            );
          })}
        </div>
      )}

      {step === 2 && (
        <div className="flex flex-col gap-2">
          {CLASS_KEYS.map((k) => {
            const c = CLASSES[k]!;
            return (
              <Choice
                key={k}
                selected={classKey === k}
                onClick={() => {
                  setClassKey(k);
                  setSkills([]);
                }}
                title={
                  <span>
                    {c.name} <span className="text-base text-gold" lang="hi">{c.devanagari}</span>
                  </span>
                }
                sub={`d${c.hitDie}`}
              >
                {c.role}
                <br />
                Key: {c.keyAttributes.map((a) => ATTRIBUTES[a].name).join(', ')} · Magic: {c.magic.length ? c.magic.join(', ') : 'none at start'}
              </Choice>
            );
          })}
        </div>
      )}

      {step === 3 && (
        <Panel>
          <div className="mb-3 grid grid-cols-2 gap-2">
            <Button tone={method === 'standardArray' ? 'gold' : 'ghost'} small onClick={() => setMethod('standardArray')}>
              Standard array
            </Button>
            <Button tone={method === 'pointBuy' ? 'gold' : 'ghost'} small onClick={() => setMethod('pointBuy')}>
              Point buy
            </Button>
          </div>
          <p className="mb-3 text-sm text-parchment-dim">
            {method === 'standardArray'
              ? `Give each attribute one of ${STANDARD_ARRAY.join(', ')}.`
              : `Spend ${POINT_BUY_BUDGET} points; scores ${POINT_BUY_MIN}–${POINT_BUY_MAX}. Spent: ${spent}/${POINT_BUY_BUDGET}.`}
            {cls && ` ${cls.name}s rely on ${cls.keyAttributes.map((a) => ATTRIBUTES[a].name).join(' and ')}.`}
          </p>
          <ul className="flex flex-col gap-2">
            {ATTRIBUTE_KEYS.map((k) => {
              const a = ATTRIBUTES[k];
              const bonus = final[k] - base[k];
              return (
                <li key={k} className="flex items-center justify-between gap-2">
                  <Term hi={a.devanagari} en={`${a.name} · ${a.role}`} className="min-w-28" />
                  {method === 'standardArray' ? (
                    <select
                      value={assign[k]}
                      onChange={(e) => {
                        // Swap with whichever attribute already had this number.
                        const idx = Number(e.target.value);
                        const other = ATTRIBUTE_KEYS.find((o) => assign[o] === idx)!;
                        setAssign({ ...assign, [k]: idx, [other]: assign[k] });
                      }}
                      className="w-20 py-1"
                      aria-label={`${a.name} score`}
                    >
                      {STANDARD_ARRAY.map((n, i) => (
                        <option key={i} value={i}>
                          {n}
                        </option>
                      ))}
                    </select>
                  ) : (
                    <div className="flex items-center gap-1">
                      <Button small tone="ghost" disabled={buy[k] <= POINT_BUY_MIN} onClick={() => setBuy({ ...buy, [k]: buy[k] - 1 })} aria-label={`Lower ${a.name}`}>
                        −
                      </Button>
                      <span className="w-6 text-center tabular-nums">{buy[k]}</span>
                      <Button small tone="ghost" disabled={buy[k] >= POINT_BUY_MAX} onClick={() => setBuy({ ...buy, [k]: buy[k] + 1 })} aria-label={`Raise ${a.name}`}>
                        +
                      </Button>
                    </div>
                  )}
                  <span className="w-20 text-right tabular-nums">
                    {final[k]} <span className="text-parchment-dim">({signed(attributeModifier(final[k]))})</span>
                    {bonus > 0 && <span className="block text-[10px] text-gold">+{bonus} origin</span>}
                  </span>
                </li>
              );
            })}
          </ul>
          {method === 'pointBuy' && spent > POINT_BUY_BUDGET && <p className="mt-2 text-sm text-vermilion-text">Too many points spent.</p>}
        </Panel>
      )}

      {step === 4 && cls && org && (
        <Panel>
          <p className="mb-2 text-sm text-parchment-dim">
            From your origin: {org.skills.map((s) => SKILLS[s]?.name).join(', ')}. Choose {cls.skillChoices.count} from your class
            {anc.extraSkills ? ' and 1 more of any (human trait)' : ''}. ({skills.length}/{skillLimit})
          </p>
          <div className="grid grid-cols-2 gap-1.5">
            {Object.values(SKILLS)
              .filter((s) => !org.skills.includes(s.key as never))
              .filter((s) => anc.extraSkills > 0 || cls.skillChoices.from.includes(s.key))
              .map((s) => {
                const on = skills.includes(s.key);
                const inClass = cls.skillChoices.from.includes(s.key);
                const outside = skills.filter((x) => !cls.skillChoices.from.includes(x)).length;
                const full = skills.length >= skillLimit || (!inClass && outside >= anc.extraSkills);
                return (
                  <button
                    key={s.key}
                    type="button"
                    disabled={!on && full}
                    onClick={() => setSkills(on ? skills.filter((x) => x !== s.key) : [...skills, s.key])}
                    aria-pressed={on}
                    className={`rounded border px-2 py-2 text-left text-sm disabled:opacity-40 ${on ? 'border-gold bg-gold/15' : 'border-gold-dim/40'}`}
                  >
                    {s.name}
                    <span className="block text-[10px] text-parchment-faint">
                      {ATTRIBUTES[s.attribute].name}
                      {!inClass && ' · extra'}
                    </span>
                  </button>
                );
              })}
          </div>
        </Panel>
      )}

      {step === 5 && cls && org && (
        <Panel title="Your kit">
          <ul className="list-inside list-disc text-parchment-dim">
            {/* Class kit and origin item can overlap (a Vaidya healer gets two healer's kits), so count them. */}
            {Object.entries(
              [...cls.kit, org.itemId].reduce<Record<string, number>>((n, k) => ({ ...n, [k]: (n[k] ?? 0) + 1 }), {}),
            ).map(([k, count]) => (
              <li key={k}>
                {ITEMS[k]?.name ?? k}
                {count > 1 && ` ×${count}`}
              </li>
            ))}
            <li>10 silver</li>
          </ul>
          <p className="mt-3 text-sm text-parchment-faint">Buying your own gear instead comes later. Armour and up to two weapons start equipped.</p>
          <div className="rule my-4" />
          <p className="text-sm">
            HP {hpMax(cls.hitDie, final.dum, 1)}
            {EXTRAS.focus && cls.focusAttribute && <> · Focus {focusMax(1, final[cls.focusAttribute])}</>}
          </p>
        </Panel>
      )}

      {step === 6 && (
        <Panel>
          <div className="flex flex-col gap-3">
            <Field label="Name">
              <input value={details.name} onChange={(e) => setDetails({ ...details, name: e.target.value })} maxLength={40} required />
            </Field>
            <Field label="Look">
              <input value={details.look} onChange={(e) => setDetails({ ...details, look: e.target.value })} maxLength={200} placeholder="Scar across the brow, ash on the hands…" />
            </Field>
            <Field label="A bond to someone or something">
              <input value={details.bond} onChange={(e) => setDetails({ ...details, bond: e.target.value })} maxLength={200} />
            </Field>
            <Field label="A fear or taboo">
              <input value={details.fear} onChange={(e) => setDetails({ ...details, fear: e.target.value })} maxLength={200} />
            </Field>
            <Field label="A secret (only the DM sees this)">
              <textarea value={details.secret} onChange={(e) => setDetails({ ...details, secret: e.target.value })} maxLength={2000} rows={3} />
            </Field>
          </div>
        </Panel>
      )}

      <nav className="bar-bottom fixed inset-x-0 bottom-0 z-20 p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
        <div className="mx-auto flex max-w-md gap-2">
          {step > 0 ? (
            <Button tone="ghost" onClick={() => setStep(step - 1)}>
              Back
            </Button>
          ) : (
            onCancel && (
              <Button tone="ghost" onClick={onCancel}>
                Cancel
              </Button>
            )
          )}
          {step < STEPS.length - 1 ? (
            <Button className="flex-1" disabled={!stepValid} onClick={() => setStep(step + 1)}>
              Next: {STEPS[step + 1]}
            </Button>
          ) : (
            <Button className="flex-1" disabled={!stepValid || busy} onClick={() => void create()}>
              {busy ? 'Creating…' : 'Create character'}
            </Button>
          )}
        </div>
      </nav>
    </main>
  );
}
