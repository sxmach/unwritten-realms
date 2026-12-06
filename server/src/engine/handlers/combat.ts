// Tactical combat (GDD Decisions 14, 35, 36): initiative, turns with
// Move / Action / Minor / Reaction, attacks against AC, damage, crits, conditions.

import { CONDITIONS, ENEMIES, EXTRAS } from '@ur/shared/content';
import {
  BASE_SPEED,
  combineAdvantage,
  d20Count,
  damageTotal,
  deriveSheet,
  exhaustionState,
  gridDistance,
  keptD20,
  resolveAttack,
  weaponOptions,
  type Advantage,
  type Square,
} from '@ur/shared/rules';
import type { Character, Combatant, GameState } from '@ur/shared/types';
import { rollMany } from '../dice.ts';
import { addInjury, character, damageCharacter, healCharacter } from '../helpers.ts';
import { fail, type Tx } from '../tx.ts';
import { createRollRequest } from './play.ts';
import type { HandlerMap } from './types.ts';

const C = ['combat'];

export function currentCombatant(s: GameState): Combatant | null {
  if (!s.combat.active || s.combat.order.length === 0 || s.combat.round === 0) return null;
  return s.combat.combatants[s.combat.order[s.combat.turnIndex]!] ?? null;
}

function combatant(tx: Tx, id: string): Combatant {
  return tx.s.combat.combatants[id] ?? fail('No such combatant.');
}

/** Live AC: PCs from their sheet (armour can change mid-fight), enemies from their stat block. */
function acOf(s: GameState, cb: Combatant): number {
  if (cb.characterId) {
    const c = s.characters[cb.characterId];
    return c ? deriveSheet(c).ac : cb.ac;
  }
  return cb.ac;
}

function isDown(s: GameState, cb: Combatant): boolean {
  if (cb.defeated) return true;
  if (cb.characterId) {
    const c = s.characters[cb.characterId];
    return !c || c.status === 'dead' || c.status === 'consumed';
  }
  return cb.hp <= 0;
}

function occupied(s: GameState, exceptId?: string): Square[] {
  return Object.values(s.combat.combatants)
    .filter((c) => c.id !== exceptId && !c.defeated)
    .map((c) => ({ x: c.x, y: c.y }));
}

function freeSquare(s: GameState, preferX: number): Square {
  const taken = new Set(occupied(s).map((q) => `${q.x},${q.y}`));
  const { width, height } = s.combat.grid;
  for (let dx = 0; dx < width; dx++) {
    for (const x of [preferX - dx, preferX + dx]) {
      if (x < 0 || x >= width) continue;
      for (let y = 1; y < height; y += 2) if (!taken.has(`${x},${y}`)) return { x, y };
      for (let y = 0; y < height; y += 2) if (!taken.has(`${x},${y}`)) return { x, y };
    }
  }
  return { x: 0, y: 0 };
}

function pcCombatant(tx: Tx, c: Character): Combatant {
  const sq = freeSquare(tx.s, 1);
  return {
    id: tx.id('cb'), kind: 'pc', characterId: c.id, enemyKey: null, name: c.name, hp: 0, hpMax: 0,
    ac: deriveSheet(c).ac, attackBonus: 0, initiative: 0, x: sq.x, y: sq.y, conditions: [],
    movedSquares: 0, actionUsed: false, minorUsed: false, reactionUsed: false, defeated: false,
  };
}

function sortOrder(s: GameState): string[] {
  return Object.values(s.combat.combatants)
    .sort((a, b) => b.initiative - a.initiative || (a.kind === 'pc' ? -1 : 1) - (b.kind === 'pc' ? -1 : 1) || a.name.localeCompare(b.name))
    .map((c) => c.id);
}

function rollInitiativeFor(tx: Tx, cb: Combatant): number {
  const c = cb.characterId ? tx.s.characters[cb.characterId] : null;
  const mod = c ? deriveSheet(c).initiativeMod : 0;
  const d20 = tx.dice.roll(20);
  return d20 + mod;
}

/** Begin a combatant's turn: reset what they can do; a dying PC makes a death save. */
function startTurn(tx: Tx) {
  const cb = currentCombatant(tx.s);
  if (!cb) return;
  const base = [...C, 'combatants', cb.id];
  tx.set([...base, 'movedSquares'], 0);
  tx.set([...base, 'actionUsed'], false);
  tx.set([...base, 'minorUsed'], false);
  tx.set([...base, 'reactionUsed'], false);
  tx.log(`Round ${tx.s.combat.round}: ${cb.name}'s turn.`, { kind: 'public' }, 'combat');
  const c = cb.characterId ? tx.s.characters[cb.characterId] : null;
  if (c?.status === 'dying' && !Object.values(tx.s.rollRequests).some((r) => r.characterId === c.id && r.kind === 'death')) {
    createRollRequest(tx, c, { kind: 'death', key: 'death', label: 'Death save', dc: 10, mode: 'routine', advantage: 'none', secret: false, reason: '', actionId: null });
  }
}

/** End the current turn: count down conditions, then move to the next combatant still standing. */
export function advanceTurn(tx: Tx) {
  const s = tx.s;
  const cur = currentCombatant(s);
  if (cur) {
    const kept = cur.conditions
      .map((c) => ({ ...c, rounds: c.rounds === null ? null : c.rounds - 1 }))
      .filter((c) => c.rounds === null || c.rounds > 0);
    if (kept.length !== cur.conditions.length || kept.some((k, i) => k.rounds !== cur.conditions[i]!.rounds)) {
      tx.set([...C, 'combatants', cur.id, 'conditions'], kept);
    }
  }
  const n = s.combat.order.length;
  let index = s.combat.turnIndex;
  let round = s.combat.round;
  for (let step = 0; step < n; step++) {
    index++;
    if (index >= n) {
      index = 0;
      round++;
    }
    const next = s.combat.combatants[s.combat.order[index]!];
    if (next && !isDown(s, next)) break;
  }
  tx.set([...C, 'turnIndex'], index);
  tx.set([...C, 'round'], round);
  startTurn(tx);
}

/** The acting player's combatant, if it is their turn. */
function myTurn(tx: Tx): { cb: Combatant; c: Character } {
  const pid = tx.playerId ?? fail('Only players do this.');
  const cid = tx.s.players[pid]?.characterId ?? fail('You have no character.');
  const cur = currentCombatant(tx.s);
  if (!cur || cur.characterId !== cid) fail("It isn't your turn.");
  return { cb: cur, c: character(tx, cid) };
}

/** Attack: d20 + bonus vs AC; natural 20 doubles damage dice and injures (GDD). */
function attack(
  tx: Tx,
  attacker: { name: string; characterId: string | null },
  target: Combatant,
  weapon: { name: string; attackBonus: number; damage: { count: number; sides: number; bonus: number } },
  advantage: Advantage,
) {
  const dice = rollMany(tx.dice, d20Count(advantage), 20);
  const natural = keptD20(dice, advantage);
  const ac = acOf(tx.s, target);
  const result = resolveAttack({ natural, attackBonus: weapon.attackBonus, targetAc: ac });
  let damage = 0;
  let damageDice: number[] = [];
  if (result.hit) {
    damageDice = rollMany(tx.dice, weapon.damage.count * (result.critical ? 2 : 1), weapon.damage.sides);
    damage = damageTotal(damageDice, weapon.damage.bonus);
  }
  tx.push(['rollResults'], {
    id: tx.id('rr'), requestId: null, characterId: attacker.characterId ?? target.characterId ?? '', characterName: attacker.name,
    label: weapon.name ? `Attack: ${weapon.name} → ${target.name}` : `Attack → ${target.name}`, dice, natural, modifier: weapon.attackBonus, total: result.total, dc: ac,
    mode: 'attack', outcome: result.critical ? 'exceptional' : result.hit ? 'success' : 'failure', playerEntered: false,
    secret: false, visibleTo: [], cost: result.hit ? `${damage} damage` : '', costResolved: true, at: tx.now,
  });
  tx.trim(['rollResults'], 80);

  const what = result.critical ? 'CRITICAL hit' : result.hit ? 'hit' : 'miss';
  tx.log(
    `${attacker.name} attacks ${target.name}${weapon.name ? ` with ${weapon.name}` : ''}: ${result.total} vs AC ${ac} — ${what}${result.hit ? ` for ${damage} damage` : ''}.`,
    { kind: 'public' },
    'combat',
  );
  if (!result.hit) return;

  if (target.characterId) {
    const c = character(tx, target.characterId);
    damageCharacter(tx, c, damage, attacker.name);
    if (result.critical) addInjury(tx, tx.s.characters[c.id]!, 'minor', `Critical wound from ${attacker.name}`);
  } else {
    const hp = Math.max(0, target.hp - damage);
    tx.set([...C, 'combatants', target.id, 'hp'], hp);
    if (result.critical && EXTRAS.injuries) tx.log(`${target.name} is badly wounded by the critical hit.`, { kind: 'public' }, 'combat');
    if (hp === 0) {
      tx.set([...C, 'combatants', target.id, 'defeated'], true);
      tx.log(`${target.name} is defeated.`, { kind: 'public' }, 'combat');
    }
  }
}

/** One greedy step at a time toward a target square, up to `steps` squares. */
export function stepToward(s: GameState, mover: Combatant, goal: Square, steps: number, stopWithin: number): Square {
  let pos = { x: mover.x, y: mover.y };
  const taken = new Set(occupied(s, mover.id).map((q) => `${q.x},${q.y}`));
  for (let i = 0; i < steps && gridDistance(pos, goal) > stopWithin; i++) {
    let best = pos;
    let bestD = gridDistance(pos, goal);
    for (let dx = -1; dx <= 1; dx++) {
      for (let dy = -1; dy <= 1; dy++) {
        const q = { x: pos.x + dx, y: pos.y + dy };
        if (q.x < 0 || q.y < 0 || q.x >= s.combat.grid.width || q.y >= s.combat.grid.height || taken.has(`${q.x},${q.y}`)) continue;
        const d = gridDistance(q, goal);
        if (d < bestD) {
          best = q;
          bestD = d;
        }
      }
    }
    if (best === pos) break;
    pos = best;
  }
  return pos;
}

/** Nearest opponent still standing. */
export function nearestFoe(s: GameState, from: Combatant): Combatant | null {
  const foes = Object.values(s.combat.combatants).filter((c) => c.kind !== from.kind && !isDown(s, c));
  // Enemies prefer targets still on their feet over the dying.
  foes.sort((a, b) => {
    const aUp = a.characterId ? (s.characters[a.characterId]?.hp ?? 0) > 0 : a.hp > 0;
    const bUp = b.characterId ? (s.characters[b.characterId]?.hp ?? 0) > 0 : b.hp > 0;
    return Number(bUp) - Number(aUp) || gridDistance(from, a) - gridDistance(from, b);
  });
  return foes[0] ?? null;
}

export const combatHandlers: HandlerMap = {
  'combat:start': (tx) => {
    if (tx.s.combat.active) fail('A fight is already running.');
    tx.set(C, { active: true, round: 0, turnIndex: 0, order: [], combatants: {}, grid: tx.s.combat.grid });
    tx.set(['scene', 'mode'], 'tactical');
    for (const c of Object.values(tx.s.characters)) {
      if (c.status === 'dead' || c.status === 'consumed' || !c.ownerPlayerId) continue;
      const cb = pcCombatant(tx, c);
      tx.set([...C, 'combatants', cb.id], cb);
    }
    tx.log('Combat begins! Tactical mode.', { kind: 'public' }, 'combat');
  },

  'combat:addEnemy': (tx, { enemyKey, count }) => {
    if (!tx.s.combat.active) fail('Start a fight first.');
    const t = ENEMIES.find((e) => e.key === enemyKey) ?? fail('Unknown enemy.');
    const existing = Object.values(tx.s.combat.combatants).filter((c) => c.enemyKey === enemyKey).length;
    for (let i = 0; i < count; i++) {
      const sq = freeSquare(tx.s, tx.s.combat.grid.width - 2);
      const cb: Combatant = {
        id: tx.id('cb'), kind: 'enemy', characterId: null, enemyKey, name: `${t.name} ${existing + i + 1}`, hp: t.hp, hpMax: t.hp,
        ac: t.ac, attackBonus: t.attackBonus, initiative: 0, x: sq.x, y: sq.y, conditions: [],
        movedSquares: 0, actionUsed: false, minorUsed: false, reactionUsed: false, defeated: false,
      };
      tx.set([...C, 'combatants', cb.id], cb);
      if (tx.s.combat.round > 0) {
        // Joining a fight already under way: roll initiative and slot into the order.
        const current = tx.s.combat.order[tx.s.combat.turnIndex];
        tx.set([...C, 'combatants', cb.id, 'initiative'], rollInitiativeFor(tx, cb));
        const order = sortOrder(tx.s);
        tx.set([...C, 'order'], order);
        tx.set([...C, 'turnIndex'], Math.max(0, order.indexOf(current!)));
      }
    }
    tx.log(`${count > 1 ? `${count} × ` : ''}${t.name} enter${count > 1 ? '' : 's'} the fight.`, { kind: 'public' }, 'combat');
  },

  'combat:rollInitiative': (tx) => {
    if (!tx.s.combat.active) fail('Start a fight first.');
    const all = Object.values(tx.s.combat.combatants);
    if (all.length === 0) fail('No one is in the fight yet.');
    for (const cb of all) tx.set([...C, 'combatants', cb.id, 'initiative'], rollInitiativeFor(tx, cb));
    const order = sortOrder(tx.s);
    tx.set([...C, 'order'], order);
    tx.set([...C, 'round'], 1);
    tx.set([...C, 'turnIndex'], 0);
    const list = order.map((id) => `${tx.s.combat.combatants[id]!.name} ${tx.s.combat.combatants[id]!.initiative}`).join(', ');
    tx.log(`Initiative: ${list}.`, { kind: 'public' }, 'combat');
    // Skip anyone already down at the top of the order.
    if (isDown(tx.s, currentCombatant(tx.s)!)) advanceTurn(tx);
    else startTurn(tx);
  },

  'combat:place': (tx, { combatantId, x, y }) => {
    const cb = combatant(tx, combatantId);
    const { width, height } = tx.s.combat.grid;
    if (x >= width || y >= height) fail('Off the grid.');
    if (occupied(tx.s, cb.id).some((q) => q.x === x && q.y === y)) fail('That square is taken.');
    tx.set([...C, 'combatants', cb.id, 'x'], x);
    tx.set([...C, 'combatants', cb.id, 'y'], y);
    tx.summary = `DM moved ${cb.name}`;
  },

  'combat:move': (tx, { x, y }) => {
    const { cb, c } = myTurn(tx);
    if (c.status !== 'active') fail(`${c.name} can't move while ${c.status}.`);
    const { width, height } = tx.s.combat.grid;
    if (x >= width || y >= height) fail('Off the grid.');
    if (occupied(tx.s, cb.id).some((q) => q.x === x && q.y === y)) fail('That square is taken.');
    const speed = deriveSheet(c).speed;
    const dist = gridDistance(cb, { x, y });
    if (cb.movedSquares + dist > speed) fail(`Too far: you have ${speed - cb.movedSquares} squares of movement left.`);
    tx.set([...C, 'combatants', cb.id, 'x'], x);
    tx.set([...C, 'combatants', cb.id, 'y'], y);
    tx.set([...C, 'combatants', cb.id, 'movedSquares'], cb.movedSquares + dist);
    tx.summary = `${c.name} moves`;
  },

  'combat:attack': (tx, { targetId, inventoryLineId }) => {
    const { cb, c } = myTurn(tx);
    if (c.status !== 'active') fail(`${c.name} can't attack while ${c.status}.`);
    if (cb.actionUsed) fail('You have already used your Action this turn.');
    const target = combatant(tx, targetId);
    if (isDown(tx.s, target)) fail(`${target.name} is already down.`);
    if (target.characterId) {
      const t = tx.s.characters[target.characterId]!;
      if (t.ownerPlayerId && t.ownerPlayerId !== tx.playerId && tx.s.charter.pvp === 'off') {
        fail("Player-vs-player is Off in this table's charter.");
      }
    }
    const weapon = weaponOptions(c).find((w) => w.lineId === inventoryLineId) ?? fail('Ready that weapon first.');
    if (gridDistance(cb, target) > weapon.range) fail(`${target.name} is out of reach (${weapon.range} square${weapon.range > 1 ? 's' : ''}).`);
    const advantage = combineAdvantage([exhaustionState(EXTRAS.exhaustion ? c.exhaustion : 0).attackSaveDisadvantage ? 'disadvantage' : 'none']);
    tx.set([...C, 'combatants', cb.id, 'actionUsed'], true);
    attack(tx, { name: c.name, characterId: c.id }, target, weapon, advantage);
  },

  'combat:minor': (tx, { what }) => {
    const { cb, c } = myTurn(tx);
    if (cb.minorUsed) fail('You have already used your Minor action.');
    tx.set([...C, 'combatants', cb.id, 'minorUsed'], true);
    // The player says what it was (draw a weapon, drink a potion…) so the DM can follow.
    tx.log(what ? `${c.name} uses a Minor action: ${what}.` : `${c.name} uses a Minor action.`, { kind: 'public' }, 'combat');
  },

  'combat:endTurn': (tx) => {
    myTurn(tx);
    advanceTurn(tx);
  },

  'combat:nextTurn': (tx) => {
    if (!currentCombatant(tx.s)) fail('Roll initiative first.');
    advanceTurn(tx);
  },

  'combat:enemyAttack': (tx, { combatantId, targetId }) => {
    const e = combatant(tx, combatantId);
    if (e.kind !== 'enemy' || e.defeated) fail('Pick an enemy that is still standing.');
    const t = ENEMIES.find((x) => x.key === e.enemyKey) ?? fail('Unknown enemy.');
    const target = combatant(tx, targetId);
    tx.set([...C, 'combatants', e.id, 'actionUsed'], true);
    attack(tx, { name: e.name, characterId: null }, target, { name: '', attackBonus: t.attackBonus, damage: t.damage }, 'none');
  },

  'combat:enemyAuto': (tx, { combatantId }) => {
    const e = combatant(tx, combatantId);
    if (e.kind !== 'enemy' || isDown(tx.s, e)) fail('Pick an enemy that is still standing.');
    const t = ENEMIES.find((x) => x.key === e.enemyKey) ?? fail('Unknown enemy.');
    const foe = nearestFoe(tx.s, e);
    if (foe) {
      const to = stepToward(tx.s, e, foe, t.speed ?? BASE_SPEED, 1);
      if (to.x !== e.x || to.y !== e.y) {
        tx.set([...C, 'combatants', e.id, 'x'], to.x);
        tx.set([...C, 'combatants', e.id, 'y'], to.y);
      }
      if (gridDistance(to, foe) <= 1) {
        attack(tx, { name: e.name, characterId: null }, tx.s.combat.combatants[foe.id]!, { name: '', attackBonus: t.attackBonus, damage: t.damage }, 'none');
      } else {
        tx.log(`${e.name} closes in.`, { kind: 'public' }, 'combat');
      }
    }
    if (currentCombatant(tx.s)?.id === e.id) advanceTurn(tx);
  },

  'combat:damage': (tx, { combatantId, amount }) => {
    const cb = combatant(tx, combatantId);
    if (cb.characterId) {
      const c = character(tx, cb.characterId);
      if (amount > 0) damageCharacter(tx, c, amount, 'harm');
      else healCharacter(tx, c, -amount);
    } else {
      const hp = Math.max(0, Math.min(cb.hpMax, cb.hp - amount));
      tx.set([...C, 'combatants', cb.id, 'hp'], hp);
      tx.set([...C, 'combatants', cb.id, 'defeated'], hp === 0);
    }
    tx.log(`DM override: ${cb.name} ${amount > 0 ? `takes ${amount} damage` : `heals ${-amount}`}.`, { kind: 'dm' }, 'system');
  },

  'combat:condition': (tx, { combatantId, key, rounds, add }) => {
    const cb = combatant(tx, combatantId);
    const info = CONDITIONS[key] ?? fail('Unknown condition.');
    const rest = cb.conditions.filter((c) => c.key !== key);
    tx.set([...C, 'combatants', cb.id, 'conditions'], add ? [...rest, { key, rounds }] : rest);
    tx.log(
      add ? `${cb.name} is ${info.name.toLowerCase()}${rounds ? ` (${rounds} rounds)` : ''}.` : `${cb.name} is no longer ${info.name.toLowerCase()}.`,
      { kind: 'public' },
      'combat',
    );
  },

  'combat:remove': (tx, { combatantId }) => {
    const cb = combatant(tx, combatantId);
    const current = tx.s.combat.order[tx.s.combat.turnIndex];
    tx.delete([...C, 'combatants', cb.id]);
    const order = tx.s.combat.order.filter((id) => id !== cb.id);
    tx.set([...C, 'order'], order);
    const idx = current === cb.id ? Math.min(tx.s.combat.turnIndex, order.length - 1) : order.indexOf(current!);
    tx.set([...C, 'turnIndex'], Math.max(0, idx));
    tx.log(`${cb.name} leaves the fight.`, { kind: 'public' }, 'combat');
  },

  'combat:end': (tx) => {
    tx.set(C, { active: false, round: 0, turnIndex: 0, order: [], combatants: {}, grid: tx.s.combat.grid });
    tx.set(['scene', 'mode'], 'narrative');
    tx.log('The fight is over. Narrative mode.', { kind: 'public' }, 'combat');
  },

  'scene:mode': (tx, { mode }) => {
    // Switching modes keeps everything: tokens stay where they were.
    tx.set(['scene', 'mode'], mode);
    tx.log(mode === 'tactical' ? 'The scene switches to tactical mode.' : 'The scene switches to narrative mode.', { kind: 'public' }, 'system');
  },
};
