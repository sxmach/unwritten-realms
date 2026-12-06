// The DM's working surface: player actions waiting for a ruling, asking for rolls,
// and recent results (where a risky "success at a cost" gets its cost picked).

import { useState } from 'react';
import { ATTRIBUTE_KEYS, ATTRIBUTES, CLASSES, COST_LIBRARY, EXTRAS, SKILLS, SKILL_KEYS } from '@ur/shared/content';
import { DC_SCALE } from '@ur/shared/rules';
import type { ActionSubmission, DmView, RollResult } from '@ur/shared/types';
import { Button, OutcomeTag, Panel, signed } from '../ui/kit.tsx';
import { send } from '../ui/socket.ts';
import { check } from '../ui/toast.ts';

type Mode = 'routine' | 'risky';
type Adv = 'none' | 'advantage' | 'disadvantage';

/** Skill or attribute picker: values look like "skill:stealth" or "attribute:bala". */
function CheckSelect({ value, onChange, saves }: { value: string; onChange: (v: string) => void; saves?: boolean }) {
  return (
    <select value={value} onChange={(e) => onChange(e.target.value)} className="min-w-0 flex-1 py-1 text-sm" aria-label="Check">
      <optgroup label="Skills">
        {SKILL_KEYS.map((k) => (
          <option key={k} value={`skill:${k}`}>
            {SKILLS[k]!.name} ({ATTRIBUTES[SKILLS[k]!.attribute].name})
          </option>
        ))}
      </optgroup>
      <optgroup label="Attributes">
        {ATTRIBUTE_KEYS.map((k) => (
          <option key={k} value={`attribute:${k}`}>
            {ATTRIBUTES[k].name} ({ATTRIBUTES[k].role})
          </option>
        ))}
      </optgroup>
      {saves && (
        <optgroup label="Saves">
          {ATTRIBUTE_KEYS.map((k) => (
            <option key={k} value={`save:${k}`}>
              {ATTRIBUTES[k].name} save
            </option>
          ))}
        </optgroup>
      )}
    </select>
  );
}

function DcModeAdv({ dc, setDc, mode, setMode, adv, setAdv }: { dc: number; setDc: (n: number) => void; mode: Mode; setMode: (m: Mode) => void; adv: Adv; setAdv: (a: Adv) => void }) {
  return (
    <div className="flex flex-wrap items-center gap-1.5 text-sm">
      <select value={dc} onChange={(e) => setDc(Number(e.target.value))} className="py-1" aria-label="DC">
        {DC_SCALE.map(({ dc: n, label: name }) => (
          <option key={name} value={n}>
            DC {n} {name}
          </option>
        ))}
      </select>
      {EXTRAS.gradedResults && (
        <select value={mode} onChange={(e) => setMode(e.target.value as Mode)} className="py-1" aria-label="Check type">
          <option value="routine">Routine</option>
          <option value="risky">Risky (graded)</option>
        </select>
      )}
      <select value={adv} onChange={(e) => setAdv(e.target.value as Adv)} className="py-1" aria-label="Advantage">
        <option value="none">Straight</option>
        <option value="advantage">Advantage</option>
        <option value="disadvantage">Disadvantage</option>
      </select>
    </div>
  );
}

function ActionCard({ a, view }: { a: ActionSubmission; view: DmView }) {
  const [pick, setPick] = useState(guessCheck(a.kind));
  const [dc, setDc] = useState(15);
  const [mode, setMode] = useState<Mode>(EXTRAS.gradedResults ? 'risky' : 'routine');
  const [adv, setAdv] = useState<Adv>('none');
  const [note, setNote] = useState('');
  const who = view.characters.find((c) => c.id === a.characterId);
  const target = view.characters.find((c) => c.id === a.targetCharacterId);
  const [kind, key] = pick.split(':') as ['skill' | 'attribute', string];

  return (
    <li className={`rounded border p-2.5 ${a.secret ? 'border-indigo/70' : 'border-gold-dim/50'}`}>
      <p className="text-sm">
        <span className="font-serif text-gold">{who?.name ?? '?'}</span> · <span className="label">{actionLabel(a.kind, who?.classKey)}</span>
        {a.secret && <span className="ml-1 text-xs text-indigo">secret</span>}
        {target && <span className="text-xs text-parchment-dim"> → {target.name}</span>}
      </p>
      {a.text && <p className="mt-1 font-serif">“{a.text}”</p>}
      {a.status === 'awaiting-roll' ? (
        <p className="mt-1 text-xs text-parchment-dim">Waiting for the roll…</p>
      ) : (
        <div className="mt-2 flex flex-col gap-1.5">
          <div className="flex gap-1">
            <CheckSelect value={pick} onChange={setPick} />
          </div>
          <DcModeAdv dc={dc} setDc={setDc} mode={mode} setMode={setMode} adv={adv} setAdv={setAdv} />
          <div className="flex flex-wrap gap-1.5">
            <Button small onClick={() => void send('action:approve', { actionId: a.id, kind, key, dc, mode, advantage: adv }).then((r) => check(r))}>
              Ask for this roll
            </Button>
            <input value={note} onChange={(e) => setNote(e.target.value)} placeholder="Outcome, or reason to refuse" className="min-w-0 flex-1 py-1 text-sm" />
          </div>
          <div className="flex gap-1.5">
            <Button small tone="ghost" disabled={!note.trim()} onClick={() => void send('action:resolveNoRoll', { actionId: a.id, outcome: note.trim() }).then((r) => check(r))}>
              It just happens
            </Button>
            <Button small tone="quiet" onClick={() => void send('action:reject', { actionId: a.id, reason: note.trim() }).then((r) => check(r))}>
              Not possible
            </Button>
          </div>
        </div>
      )}
    </li>
  );
}

/** A sensible default check for a standard action (the DM can change it). */
/** "ability:mend" reads as "Mend"; "freeform" as "Free action"; others as they are. */
function actionLabel(kind: string, classKey?: string) {
  if (kind.startsWith('ability:')) {
    const key = kind.slice(8);
    return CLASSES[classKey ?? '']?.abilities.find((x) => x.key === key)?.name ?? key;
  }
  return kind === 'freeform' ? 'Free action' : kind;
}

function guessCheck(kind: string): string {
  const map: Record<string, string> = {
    Persuade: 'skill:persuasion',
    Deceive: 'skill:deception',
    Stealth: 'skill:stealth',
    Investigate: 'skill:investigation',
    Flee: 'skill:athletics',
    Interact: 'skill:sleight',
    Cast: 'attribute:buddhi',
  };
  const v = map[kind];
  if (v && (v.startsWith('attribute:') || SKILLS[v.split(':')[1]!])) return v;
  return `skill:${SKILL_KEYS[0]}`;
}

function CostPicker({ r }: { r: RollResult }) {
  const [text, setText] = useState('');
  return (
    <div className="mt-1.5 flex flex-wrap gap-1">
      {COST_LIBRARY.map((c) => (
        <Button key={c.key} small tone="ghost" onClick={() => void send('roll:setCost', { resultId: r.id, cost: c.name, effect: c.effect ?? null }).then((x) => check(x))}>
          {c.name}
        </Button>
      ))}
      <input value={text} onChange={(e) => setText(e.target.value)} placeholder="Or write one" className="min-w-0 flex-1 py-1 text-xs" />
      <Button small disabled={!text.trim()} onClick={() => void send('roll:setCost', { resultId: r.id, cost: text.trim(), effect: null }).then((x) => check(x))}>
        Set
      </Button>
    </div>
  );
}

export function TablePanel({ view }: { view: DmView }) {
  const pending = view.actions.filter((a) => a.status === 'pending' || a.status === 'awaiting-roll');
  const pcs = view.characters.filter((c) => c.ownerPlayerId && c.status !== 'dead' && c.status !== 'consumed');
  const [who, setWho] = useState<string[]>([]);
  const [pick, setPick] = useState('skill:perception');
  const [dc, setDc] = useState(15);
  const [mode, setMode] = useState<Mode>('routine');
  const [adv, setAdv] = useState<Adv>('none');
  const [secret, setSecret] = useState(false);
  const [reason, setReason] = useState('');
  const recent = [...view.rollResults].reverse().slice(0, 12);
  const nameOf = (id: string) => view.characters.find((c) => c.id === id)?.name ?? '?';

  async function ask() {
    const [kind, key] = pick.split(':') as ['skill' | 'attribute' | 'save', string];
    const ids = who.length ? who : pcs.map((c) => c.id);
    if (check(await send('roll:request', { characterIds: ids, kind, key, dc, mode, advantage: adv, secret, reason: reason.trim() }), 'Roll requested.')) setReason('');
  }

  return (
    <div className="flex flex-col gap-6">
      <Panel tour="actions" title="Action queue" right={pending.length > 0 && <span className="rounded-full bg-vermilion px-2 text-sm">{pending.length}</span>}>
        <ul className="flex flex-col gap-2">
          {pending.map((a) => (
            <ActionCard key={a.id} a={a} view={view} />
          ))}
          {pending.length === 0 && <li className="text-sm text-parchment-dim">No actions waiting. Players send them from the Act tab.</li>}
        </ul>
      </Panel>

      <Panel tour="ask" title="Ask for a roll">
        <div className="mb-2 flex flex-wrap gap-1">
          <Button small tone={who.length === 0 ? 'gold' : 'ghost'} onClick={() => setWho([])}>
            Everyone
          </Button>
          {pcs.map((c) => (
            <Button key={c.id} small tone={who.includes(c.id) ? 'gold' : 'ghost'} onClick={() => setWho(who.includes(c.id) ? who.filter((x) => x !== c.id) : [...who, c.id])}>
              {c.name}
            </Button>
          ))}
        </div>
        <div className="flex flex-col gap-1.5">
          <div className="flex gap-1">
            <CheckSelect value={pick} onChange={setPick} saves />
          </div>
          <DcModeAdv dc={dc} setDc={setDc} mode={mode} setMode={setMode} adv={adv} setAdv={setAdv} />
          <div className="flex items-center gap-2">
            <input value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Why (only you see this)" className="min-w-0 flex-1 py-1 text-sm" />
            {EXTRAS.secretsAndVeils && (
              <label className="flex items-center gap-1 text-sm">
                <input type="checkbox" checked={secret} onChange={(e) => setSecret(e.target.checked)} /> Secret
              </label>
            )}
          </div>
          <Button disabled={pcs.length === 0} onClick={() => void ask()}>
            Ask for the roll
          </Button>
        </div>
        {view.rollRequests.length > 0 && (
          <ul className="mt-3 flex flex-col gap-1 text-sm">
            {view.rollRequests.map((r) => (
              <li key={r.id} className="flex items-center justify-between">
                <span className="text-parchment-dim">
                  Waiting: {nameOf(r.characterId)} — {r.label}
                  {r.kind !== 'death' && ` DC ${r.dc}`}
                </span>
                <Button small tone="quiet" onClick={() => void send('roll:cancel', { requestId: r.id }).then((x) => check(x))}>
                  Cancel
                </Button>
              </li>
            ))}
          </ul>
        )}
      </Panel>

      <Panel tour="rolls" title="Recent rolls" fold="dm-rolls">
        <ul className="flex flex-col gap-2 text-sm">
          {recent.map((r) => (
            <li key={r.id} className="border-b border-gold-dim/20 pb-1.5">
              <div className="flex flex-wrap items-baseline justify-between gap-x-2">
                <span>
                  <span className="font-serif text-gold">{r.characterName}</span> {r.label}
                  {r.secret && <span className="ml-1 text-xs text-indigo">secret</span>}
                  {r.playerEntered && <span className="ml-1 text-xs text-parchment-faint">(physical die)</span>}
                </span>
                <span className="tabular-nums">
                  [{r.dice.join(', ')}] {signed(r.modifier)} = <b>{r.total}</b>
                  {r.dc !== null && <span className="text-parchment-dim"> vs {r.dc}</span>} <OutcomeTag outcome={r.outcome} />
                </span>
              </div>
              {r.outcome === 'cost' || r.outcome === 'consequence' ? (
                r.costResolved ? (
                  <p className="text-xs text-parchment-dim">Cost: {r.cost}</p>
                ) : (
                  <CostPicker r={r} />
                )
              ) : null}
            </li>
          ))}
          {recent.length === 0 && <li className="text-parchment-dim">No rolls yet.</li>}
        </ul>
      </Panel>
    </div>
  );
}
