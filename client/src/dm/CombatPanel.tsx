// DM combat controls: start a fight, add enemies, roll initiative, place tokens
// (tap a token, then a square), run enemy turns, adjust HP and conditions.

import { useState } from 'react';
import { CONDITIONS, ENEMIES } from '@ur/shared/content';
import type { Combatant, DmView } from '@ur/shared/types';
import { CombatGrid, TurnOrder } from '../ui/CombatGrid.tsx';
import { Button, Panel } from '../ui/kit.tsx';
import { send } from '../ui/socket.ts';
import { check } from '../ui/toast.ts';

export function CombatPanel({ view }: { view: DmView }) {
  const combat = view.combat;
  const [selected, setSelected] = useState<string | null>(null);
  const [enemy, setEnemy] = useState(ENEMIES[0]!.key);
  const [count, setCount] = useState(2);
  const [amount, setAmount] = useState(5);
  const [condition, setCondition] = useState(Object.keys(CONDITIONS)[0]!);
  const [target, setTarget] = useState('');

  if (!combat.active) {
    return (
      <Panel tour="combat" title="Combat">
        <p className="mb-3 text-sm text-parchment-dim">Narrative mode. Starting a fight puts every character on the grid and switches everyone to tactical mode.</p>
        <Button className="w-full" tone="danger" onClick={() => void send('combat:start', {}).then((r) => check(r))}>
          ⚔ Start a fight
        </Button>
      </Panel>
    );
  }

  const all = Object.values(combat.combatants);
  const current = combat.round > 0 ? combat.combatants[combat.order[combat.turnIndex]!] : undefined;
  const sel = selected ? combat.combatants[selected] : undefined;
  const pcs = all.filter((c) => c.kind === 'pc' && !c.defeated);
  const enemies = all.filter((c) => c.kind === 'enemy');
  // A nudge, not an automatic end: the DM may still want a turn for talk or looting.
  const allEnemiesDown = combat.round > 0 && enemies.length > 0 && enemies.every((c) => c.defeated);
  const endFight = () => {
    if (confirm('End the fight?')) void send('combat:end', {}).then((r) => check(r));
  };
  const pcHp = (cid: string) => {
    const c = view.characters.find((x) => x.id === cid);
    return c ? { hp: c.hp, hpMax: c.hpMax } : null;
  };
  const hpText = (c: Combatant) => {
    if (c.kind === 'enemy') return `${c.hp}/${c.hpMax}`;
    const h = c.characterId ? pcHp(c.characterId) : null;
    return h ? `${h.hp}/${h.hpMax}` : '';
  };

  return (
    <Panel tour="combat" title={`Combat · round ${combat.round || 'setup'}`} right={<Button small tone="quiet" onClick={endFight}>End fight</Button>}>
      {allEnemiesDown && (
        <div role="status" className="mb-3 flex items-center justify-between gap-2 rounded border border-gold/60 bg-gold/10 p-2.5 text-sm">
          <span className="font-serif text-gold">All enemies are down.</span>
          <Button small onClick={endFight}>
            End fight
          </Button>
        </div>
      )}
      <TurnOrder combat={combat} />
      <div className="my-3">
        <CombatGrid
          combat={combat}
          pcHp={pcHp}
          selectedId={selected}
          onToken={(c) => setSelected(c.id === selected ? null : c.id)}
          onSquare={
            selected
              ? (x, y) =>
                  void send('combat:place', { combatantId: selected, x, y }).then((r) => {
                    check(r);
                  })
              : undefined
          }
        />
        <p className="mt-1 text-xs text-parchment-faint">Tap a token to select it, then tap a square to place it.</p>
      </div>

      <div className="flex flex-wrap items-center gap-1.5">
        <select value={enemy} onChange={(e) => setEnemy(e.target.value)} className="py-1 text-sm" aria-label="Enemy">
          {ENEMIES.map((e) => (
            <option key={e.key} value={e.key}>
              {e.name} (AC {e.ac}, HP {e.hp})
            </option>
          ))}
        </select>
        <input type="number" min={1} max={8} value={count} onChange={(e) => setCount(Math.max(1, Math.min(8, Number(e.target.value) || 1)))} className="w-14 py-1 text-sm" aria-label="How many" />
        <Button small tone="ghost" onClick={() => void send('combat:addEnemy', { enemyKey: enemy, count }).then((r) => check(r))}>
          Add
        </Button>
        <Button small onClick={() => void send('combat:rollInitiative', {}).then((r) => check(r))}>
          {combat.round > 0 ? 'Reroll initiative' : 'Roll initiative'}
        </Button>
      </div>

      {current && (
        <div className="mt-3 rounded border border-gold/60 p-2.5 text-sm">
          <p>
            Turn: <span className="font-serif text-gold">{current.name}</span> {current.kind === 'pc' && <span className="text-parchment-dim">(the player acts on their phone)</span>}
          </p>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {current.kind === 'enemy' && (
              <>
                <Button small onClick={() => void send('combat:enemyAuto', { combatantId: current.id }).then((r) => check(r))}>
                  Run this enemy's turn
                </Button>
                <select value={target} onChange={(e) => setTarget(e.target.value)} className="py-1 text-xs" aria-label="Attack target">
                  <option value="">Attack whom…</option>
                  {pcs.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
                </select>
                <Button small tone="ghost" disabled={!target} onClick={() => void send('combat:enemyAttack', { combatantId: current.id, targetId: target }).then((r) => check(r))}>
                  Attack
                </Button>
              </>
            )}
            <Button small tone="ghost" onClick={() => void send('combat:nextTurn', {}).then((r) => check(r))}>
              Next turn →
            </Button>
          </div>
        </div>
      )}

      {sel && (
        <div className="mt-3 rounded border border-gold-dim/50 p-2.5 text-sm">
          <p className="mb-2">
            Selected: <span className="font-serif text-gold">{sel.name}</span> · HP {hpText(sel)} · AC {sel.ac}
            {sel.conditions.length > 0 && <span className="text-parchment-dim"> · {sel.conditions.map((c) => CONDITIONS[c.key]?.name).join(', ')}</span>}
          </p>
          <div className="flex flex-wrap items-center gap-1.5">
            <input type="number" min={1} max={500} value={amount} onChange={(e) => setAmount(Number(e.target.value) || 0)} className="w-16 py-1" aria-label="Amount" />
            <Button small tone="danger" onClick={() => void send('combat:damage', { combatantId: sel.id, amount }).then((r) => check(r))}>
              Damage
            </Button>
            <Button small tone="ghost" onClick={() => void send('combat:damage', { combatantId: sel.id, amount: -amount }).then((r) => check(r))}>
              Heal
            </Button>
          </div>
          <div className="mt-2 flex flex-wrap items-center gap-1.5">
            <select value={condition} onChange={(e) => setCondition(e.target.value)} className="py-1 text-xs" aria-label="Condition">
              {Object.entries(CONDITIONS).map(([k, c]) => (
                <option key={k} value={k}>
                  {c.icon} {c.name}
                </option>
              ))}
            </select>
            <Button small tone="ghost" onClick={() => void send('combat:condition', { combatantId: sel.id, key: condition, rounds: null, add: true }).then((r) => check(r))}>
              Add
            </Button>
            <Button small tone="quiet" onClick={() => void send('combat:condition', { combatantId: sel.id, key: condition, rounds: null, add: false }).then((r) => check(r))}>
              Remove
            </Button>
            <Button
              small
              tone="quiet"
              onClick={() => {
                void send('combat:remove', { combatantId: sel.id }).then((r) => check(r));
                setSelected(null);
              }}
            >
              Take off the grid
            </Button>
          </div>
        </div>
      )}

      <div className="mt-3 flex gap-2">
        <Button small tone="quiet" onClick={() => void send('scene:mode', { mode: view.scene.mode === 'tactical' ? 'narrative' : 'tactical' }).then((r) => check(r))}>
          Switch to {view.scene.mode === 'tactical' ? 'narrative' : 'tactical'} view
        </Button>
      </div>
    </Panel>
  );
}
