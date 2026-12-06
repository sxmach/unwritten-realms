// The Act tab: standard action buttons, a free-form box, the secret toggle
// (GDD Decisions 09, 42), and in a tactical fight the grid and turn controls.

import { useMemo, useState } from 'react';
import { CLASSES, EXTRAS, MINOR_ACTIONS, STANDARD_ACTIONS, abilityAvailable } from '@ur/shared/content';
import { deriveSheet, gridDistance, reachableSquares, weaponOptions } from '@ur/shared/rules';
import type { Combatant, PlayerView } from '@ur/shared/types';
import { CombatGrid, TurnOrder } from '../ui/CombatGrid.tsx';
import { Button, Panel } from '../ui/kit.tsx';
import { send } from '../ui/socket.ts';
import { check } from '../ui/toast.ts';

/** Damage as players read it: "1d6+2", or a flat number when there is no die to roll (unarmed). */
function damageText(d: { count: number; sides: number; bonus: number }) {
  if (d.sides <= 1) return `${d.count + d.bonus} damage`;
  return `${d.count}d${d.sides}${d.bonus ? `${d.bonus > 0 ? '+' : ''}${d.bonus}` : ''}`;
}

/** The Minor action: the player says what it is, so the DM can follow along. */
function MinorAction({ used }: { used: boolean }) {
  const [open, setOpen] = useState(false);
  const [own, setOwn] = useState('');
  const use = (what: string) =>
    void send('combat:minor', { what: what.trim() || undefined }).then((r) => {
      if (check(r)) {
        setOpen(false);
        setOwn('');
      }
    });
  if (!open)
    return (
      <Button tone="ghost" disabled={used} onClick={() => setOpen(true)}>
        Minor action
      </Button>
    );
  return (
    <div className="col-span-2 flex flex-col gap-2 rounded border border-gold-dim/50 p-2">
      <p className="label">Minor action</p>
      <div className="flex flex-wrap gap-1.5">
        {MINOR_ACTIONS.map((m) => (
          <Button key={m} small tone="ghost" onClick={() => use(m)}>
            {m}
          </Button>
        ))}
      </div>
      <div className="flex gap-2">
        <input
          value={own}
          onChange={(e) => setOwn(e.target.value)}
          maxLength={80}
          placeholder="Or write your own"
          aria-label="Your own minor action"
          className="min-w-0 flex-1 py-1 text-sm"
        />
        <Button small disabled={!own.trim()} onClick={() => use(own)}>
          Do it
        </Button>
      </div>
      <Button small tone="quiet" onClick={() => setOpen(false)}>
        Not now
      </Button>
    </div>
  );
}

const STATUS_LABEL = { pending: 'Waiting for the DM', 'awaiting-roll': 'Roll requested', resolved: 'Resolved', rejected: 'Turned down' };

function CombatPanel({ view }: { view: PlayerView }) {
  const c = view.myCharacter!;
  const combat = view.combat;
  const me = Object.values(combat.combatants).find((cb) => cb.characterId === c.id) ?? null;
  const current = combat.round > 0 ? combat.combatants[combat.order[combat.turnIndex]!] : null;
  const myTurn = !!me && current?.id === me.id;
  const weapons = weaponOptions(c);
  const [weaponId, setWeaponId] = useState<string | null>(weapons[0]?.lineId ?? null);
  const weapon = weapons.find((w) => w.lineId === weaponId) ?? weapons[0]!;
  const speed = deriveSheet(c).speed;
  const canAct = myTurn && c.status === 'active';

  const reach = useMemo(() => {
    if (!canAct || !me) return new Set<string>();
    const left = speed - me.movedSquares;
    const taken = Object.values(combat.combatants).filter((x) => x.id !== me.id && !x.defeated);
    return new Set(reachableSquares(me, left, combat.grid, taken).map((q) => `${q.x},${q.y}`));
  }, [canAct, me, speed, combat]);

  const targetable = useMemo(() => {
    if (!canAct || !me || me.actionUsed) return new Set<string>();
    return new Set(
      Object.values(combat.combatants)
        .filter((t) => t.kind === 'enemy' && !t.defeated && gridDistance(me, t) <= weapon.range)
        .map((t) => t.id),
    );
  }, [canAct, me, combat, weapon]);

  const pcHp = (cid: string) => {
    if (cid === c.id) return { hp: c.hp, hpMax: c.hpMax };
    const p = view.party.find((x) => x.id === cid);
    return p ? { hp: p.hp, hpMax: p.hpMax } : null;
  };

  async function onToken(t: Combatant) {
    if (!targetable.has(t.id)) return;
    check(await send('combat:attack', { targetId: t.id, inventoryLineId: weapon.lineId }));
  }

  return (
    <Panel title={`Combat · round ${combat.round || '–'}`}>
      <TurnOrder combat={combat} />
      <div className="my-3">
        <CombatGrid
          combat={combat}
          pcHp={pcHp}
          highlight={reach}
          targetable={targetable}
          mineId={me?.id}
          onSquare={canAct ? (x, y) => void send('combat:move', { x, y }).then((r) => check(r)) : undefined}
          onToken={(t) => void onToken(t)}
        />
      </div>
      {!me && <p className="text-sm text-parchment-dim">You are not in this fight.</p>}
      {me && !myTurn && <p className="text-sm text-parchment-dim">Waiting for {current?.name ?? 'initiative'}…</p>}
      {canAct && me && (
        <div className="flex flex-col gap-2">
          <p className="text-sm">
            <span className="text-gold">Your turn.</span> Move: {speed - me.movedSquares} squares left · Action: {me.actionUsed ? 'used' : 'ready'} · Minor:{' '}
            {me.minorUsed ? 'used' : 'ready'}
          </p>
          <label className="flex items-center gap-2 text-sm">
            <span className="label">Weapon</span>
            <select value={weapon.lineId ?? ''} onChange={(e) => setWeaponId(e.target.value || null)} className="min-w-0 flex-1 py-1">
              {weapons.map((w) => (
                <option key={w.lineId ?? 'unarmed'} value={w.lineId ?? ''}>
                  {w.name} (+{w.attackBonus}, {damageText(w.damage)}, reach {w.range})
                </option>
              ))}
            </select>
          </label>
          <p className="text-xs text-parchment-faint">Tap a glowing square to move. Tap an enemy ringed in red to attack.</p>
          <div className="grid grid-cols-2 gap-2">
            <MinorAction used={me.minorUsed} />
            <Button onClick={() => void send('combat:endTurn', {}).then((r) => check(r))}>End turn</Button>
          </div>
        </div>
      )}
      {myTurn && c.status === 'dying' && <p className="mt-2 text-sm text-vermilion-text">You are dying: roll your death save when asked.</p>}
    </Panel>
  );
}

export function ActTab({ view }: { view: PlayerView }) {
  const c = view.myCharacter!;
  const [kind, setKind] = useState<string>('freeform');
  const [text, setText] = useState('');
  const [secret, setSecret] = useState(false);
  const [target, setTarget] = useState('');
  const [busy, setBusy] = useState(false);
  const [showKinds, setShowKinds] = useState(false);
  const abilities = (CLASSES[c.classKey]?.abilities ?? []).filter(abilityAvailable);
  const fighting = view.combat.active && view.scene.mode === 'tactical';
  const gone = c.status === 'dead' || c.status === 'consumed';

  async function submit() {
    setBusy(true);
    const reply = await send('action:submit', { kind, text: text.trim(), secret, targetCharacterId: target || null });
    setBusy(false);
    if (check(reply, secret ? 'Sent to the DM in secret.' : 'Sent to the DM.')) {
      setText('');
      setKind('freeform');
      setTarget('');
    }
  }

  return (
    <div className="flex flex-col gap-6">
      {fighting && <CombatPanel view={view} />}

      {gone ? (
        <Panel>
          <p className="text-parchment-dim">{c.name} can no longer act. Ask the DM, or make a new character from the menu.</p>
        </Panel>
      ) : (
        <Panel title={fighting ? 'Something else?' : 'What do you do?'}>
          {/* Writing comes first: most of the time a player just says what they do.
              Picking a kind of action is optional and tucked away. */}
          <textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            rows={3}
            maxLength={2000}
            className="w-full"
            aria-label="What you do"
            placeholder={kind === 'freeform' ? 'Say what your character tries…' : kind.startsWith('ability:') ? 'How do you use it?' : `${kind}: describe it…`}
          />
          {abilities.length > 0 && (
            <div className="mt-3">
              <p className="label mb-1.5">Your abilities</p>
              <div className="flex flex-wrap gap-1.5">
                {abilities.map((a) => {
                  const k = `ability:${a.key}`;
                  return (
                    <Button key={a.key} small tone={kind === k ? 'gold' : 'ghost'} aria-pressed={kind === k} onClick={() => setKind(kind === k ? 'freeform' : k)}>
                      ✦ {a.name}
                    </Button>
                  );
                })}
              </div>
            </div>
          )}
          <div className="mt-3">
            <button type="button" className="label flex min-h-8 items-center gap-1.5" aria-expanded={showKinds} onClick={() => setShowKinds(!showKinds)}>
              <span aria-hidden="true">{showKinds ? '▾' : '▸'}</span>
              Kind of action (optional)
              {kind !== 'freeform' && !kind.startsWith('ability:') && <span className="text-gold">: {kind}</span>}
            </button>
            {showKinds && (
              <div className="mt-1.5 flex flex-wrap gap-1.5">
                {STANDARD_ACTIONS.map((a) => (
                  <Button key={a} small tone={kind === a ? 'gold' : 'ghost'} aria-pressed={kind === a} onClick={() => setKind(kind === a ? 'freeform' : a)}>
                    {a}
                  </Button>
                ))}
              </div>
            )}
          </div>
          <div className="mt-3 flex flex-wrap items-center gap-3">
            {EXTRAS.secretsAndVeils && (
              <label className="flex items-center gap-2 text-sm">
                <input type="checkbox" checked={secret} disabled={!view.charter.secretActions} onChange={(e) => setSecret(e.target.checked)} className="h-5 w-5" />
                Secret (only the DM sees it)
              </label>
            )}
            {view.party.length > 0 && (
              <select value={target} onChange={(e) => setTarget(e.target.value)} className="py-1 text-sm" aria-label="Target">
                <option value="">No target</option>
                {view.party.map((p) => (
                  <option key={p.id} value={p.id}>
                    → {p.name}
                  </option>
                ))}
              </select>
            )}
          </div>
          {target && view.charter.pvp === 'off' && <p className="mt-1 text-xs text-parchment-faint">PvP is Off in the charter: you can't act against another player's character.</p>}
          <Button className="mt-3 w-full" disabled={busy || (!text.trim() && kind === 'freeform')} onClick={() => void submit()}>
            {secret ? 'Send secretly to the DM' : 'Send to the DM'}
          </Button>
        </Panel>
      )}

      {view.myActions.length > 0 && (
        <Panel title="Your recent actions">
          <ul className="flex flex-col gap-2 text-sm">
            {view.myActions.slice(0, 8).map((a) => (
              <li key={a.id} className="border-b border-gold-dim/20 pb-2 last:border-0">
                <div className="flex justify-between gap-2">
                  <span>
                    {a.secret && <span className="mr-1 text-indigo">(secret)</span>}
                    {a.text || a.kind}
                  </span>
                  <span className={`shrink-0 text-xs ${a.status === 'rejected' ? 'text-vermilion-text' : a.status === 'resolved' ? 'text-jade' : 'text-gold'}`}>
                    {STATUS_LABEL[a.status]}
                  </span>
                </div>
                {a.dmNote && <p className="text-xs text-parchment-dim">DM: {a.dmNote}</p>}
              </li>
            ))}
          </ul>
        </Panel>
      )}
    </div>
  );
}
