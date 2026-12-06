// Party: every character sheet at a glance, with DM overrides (GDD Decision 07).

import { useState } from 'react';
import { ANCESTRIES, ATTRIBUTE_KEYS, ATTRIBUTES, CLASSES, EXTRAS, ITEMS, ITEM_KEYS, SKILLS } from '@ur/shared/content';
import { attributeModifier, deriveSheet, levelForXp } from '@ur/shared/rules';
import type { CharacterSheet, DmView } from '@ur/shared/types';
import { Emblem } from '../ui/Emblem.tsx';
import { Bar, Button, Panel, Pips, Stepper, signed } from '../ui/kit.tsx';
import { send } from '../ui/socket.ts';
import { check, toast } from '../ui/toast.ts';

type Field = 'hp' | 'focus' | 'exhaustion' | 'corruption' | 'xp' | 'level' | 'silver';

const adjust = (characterId: string, field: Field, delta: number) =>
  void send('character:adjust', { characterId, field, delta }).then((r) => check(r));

function CharacterCard({ c }: { c: CharacterSheet }) {
  const [open, setOpen] = useState(false);
  const [injury, setInjury] = useState('');
  const [severity, setSeverity] = useState<'minor' | 'serious' | 'permanent'>('minor');
  const [item, setItem] = useState('healingDraught');
  const [customItem, setCustomItem] = useState('');
  const d = deriveSheet(c);
  const cls = CLASSES[c.classKey];

  return (
    <li className="rounded border border-gold-dim/40 p-2.5">
      <button type="button" className="w-full text-left" onClick={() => setOpen(!open)} aria-expanded={open}>
        <div className="flex items-center gap-3">
          <Emblem classKey={c.classKey} size={40} />
          <div className="min-w-0 flex-1">
            <div className="flex items-baseline justify-between gap-2">
              <span className="truncate font-serif text-lg leading-tight">
                {c.name} {c.isBot && <span className="text-xs text-parchment-faint">(bot)</span>}
              </span>
              <span className="shrink-0 text-xs text-parchment-dim">
                {cls?.name} {c.level} · AC {d.ac}
              </span>
            </div>
            <div className="mt-1.5 flex items-center gap-2 text-xs">
              <span className="w-14 shrink-0 tabular-nums">
                HP {c.hp}/{d.hpMaxNow}
              </span>
              <Bar value={c.hp} max={d.hpMaxNow} />
            </div>
          </div>
        </div>
        <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-parchment-dim">
          {EXTRAS.focus && c.focusMax > 0 && (
            <span>
              Focus {c.focus}/{c.focusMax}
            </span>
          )}
          {EXTRAS.exhaustion && (
            <span className="flex items-center gap-1">
              Exh <Pips value={c.exhaustion} max={6} label="Exhaustion" />
            </span>
          )}
          {EXTRAS.corruption && c.corruption > 0 && <span className="text-vermilion-text">Corruption {c.corruption}</span>}
          {EXTRAS.injuries && c.injuries.length > 0 && <span className="text-gold">{c.injuries.length} injur{c.injuries.length > 1 ? 'ies' : 'y'}</span>}
          {c.status !== 'active' && <span className="font-semibold text-vermilion-text uppercase">{c.status}</span>}
          {d.burdened && <span className="text-vermilion-text">Burdened</span>}
        </div>
      </button>

      {open && (
        <div className="mt-3 flex flex-col gap-3 border-t border-gold-dim/30 pt-3 text-sm">
          <div className="grid grid-cols-[5.5rem_1fr] items-center gap-x-2 gap-y-1.5">
            <span className="label">HP</span>
            <Stepper label="HP" onStep={(n) => adjust(c.id, 'hp', n)} />
            {EXTRAS.focus && c.focusMax > 0 && (
              <>
                <span className="label">Focus</span>
                <Stepper label="Focus" onStep={(n) => adjust(c.id, 'focus', n)} />
              </>
            )}
            {EXTRAS.exhaustion && (
              <>
                <span className="label">Exhaustion</span>
                <Stepper label="Exhaustion" onStep={(n) => adjust(c.id, 'exhaustion', n)} />
              </>
            )}
            {EXTRAS.corruption && (
              <>
                <span className="label">Corruption</span>
                <Stepper label="Corruption" onStep={(n) => adjust(c.id, 'corruption', n)} />
              </>
            )}
            <span className="label">XP {c.xp}</span>
            <Stepper label="XP" onStep={(n) => adjust(c.id, 'xp', n * 50)} />
            <span className="label">Level {c.level}</span>
            <div className="flex items-center gap-2">
              <Stepper label="Level" onStep={(n) => adjust(c.id, 'level', Math.sign(n))} />
              {levelForXp(c.xp) > c.level && <span className="text-xs text-gold">ready for {levelForXp(c.xp)}</span>}
            </div>
            <span className="label">Silver {c.coins.silver}</span>
            <Stepper label="Silver" onStep={(n) => adjust(c.id, 'silver', n)} />
          </div>

          {c.status === 'dying' && (
            <Button small onClick={() => void send('dm:deathSave', { characterId: c.id }).then((r) => check(r))}>
              Ask for a death save ({c.deathSaves.successes}✓ {c.deathSaves.failures}✗)
            </Button>
          )}

          {EXTRAS.injuries && (
          <div>
            <p className="label mb-1">Injuries</p>
            <ul className="mb-1 flex flex-col gap-1">
              {c.injuries.map((i) => (
                <li key={i.id} className="flex items-center justify-between gap-2">
                  <span>
                    <span className={i.severity === 'minor' ? 'text-gold' : 'text-vermilion-text'}>{i.severity}</span> {i.text}
                  </span>
                  <Button small tone="quiet" onClick={() => void send('character:healInjury', { characterId: c.id, injuryId: i.id }).then((r) => check(r))}>
                    Heal
                  </Button>
                </li>
              ))}
            </ul>
            <div className="flex gap-1">
              <select value={severity} onChange={(e) => setSeverity(e.target.value as typeof severity)} className="py-1 text-xs">
                <option value="minor">Minor</option>
                <option value="serious">Serious</option>
                <option value="permanent">Permanent</option>
              </select>
              <input value={injury} onChange={(e) => setInjury(e.target.value)} placeholder="e.g. Broken arm" className="min-w-0 flex-1 py-1 text-xs" />
              <Button
                small
                tone="ghost"
                disabled={!injury.trim()}
                onClick={async () => {
                  if (check(await send('character:injury', { characterId: c.id, severity, text: injury.trim() }))) setInjury('');
                }}
              >
                Add
              </Button>
            </div>
          </div>
          )}

          <div>
            <p className="label mb-1">Give item</p>
            <div className="flex gap-1">
              <select value={item} onChange={(e) => setItem(e.target.value)} className="min-w-0 flex-1 py-1 text-xs">
                {ITEM_KEYS.map((k) => (
                  <option key={k} value={k}>
                    {ITEMS[k]!.name}
                  </option>
                ))}
                <option value="">Custom…</option>
              </select>
              {item === '' && <input value={customItem} onChange={(e) => setCustomItem(e.target.value)} placeholder="Name" className="min-w-0 flex-1 py-1 text-xs" />}
              <Button
                small
                tone="ghost"
                disabled={item === '' && !customItem.trim()}
                onClick={() => void send('character:giveItem', { characterId: c.id, itemKey: item || null, name: customItem.trim() || 'Item', quantity: 1 }).then((r) => check(r))}
              >
                Give
              </Button>
            </div>
          </div>

          <details>
            <summary className="label cursor-pointer">Attributes, skills, secret</summary>
            <p className="mt-2 text-xs text-parchment-dim">
              {ANCESTRIES[c.ancestry]?.name} ·{' '}
              {ATTRIBUTE_KEYS.map((k) => `${ATTRIBUTES[k].name} ${c.attributes[k]} (${signed(attributeModifier(c.attributes[k]))})`).join(' · ')}
            </p>
            <p className="mt-1 text-xs text-parchment-dim">Skills: {c.skills.map((s) => SKILLS[s]?.name).join(', ')}</p>
            {EXTRAS.practice && Object.entries(c.practiceMarks).some(([, m]) => m > 0) && (
              <p className="mt-1 text-xs text-parchment-dim">
                Practice: {Object.entries(c.practiceMarks).filter(([, m]) => m > 0).map(([k, m]) => `${SKILLS[k]?.name} ${m}`).join(', ')}
              </p>
            )}
            <p className="mt-1 text-xs text-parchment-dim">Bond: {c.bond || '—'} · Fear: {c.fear || '—'}</p>
            <p className="mt-1 text-xs text-indigo">Secret: {c.secret || '—'}</p>
          </details>

          <div className="flex flex-wrap gap-2">
            <Button
              small
              tone="quiet"
              onClick={async () => {
                const r = await send('player:resetPin', { characterId: c.id });
                if (check(r) && r.ok) toast(`New PIN for ${c.name}: ${String(r.data?.pin)}`);
              }}
            >
              Reset PIN
            </Button>
            <Button
              small
              tone="quiet"
              onClick={() => {
                const name = prompt('Rename character', c.name);
                if (name?.trim()) void send('character:set', { characterId: c.id, field: 'name', value: name.trim() }).then((r) => check(r));
              }}
            >
              Rename
            </Button>
            <Button
              small
              tone="danger"
              onClick={() => {
                if (confirm(`Remove ${c.name} from the party? Their player goes back to making a character. The character is kept, so the player can take it back later with its PIN.`)) {
                  void send('character:remove', { characterId: c.id }).then((r) => check(r, `${c.name} left the party.`));
                }
              }}
            >
              Remove from party
            </Button>
            <select
              value={c.status}
              onChange={(e) => void send('character:set', { characterId: c.id, field: 'status', value: e.target.value }).then((r) => check(r))}
              className="py-1 text-xs"
              aria-label="Status override"
            >
              {['active', 'dying', 'stable', 'dead', ...(EXTRAS.corruption ? ['consumed'] : [])].map((s) => (
                <option key={s}>{s}</option>
              ))}
            </select>
          </div>
        </div>
      )}
    </li>
  );
}

export function PartyPanel({ view }: { view: DmView }) {
  const chars = view.characters.filter((c) => c.ownerPlayerId || c.status === 'consumed');
  const ids = chars.filter((c) => c.status !== 'dead' && c.status !== 'consumed').map((c) => c.id);
  const [xp, setXp] = useState(100);
  const [why, setWhy] = useState('');

  return (
    <Panel tour="party" title="Party" fold="dm-party">
      <ul className="flex flex-col gap-2">
        {chars.map((c) => (
          <CharacterCard key={c.id} c={c} />
        ))}
        {chars.length === 0 && <li className="text-sm text-parchment-dim">No characters yet.</li>}
      </ul>
      {ids.length > 0 && (
        <>
          <div className="rule my-3" />
          <div className="flex flex-wrap gap-2">
            <Button small tone="ghost" onClick={() => void send('rest:short', { characterIds: ids }).then((r) => check(r))}>
              Short rest (1 h)
            </Button>
            <Button small tone="ghost" onClick={() => void send('rest:long', { characterIds: ids, safe: true }).then((r) => check(r))}>
              Long rest (8 h)
            </Button>
            <Button small tone="quiet" onClick={() => void send('rest:long', { characterIds: ids, safe: false }).then((r) => check(r))}>
              Long rest, unsafe camp
            </Button>
          </div>
          <div className="mt-2 flex items-center gap-1">
            <input type="number" min={1} value={xp} onChange={(e) => setXp(Number(e.target.value) || 0)} className="w-20 py-1 text-sm" aria-label="XP amount" />
            <input value={why} onChange={(e) => setWhy(e.target.value)} placeholder="for… (optional)" className="min-w-0 flex-1 py-1 text-sm" />
            <Button
              small
              disabled={xp < 1}
              onClick={async () => {
                if (check(await send('xp:award', { characterIds: ids, amount: xp, reason: why.trim() }))) setWhy('');
              }}
            >
              Award XP
            </Button>
          </div>
          <p className="mt-1 text-xs text-parchment-faint">Suggested: 50 a minor challenge, 100 a fight or discovery, 300 a quest. Non-violent solutions earn the same.</p>
        </>
      )}
    </Panel>
  );
}
