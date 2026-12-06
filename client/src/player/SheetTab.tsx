// The character sheet: the phone's home screen (GDD Decision 08).

import { ANCESTRIES, ATTRIBUTE_KEYS, ATTRIBUTES, CLASSES, EXTRAS, ORIGINS, SKILLS, abilityAvailable } from '@ur/shared/content';
import { EXHAUSTION_EFFECTS, attributeModifier, deriveSheet, skillModifier } from '@ur/shared/rules';
import { useState } from 'react';
import type { CharacterSheet } from '@ur/shared/types';
import { Emblem } from '../ui/Emblem.tsx';
import { Bar, Panel, Pips, Term, signed } from '../ui/kit.tsx';

const STATUS_TEXT: Record<CharacterSheet['status'], string> = {
  active: '',
  dying: 'Dying — death saves each turn',
  stable: 'Stable, unconscious',
  dead: 'Dead',
  consumed: 'Consumed — now the DM’s villain',
};

export function SheetTab({ c }: { c: CharacterSheet }) {
  const d = deriveSheet(c);
  const cls = CLASSES[c.classKey];
  // The skill list starts short (trained or practising skills), so the sheet
  // isn't a wall of eighteen rows. "Show all" opens the full list.
  const [allSkills, setAllSkills] = useState(false);
  const best = Object.values(SKILLS).filter((s) => c.skills.includes(s.key) || (EXTRAS.practice && (c.practiceMarks[s.key] ?? 0) > 0));
  const abilities = (cls?.abilities ?? []).filter(abilityAvailable);
  const skillsShown = allSkills || best.length === 0 ? Object.values(SKILLS) : best;
  return (
    <div className="flex flex-col gap-6">
      <Panel>
        {/* Who this is: the class emblem, the name, and the life of the character at a glance. */}
        <div className="flex items-center gap-4">
          <Emblem classKey={c.classKey} size={68} />
          <div className="min-w-0 flex-1">
            <h1 className="title truncate text-3xl leading-tight">{c.name}</h1>
            <p className="text-sm text-parchment-dim">
              {ANCESTRIES[c.ancestry]?.name} {cls?.name} · Level {c.level}
            </p>
            <p className="text-xs text-parchment-faint">
              <span lang="hi" className="font-serif text-gold/80">
                {cls?.devanagari}
              </span>{' '}
              · {ORIGINS[c.origin]?.name} · {c.xp} XP
            </p>
          </div>
        </div>
        <div className="mt-4 grid grid-cols-[1fr_auto_auto] items-end gap-2.5">
          <div>
            <div className="mb-1.5 flex items-baseline justify-between">
              <span className="label">HP</span>
              <span className="tabular-nums">
                <span className="text-2xl font-semibold text-parchment">{c.hp}</span>
                <span className="text-parchment-faint"> / {d.hpMaxNow}</span>
                {d.hpMaxNow < c.hpMax && <span className="text-xs text-vermilion-text"> (halved)</span>}
              </span>
            </div>
            <Bar value={c.hp} max={d.hpMaxNow} thick />
          </div>
          <StatSeal label="AC" value={d.ac} />
          <StatSeal label="Speed" value={d.speed} />
        </div>
        {STATUS_TEXT[c.status] && (
          <p className="mt-2 rounded border border-vermilion/60 bg-vermilion-dim/30 px-3 py-1.5 text-sm">
            {STATUS_TEXT[c.status]}
            {c.status === 'dying' && ` (${c.deathSaves.successes}✓ ${c.deathSaves.failures}✗)`}
          </p>
        )}

        <div className="mt-3 flex flex-col gap-2 empty:hidden">
          {EXTRAS.focus && c.focusMax > 0 && (
            <div>
              <div className="mb-1 flex justify-between text-sm">
                <span className="label">Focus</span>
                <span className="tabular-nums">
                  {c.focus} / {c.focusMax}
                </span>
              </div>
              <Bar value={c.focus} max={c.focusMax} tone="indigo" />
            </div>
          )}
          {EXTRAS.exhaustion && (
            <div className="flex items-center justify-between">
              <span className="label">Exhaustion</span>
              <Pips value={c.exhaustion} max={6} label="Exhaustion" />
            </div>
          )}
          {EXTRAS.exhaustion && c.exhaustion > 0 && <p className="text-xs text-parchment-dim">{EXHAUSTION_EFFECTS.slice(0, c.exhaustion).join(' · ')}</p>}
          {EXTRAS.corruption && (
            <div className="flex items-center justify-between">
              <span className="label">Corruption</span>
              <Pips value={c.corruption} max={10} tone="vermilion" label="Corruption" />
            </div>
          )}
          {d.burdened && <p className="text-xs text-vermilion-text">Burdened: speed halved, 1 exhaustion per day of travel.</p>}
        </div>

        {EXTRAS.injuries && c.injuries.length > 0 && (
          <div className="mt-3">
            <p className="label mb-1">Injuries</p>
            <ul className="flex flex-col gap-1 text-sm">
              {c.injuries.map((i) => (
                <li key={i.id} className="flex gap-2">
                  <span className={i.severity === 'minor' ? 'text-gold' : 'text-vermilion-text'}>{i.severity}</span>
                  {i.text}
                </li>
              ))}
            </ul>
          </div>
        )}
      </Panel>

      <Panel title="Attributes">
        <ul className="grid grid-cols-3 gap-2">
          {ATTRIBUTE_KEYS.map((k) => (
            <li key={k} className="flex flex-col items-center rounded border border-gold-dim/40 py-2">
              <Term hi={ATTRIBUTES[k].devanagari} en={ATTRIBUTES[k].name} className="items-center text-center" />
              <span className="mt-1 text-2xl font-bold tabular-nums">{signed(attributeModifier(c.attributes[k]))}</span>
              <span className="text-xs text-parchment-faint tabular-nums">{c.attributes[k]}</span>
            </li>
          ))}
        </ul>
      </Panel>

      <Panel title="Skills" right={<span className="text-xs text-parchment-faint">Proficiency {signed(d.pb)}</span>}>
        <ul className="grid grid-cols-1 gap-x-4 gap-y-1 text-sm sm:grid-cols-2">
          {skillsShown.map((s) => {
            const prof = c.skills.includes(s.key);
            const marks = c.practiceMarks[s.key] ?? 0;
            return (
              <li key={s.key} className="flex items-center justify-between">
                <span className={prof ? 'text-parchment' : 'text-parchment-dim'}>
                  <span className={`mr-1.5 inline-block h-2 w-2 rotate-45 border ${prof ? 'border-gold bg-gold' : 'border-parchment-faint'}`} />
                  {s.name}
                  {c.expertise.includes(s.key) && <span className="ml-1 text-gold">★</span>}
                  {EXTRAS.practice && !prof && marks > 0 && <span className="ml-1 text-xs text-ember">{'•'.repeat(marks)}</span>}
                </span>
                <span className="tabular-nums">{signed(skillModifier(c, s.key))}</span>
              </li>
            );
          })}
        </ul>
        <button type="button" className="mt-2 min-h-8 text-sm text-gold underline decoration-gold/40 underline-offset-4" onClick={() => setAllSkills(!allSkills)}>
          {allSkills ? 'Show only your best skills' : `Show all ${Object.keys(SKILLS).length} skills`}
        </button>
        {EXTRAS.practice && <p className="mt-1 text-xs text-parchment-faint">• practice marks: three become proficiency at your next long rest.</p>}
      </Panel>

      {abilities.length > 0 && (
        <Panel title="Abilities">
          <ul className="flex flex-col gap-2">
            {abilities.map((a) => (
              <li key={a.key} className="rounded border border-gold-dim/30 p-2">
                <div className="flex justify-between">
                  <span className="font-serif">{a.name}</span>
                  {EXTRAS.focus && (
                    <span className="text-xs text-parchment-dim">
                      {a.corruptionCost ? `${a.corruptionCost} Corruption` : a.focusCost ? `${a.focusCost} Focus` : 'free'}
                    </span>
                  )}
                </div>
                <p className="text-sm text-parchment-dim">{a.text}</p>
              </li>
            ))}
          </ul>
          <p className="mt-2 text-xs text-parchment-faint">Use them from the Act tab.</p>
        </Panel>
      )}

      {(c.look || c.bond || c.fear || c.secret || EXTRAS.favours) && (
      <Panel title="Who you are">
        <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-sm">
          {c.look && (
            <>
              <dt className="label pt-0.5">Look</dt>
              <dd>{c.look}</dd>
            </>
          )}
          {c.bond && (
            <>
              <dt className="label pt-0.5">Bond</dt>
              <dd>{c.bond}</dd>
            </>
          )}
          {c.fear && (
            <>
              <dt className="label pt-0.5">Fear</dt>
              <dd>{c.fear}</dd>
            </>
          )}
          {EXTRAS.favours && (
            <>
              <dt className="label pt-0.5">Contact</dt>
              <dd>{c.contact}</dd>
            </>
          )}
          {c.secret && (
            <>
              <dt className="label pt-0.5 text-indigo">Secret</dt>
              <dd className="text-parchment-dim">{c.secret}</dd>
            </>
          )}
        </dl>
      </Panel>
      )}
    </div>
  );
}

/** A small stat in a sunk bronze-edged tile (AC, Speed). */
function StatSeal({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded border border-gold-dim/50 px-2.5 py-1 text-center">
      <div className="label leading-none">{label}</div>
      <div className="mt-0.5 font-serif text-xl leading-tight text-parchment tabular-nums">{value}</div>
    </div>
  );
}
