// Rolls, actions, harm and healing, rest, inventory, XP and the world.

import { ATTRIBUTES, CLASSES, EXTRAS, ITEMS, SKILLS, abilityAvailable, type AttributeKey } from '@ur/shared/content';
import {
  OUTCOME_LABEL,
  REST_MINUTES,
  applyDeathSave,
  attributeModifier,
  checkLabel,
  combineAdvantage,
  d20Count,
  exhaustionState,
  focusMax,
  formatDate,
  hpMax,
  isSuccess,
  levelForXp,
  longRest,
  overcastExhaustion,
  resolveCheck,
  shortRestHealing,
  skillModifier,
  type Advantage,
} from '@ur/shared/rules';
import type { Character, RollRequest, RollResult, Visibility } from '@ur/shared/types';
import { rollMany } from '../dice.ts';
import {
  addInjury,
  changeCorruption,
  changeExhaustion,
  character,
  damageCharacter,
  healCharacter,
  myCharacter,
  ownerOnly,
} from '../helpers.ts';
import { fail, type Tx } from '../tx.ts';
import type { HandlerMap } from './types.ts';

const MAX_RESULTS_KEPT = 80;

/** Who sees a roll: everyone, or (secret) only the DM and the roller. */
function rollVisibility(c: Character, secret: boolean): Visibility {
  return secret ? ownerOnly(c) : { kind: 'public' };
}

/** Create a roll request for one character. Exported for combat (death saves). */
export function createRollRequest(
  tx: Tx,
  c: Character,
  r: Omit<RollRequest, 'id' | 'characterId' | 'createdAt' | 'label'> & { label?: string },
): RollRequest {
  const req: RollRequest = {
    id: tx.id('r'),
    characterId: c.id,
    createdAt: tx.now,
    label: r.label ?? checkLabel(r.kind, r.key),
    ...r,
  };
  tx.set(['rollRequests', req.id], req);
  // The reason stays with the DM: a secret request never says why.
  tx.log(`The DM asks ${c.name} for a ${req.label}.`, rollVisibility(c, req.secret), 'roll');
  return req;
}

/** Simple game: every check is pass or fail, so a risky check is treated as routine. */
function checkMode<M extends string>(mode: M): M | 'routine' {
  return mode === 'risky' && !EXTRAS.gradedResults ? 'routine' : mode;
}

function physicalDiceOn(tx: Tx): boolean {
  return EXTRAS.physicalDice && tx.s.charter.physicalDice;
}

/** Work out the modifier and advantage for a requested roll. */
function rollSetup(c: Character, req: RollRequest): { modifier: number; advantage: Advantage } {
  const ex = exhaustionState(EXTRAS.exhaustion ? c.exhaustion : 0);
  const extra: Advantage[] = [];
  let modifier = 0;
  if (req.kind === 'skill') {
    modifier = skillModifier(c, req.key);
    if (ex.checkDisadvantage) extra.push('disadvantage');
  } else if (req.kind === 'attribute' || req.kind === 'initiative') {
    modifier = attributeModifier(c.attributes[req.key as AttributeKey] ?? 10);
    if (ex.checkDisadvantage) extra.push('disadvantage');
  } else if (req.kind === 'save') {
    modifier = attributeModifier(c.attributes[req.key as AttributeKey] ?? 10);
    if (ex.attackSaveDisadvantage) extra.push('disadvantage');
  }
  return { modifier, advantage: combineAdvantage([req.advantage, ...extra]) };
}

function pushResult(tx: Tx, result: RollResult) {
  tx.push(['rollResults'], result);
  tx.trim(['rollResults'], MAX_RESULTS_KEPT);
}

/** Resolve a roll request with server dice (or a player-entered number when physical dice are on). */
export function performRoll(tx: Tx, req: RollRequest, entered?: number) {
  const c = character(tx, req.characterId);
  const playerEntered = entered !== undefined && physicalDiceOn(tx) && !c.isBot;
  tx.delete(['rollRequests', req.id]);

  if (req.kind === 'death') {
    const d20 = playerEntered ? entered! : tx.dice.roll(20);
    const { saves, outcome } = applyDeathSave(c.deathSaves, d20);
    tx.set(['characters', c.id, 'deathSaves'], saves);
    const text = d20 >= 10 ? 'success' : 'failure';
    pushResult(tx, {
      id: tx.id('rr'), requestId: req.id, characterId: c.id, characterName: c.name, label: 'Death save',
      dice: [d20], natural: d20, modifier: 0, total: d20, dc: 10, mode: 'death', outcome: d20 >= 10 ? 'success' : 'failure',
      playerEntered, secret: false, visibleTo: [], cost: '', costResolved: true, at: tx.now,
    });
    tx.log(`${c.name} makes a death save: ${d20} (${text}). ${saves.successes} successes, ${saves.failures} failures.`, { kind: 'public' }, 'roll');
    if (outcome === 'stable') {
      tx.set(['characters', c.id, 'status'], 'stable');
      tx.log(`${c.name} is stable.`);
    } else if (outcome === 'dead') {
      tx.set(['characters', c.id, 'status'], 'dead');
      tx.log(`${c.name} is dead.`);
    }
    return;
  }

  const { modifier, advantage } = rollSetup(c, req);
  const dice = playerEntered ? [entered!] : rollMany(tx.dice, d20Count(advantage), 20);
  const usedAdvantage = playerEntered ? 'none' : advantage;
  const check = resolveCheck({ dice, advantage: usedAdvantage, modifier, dc: req.dc, mode: req.mode });

  const result: RollResult = {
    id: tx.id('rr'),
    requestId: req.id,
    characterId: c.id,
    characterName: c.name,
    label: req.label,
    dice,
    natural: check.natural,
    modifier,
    total: check.total,
    dc: req.dc,
    mode: req.mode,
    outcome: check.outcome,
    playerEntered,
    secret: req.secret,
    visibleTo: c.ownerPlayerId ? [c.ownerPlayerId] : [],
    cost: '',
    costResolved: !(check.outcome === 'cost' || check.outcome === 'consequence'),
    at: tx.now,
  };
  pushResult(tx, result);
  const adv = usedAdvantage === 'none' ? '' : ` with ${usedAdvantage}`;
  tx.log(
    `${c.name} rolls ${req.label}${adv}: ${check.total} vs DC ${req.dc} — ${OUTCOME_LABEL[check.outcome]}.`,
    rollVisibility(c, req.secret),
    'roll',
  );

  // Practice: an untrained skill used on a risky check earns a mark, once per skill per session.
  if (EXTRAS.practice && req.kind === 'skill' && req.mode === 'risky' && !c.skills.includes(req.key) && !c.markedThisSession.includes(req.key)) {
    tx.set(['characters', c.id, 'practiceMarks', req.key], (c.practiceMarks[req.key] ?? 0) + 1);
    tx.push(['characters', c.id, 'markedThisSession'], req.key);
    tx.log(`${c.name} earns a practice mark in ${SKILLS[req.key]?.name ?? req.key}.`, ownerOnly(c));
  }

  if (req.actionId && tx.s.actions[req.actionId]) {
    tx.set(['actions', req.actionId, 'status'], 'resolved');
    tx.set(['actions', req.actionId, 'dmNote'], OUTCOME_LABEL[check.outcome]);
  }
  return result;
}

/** Spend Focus (or Corruption for forbidden abilities) when the DM accepts an ability use. */
function payForAbility(tx: Tx, c: Character, kind: string) {
  if (!kind.startsWith('ability:')) return;
  const ability = CLASSES[c.classKey]?.abilities.find((a) => a.key === kind.slice(8));
  if (!ability) return;
  if (ability.corruptionCost) {
    changeCorruption(tx, c, ability.corruptionCost);
    tx.log(`Forbidden magic draws attention. DM: tick a nearby spirit's or faction's clock, or roll for something arriving.`, { kind: 'dm' });
  }
  if (EXTRAS.focus && ability.focusCost > 0) {
    const pay = Math.min(c.focus, ability.focusCost);
    tx.set(['characters', c.id, 'focus'], c.focus - pay);
    const exhaustion = overcastExhaustion(ability.focusCost, pay);
    if (exhaustion > 0) {
      tx.log(`${c.name} overcasts ${ability.name}.`, ownerOnly(c));
      changeExhaustion(tx, c, exhaustion);
    }
    if (ability.focusCost >= 4) {
      tx.log(`A powerful working draws attention. DM: tick a nearby spirit's or faction's clock, or roll for something arriving.`, { kind: 'dm' });
    }
  }
}

function setLevel(tx: Tx, c: Character, level: number) {
  const cls = CLASSES[c.classKey];
  const lv = Math.max(1, Math.min(12, level));
  tx.set(['characters', c.id, 'level'], lv);
  if (!cls) return;
  const newMax = hpMax(cls.hitDie, c.attributes.dum, lv);
  tx.set(['characters', c.id, 'hp'], Math.max(0, c.hp + (newMax - c.hpMax)));
  tx.set(['characters', c.id, 'hpMax'], newMax);
  if (cls.focusAttribute) {
    const f = focusMax(lv, c.attributes[cls.focusAttribute]);
    tx.set(['characters', c.id, 'focus'], Math.max(0, c.focus + (f - c.focusMax)));
    tx.set(['characters', c.id, 'focusMax'], f);
  }
}

export const playHandlers: HandlerMap = {
  // ---- Rolls ------------------------------------------------------------
  'roll:request': (tx, input) => {
    if (input.kind === 'skill' && !SKILLS[input.key]) fail('Unknown skill.');
    if (input.kind !== 'skill' && !ATTRIBUTES[input.key as AttributeKey]) fail('Unknown attribute.');
    for (const id of input.characterIds) {
      const c = character(tx, id);
      createRollRequest(tx, c, {
        kind: input.kind, key: input.key, dc: input.dc, mode: checkMode(input.mode), advantage: input.advantage,
        secret: input.secret, reason: input.reason, actionId: null,
      });
    }
  },

  'roll:cancel': (tx, { requestId }) => {
    if (!tx.s.rollRequests[requestId]) fail('That roll is no longer pending.');
    tx.delete(['rollRequests', requestId]);
    tx.summary = 'Roll request cancelled';
    tx.visibility = { kind: 'dm' };
  },

  'roll:perform': (tx, { requestId, entered }) => {
    const req = tx.s.rollRequests[requestId] ?? fail('That roll is no longer pending.');
    const c = character(tx, req.characterId);
    if (tx.playerId && c.ownerPlayerId !== tx.playerId) fail('That roll is not yours.');
    if (entered !== undefined && !physicalDiceOn(tx)) fail('Physical dice are not allowed in this campaign.');
    performRoll(tx, req, entered);
  },

  'roll:humanReroll': (tx, { resultId }) => {
    const c = myCharacter(tx);
    const idx = tx.s.rollResults.findIndex((r) => r.id === resultId);
    const old = tx.s.rollResults[idx] ?? fail('That roll is gone.');
    if (old.characterId !== c.id) fail('That roll is not yours.');
    if (c.ancestry !== 'human') fail('Only humans have this reroll.');
    if (c.humanRerollUsed) fail('Already used since your last long rest.');
    if (!old.outcome || isSuccess(old.outcome) || old.dc === null || (old.mode !== 'routine' && old.mode !== 'risky')) {
      fail('You can only reroll a failed check.');
    }
    const natural = tx.dice.roll(20);
    const check = resolveCheck({ dice: [natural], advantage: 'none', modifier: old.modifier, dc: old.dc, mode: old.mode });
    tx.set(['characters', c.id, 'humanRerollUsed'], true);
    pushResult(tx, {
      ...old, id: tx.id('rr'), label: `${old.label} (reroll)`, dice: [natural], natural, total: check.total,
      outcome: check.outcome, costResolved: !(check.outcome === 'cost' || check.outcome === 'consequence'), cost: '', at: tx.now,
    });
    tx.set(['rollResults', tx.s.rollResults.findIndex((r) => r.id === old.id), 'costResolved'], true);
    tx.log(`${c.name} rerolls ${old.label}: ${check.total} — ${OUTCOME_LABEL[check.outcome]}.`, rollVisibility(c, old.secret), 'roll');
  },

  'roll:setCost': (tx, { resultId, cost, effect }) => {
    const idx = tx.s.rollResults.findIndex((r) => r.id === resultId);
    const r = tx.s.rollResults[idx] ?? fail('That roll is gone.');
    const c = character(tx, r.characterId);
    tx.set(['rollResults', idx, 'cost'], cost);
    tx.set(['rollResults', idx, 'costResolved'], true);
    if (cost) tx.log(`${r.outcome === 'cost' ? 'The cost' : 'The consequence'} for ${c.name}: ${cost}.`, rollVisibility(c, r.secret));
    if (effect === 'injury') addInjury(tx, c, 'minor', cost || 'Hurt');
    if (effect === 'exhaustion') changeExhaustion(tx, c, 1);
    if (effect === 'corruption') changeCorruption(tx, c, 1);
  },

  // ---- Actions ----------------------------------------------------------
  'action:submit': (tx, input) => {
    const pid = tx.playerId!;
    const c = myCharacter(tx);
    if (c.status === 'dead' || c.status === 'consumed') fail(`${c.name} can no longer act.`);
    if (input.secret && !(EXTRAS.secretsAndVeils && tx.s.charter.secretActions)) fail('Secret actions are switched off in the table charter.');
    if (input.kind.startsWith('ability:')) {
      const ability = CLASSES[c.classKey]?.abilities.find((a) => a.key === input.kind.slice(8));
      if (!ability || !abilityAvailable(ability)) fail('Your class does not have that ability.');
    }
    if (input.targetCharacterId) {
      const target = character(tx, input.targetCharacterId);
      // GDD Decision 43: with PvP Off, players can't act against each other's characters.
      const targetsAnotherPlayer = target.ownerPlayerId && target.ownerPlayerId !== pid;
      if (targetsAnotherPlayer && tx.s.charter.pvp === 'off') {
        fail("Player-vs-player is Off in this table's charter, so you can't target another player's character.");
      }
    }
    const action = {
      id: tx.id('a'), playerId: pid, characterId: c.id, kind: input.kind, text: input.text, secret: input.secret,
      targetCharacterId: input.targetCharacterId, status: 'pending' as const, dmNote: '', createdAt: tx.now,
    };
    tx.set(['actions', action.id], action);
    const label = input.kind.startsWith('ability:')
      ? CLASSES[c.classKey]!.abilities.find((a) => a.key === input.kind.slice(8))!.name
      : input.kind === 'freeform' ? '' : input.kind;
    const said = `${c.name}${label ? ` (${label})` : ''}: “${input.text || label}”`;
    tx.log(said, input.secret ? { kind: 'players', playerIds: [pid] } : { kind: 'public' }, 'event');
    return { actionId: action.id };
  },

  'action:approve': (tx, { actionId, key, kind, dc, mode, advantage }) => {
    const a = tx.s.actions[actionId] ?? fail('No such action.');
    if (a.status !== 'pending') fail('That action was already handled.');
    if (kind === 'skill' && !SKILLS[key]) fail('Unknown skill.');
    if (kind === 'attribute' && !ATTRIBUTES[key as AttributeKey]) fail('Unknown attribute.');
    const c = character(tx, a.characterId);
    payForAbility(tx, c, a.kind);
    tx.set(['actions', actionId, 'status'], 'awaiting-roll');
    createRollRequest(tx, c, { kind, key, dc, mode: checkMode(mode), advantage, secret: a.secret, reason: a.text, actionId });
  },

  'action:resolveNoRoll': (tx, { actionId, outcome }) => {
    const a = tx.s.actions[actionId] ?? fail('No such action.');
    const c = character(tx, a.characterId);
    payForAbility(tx, c, a.kind);
    tx.set(['actions', actionId, 'status'], 'resolved');
    tx.set(['actions', actionId, 'dmNote'], outcome);
    tx.log(outcome ? `${c.name}: ${outcome}` : `The DM accepts ${c.name}'s action.`, a.secret ? ownerOnly(c) : { kind: 'public' });
  },

  'action:reject': (tx, { actionId, reason }) => {
    const a = tx.s.actions[actionId] ?? fail('No such action.');
    const c = character(tx, a.characterId);
    tx.set(['actions', actionId, 'status'], 'rejected');
    tx.set(['actions', actionId, 'dmNote'], reason);
    tx.log(`The DM turns down ${c.name}'s action${reason ? `: ${reason}` : '.'}`, ownerOnly(c));
  },

  // ---- Character tracks (DM) --------------------------------------------
  'character:adjust': (tx, { characterId, field, delta }) => {
    const c = character(tx, characterId);
    const base = ['characters', c.id];
    switch (field) {
      case 'hp':
        if (delta < 0) damageCharacter(tx, c, -delta, 'harm');
        else healCharacter(tx, c, delta);
        break;
      case 'focus':
        tx.set([...base, 'focus'], Math.max(0, Math.min(c.focusMax, c.focus + delta)));
        break;
      case 'exhaustion':
        changeExhaustion(tx, c, delta);
        break;
      case 'corruption':
        changeCorruption(tx, c, delta);
        break;
      case 'xp': {
        const xp = Math.max(0, c.xp + delta);
        tx.set([...base, 'xp'], xp);
        if (levelForXp(xp) > c.level) tx.log(`${c.name} has enough XP to reach level ${levelForXp(xp)}.`, ownerOnly(c));
        break;
      }
      case 'level':
        setLevel(tx, c, c.level + delta);
        tx.log(`${c.name} is now level ${c.level}.`, { kind: 'public' });
        break;
      case 'copper':
      case 'silver':
      case 'gold':
        tx.set([...base, 'coins', field], Math.max(0, c.coins[field] + delta));
        break;
    }
    // Every DM change is recorded as an override in the log (CLAUDE.md rule 6).
    tx.log(`DM override: ${c.name} ${field} ${delta >= 0 ? '+' : ''}${delta}.`, { kind: 'dm' }, 'system');
  },

  'character:set': (tx, { characterId, field, value }) => {
    const c = character(tx, characterId);
    if (field === 'name' || field === 'status') {
      if (typeof value !== 'string') fail('Expected text.');
      if (field === 'status' && !['active', 'dying', 'stable', 'dead', 'consumed'].includes(value)) fail('Unknown status.');
      tx.set(['characters', c.id, field], value);
    } else {
      if (typeof value !== 'number') fail('Expected a number.');
      if (field === 'level') setLevel(tx, c, value);
      else tx.set(['characters', c.id, field], value);
    }
    tx.log(`DM override: ${c.name}'s ${field} set to ${value}.`, { kind: 'dm' }, 'system');
  },

  'character:injury': (tx, { characterId, severity, text }) => {
    addInjury(tx, character(tx, characterId), severity, text || 'Injury');
  },

  'character:healInjury': (tx, { characterId, injuryId }) => {
    const c = character(tx, characterId);
    const i = c.injuries.findIndex((inj) => inj.id === injuryId);
    if (i < 0) fail('No such injury.');
    const inj = c.injuries[i]!;
    tx.delete(['characters', c.id, 'injuries', i]);
    tx.log(`${c.name}'s injury heals: ${inj.text}.`, ownerOnly(c));
  },

  'character:giveItem': (tx, { characterId, itemKey, name, quantity }) => {
    const c = character(tx, characterId);
    const item = itemKey ? (ITEMS[itemKey] ?? fail('Unknown item.')) : null;
    const existing = item && item.stack > 1 ? c.inventory.findIndex((l) => l.itemKey === itemKey) : -1;
    if (existing >= 0) {
      tx.set(['characters', c.id, 'inventory', existing, 'quantity'], c.inventory[existing]!.quantity + quantity);
    } else {
      tx.push(['characters', c.id, 'inventory'], { id: tx.id('i'), itemKey, name: item?.name ?? name, quantity, equipped: false });
    }
    tx.log(`${c.name} receives ${quantity > 1 ? `${quantity} × ` : ''}${item?.name ?? name}.`, ownerOnly(c));
  },

  'character:skill': (tx, { characterId, skill, proficient }) => {
    const c = character(tx, characterId);
    if (!SKILLS[skill]) fail('Unknown skill.');
    const has = c.skills.includes(skill);
    if (proficient && !has) tx.push(['characters', c.id, 'skills'], skill);
    if (!proficient && has) tx.delete(['characters', c.id, 'skills', c.skills.indexOf(skill)]);
    tx.log(`${c.name} ${proficient ? 'gains' : 'loses'} proficiency in ${SKILLS[skill]!.name}.`, ownerOnly(c));
  },

  'xp:award': (tx, { characterIds, amount, reason }) => {
    for (const id of characterIds) {
      const c = character(tx, id);
      tx.set(['characters', c.id, 'xp'], c.xp + amount);
      if (levelForXp(c.xp) > c.level) tx.log(`${c.name} has enough XP to reach level ${levelForXp(c.xp)}.`, ownerOnly(c));
    }
    const names = characterIds.map((id) => tx.s.characters[id]!.name).join(', ');
    tx.log(`${names} gain ${amount} XP${reason ? ` for ${reason}` : ''}.`);
  },

  // ---- Rest -------------------------------------------------------------
  'rest:short': (tx, { characterIds }) => {
    for (const id of characterIds) {
      const c = character(tx, id);
      if (c.status !== 'active') continue;
      const hitDie = CLASSES[c.classKey]?.hitDie ?? 8;
      const dum = attributeModifier(c.attributes.dum);
      // Spend recovery dice one at a time until healed or out of dice.
      const rolls: number[] = [];
      let hp = c.hp;
      let spent = c.recoveryDiceSpent;
      while (hp < c.hpMax && spent < c.level) {
        const r = tx.dice.roll(hitDie);
        rolls.push(r);
        hp = Math.min(c.hpMax, hp + Math.max(1, r + dum));
        spent++;
      }
      if (rolls.length === 0) continue;
      tx.set(['characters', c.id, 'recoveryDiceSpent'], spent);
      healCharacter(tx, c, shortRestHealing(rolls, dum));
      tx.log(`${c.name} spends ${rolls.length} recovery ${rolls.length === 1 ? 'die' : 'dice'} and rests.`, ownerOnly(c));
    }
    tx.set(['gameMinutes'], tx.s.gameMinutes + REST_MINUTES.short);
    tx.log(EXTRAS.calendar ? `A short rest. It is now ${formatDate(tx.s.gameMinutes)}.` : 'A short rest.');
  },

  'rest:long': (tx, { characterIds, safe }) => {
    for (const id of characterIds) {
      const c = character(tx, id);
      if (c.status === 'dead' || c.status === 'consumed') continue;
      const r = longRest({
        hp: c.hp, hpMax: c.hpMax, focusMax: c.focusMax, recoveryDiceMax: c.level,
        recoveryDiceSpent: c.recoveryDiceSpent, exhaustion: c.exhaustion,
      });
      if (c.status === 'active' || c.status === 'stable') {
        if (c.status === 'stable') healCharacter(tx, c, 1);
        tx.set(['characters', c.id, 'hp'], r.hp);
      }
      tx.set(['characters', c.id, 'focus'], r.focus);
      tx.set(['characters', c.id, 'recoveryDiceSpent'], r.recoveryDiceSpent);
      if (r.exhaustion !== c.exhaustion) changeExhaustion(tx, c, r.exhaustion - c.exhaustion);
      tx.set(['characters', c.id, 'humanRerollUsed'], false);
      // Three practice marks become proficiency at the next long rest.
      if (EXTRAS.practice) for (const [skill, marks] of Object.entries(c.practiceMarks)) {
        if (marks >= 3 && !c.skills.includes(skill)) {
          tx.push(['characters', c.id, 'skills'], skill);
          tx.set(['characters', c.id, 'practiceMarks', skill], 0);
          tx.log(`${c.name}'s practice pays off: proficient in ${SKILLS[skill]?.name ?? skill}.`, ownerOnly(c));
        }
      }
    }
    tx.set(['gameMinutes'], tx.s.gameMinutes + REST_MINUTES.long);
    tx.log(EXTRAS.calendar ? `A long rest. It is now ${formatDate(tx.s.gameMinutes)}.${EXTRAS.injuries ? ' Injuries are not healed by rest alone.' : ''}` : 'A long rest.');
    if (!safe) tx.log('Unsafe camp: the DM may interrupt the rest (chance set by the danger of the place).', { kind: 'dm' });
  },

  // ---- Inventory --------------------------------------------------------
  'inventory:equip': (tx, { lineId, equipped }) => {
    const c = myCharacter(tx);
    const idx = c.inventory.findIndex((l) => l.id === lineId);
    const line = c.inventory[idx] ?? fail('No such item.');
    const kind = line.itemKey ? ITEMS[line.itemKey]?.kind : undefined;
    if (equipped) {
      const others = c.inventory.filter((l) => l.equipped && l.id !== lineId);
      const kindOf = (l: { itemKey: string | null }) => (l.itemKey ? ITEMS[l.itemKey]?.kind : undefined);
      // GDD: equipped armour, two readied weapons and one focus or charm.
      if (kind === 'weapon' && others.filter((l) => kindOf(l) === 'weapon').length >= 2) fail('You can ready two weapons. Unequip one first.');
      if (kind === 'armour' && others.some((l) => kindOf(l) === 'armour')) fail('You are already wearing armour.');
      if (kind === 'shield' && others.some((l) => kindOf(l) === 'shield')) fail('You already carry a shield.');
    }
    tx.set(['characters', c.id, 'inventory', idx, 'equipped'], equipped);
    tx.summary = `${c.name} ${equipped ? 'readies' : 'stows'} ${line.name}`;
    tx.visibility = ownerOnly(c);
  },

  'inventory:drop': (tx, { lineId }) => {
    const c = myCharacter(tx);
    const idx = c.inventory.findIndex((l) => l.id === lineId);
    const line = c.inventory[idx] ?? fail('No such item.');
    tx.delete(['characters', c.id, 'inventory', idx]);
    tx.log(`${c.name} drops ${line.name}.`, ownerOnly(c));
  },

  // ---- World ------------------------------------------------------------
  'scene:update': (tx, { title, narration, dmNotes }) => {
    const changed = narration !== tx.s.scene.narration || title !== tx.s.scene.title;
    tx.set(['scene', 'title'], title);
    tx.set(['scene', 'narration'], narration);
    tx.set(['scene', 'dmNotes'], dmNotes);
    if (changed) tx.log(`Scene: ${title}${narration ? ` — ${narration}` : ''}`, { kind: 'public' }, 'narration');
    else {
      tx.summary = 'DM notes updated';
      tx.visibility = { kind: 'dm' };
    }
  },

  narrate: (tx, { text, secretTo }) => {
    if (secretTo.length === 0) return tx.log(text, { kind: 'public' }, 'narration');
    for (const id of secretTo) if (!tx.s.players[id]) fail('No such player.');
    // No "(Private)" in the text: the log shows a Private badge from the visibility.
    tx.log(text, { kind: 'players', playerIds: secretTo }, 'narration');
  },

  'quest:add': (tx, { title, text }) => {
    tx.push(['quests'], { id: tx.id('q'), title, text, done: false });
    tx.log(`New quest: ${title}.`);
  },

  'quest:toggle': (tx, { questId }) => {
    const i = tx.s.quests.findIndex((q) => q.id === questId);
    const q = tx.s.quests[i] ?? fail('No such quest.');
    tx.set(['quests', i, 'done'], !q.done);
    tx.log(q.done ? `Quest reopened: ${q.title}.` : `Quest complete: ${q.title}.`);
  },

  'favour:add': (tx, { from, characterId, text }) => {
    const c = characterId ? character(tx, characterId) : null;
    tx.push(['favours'], { id: tx.id('f'), from, characterId, text, called: false });
    tx.log(`${from} owes ${c ? c.name : 'the party'} a favour: ${text}.`);
  },

  'place:reveal': (tx, { placeId, revealed }) => {
    const p = tx.s.places[placeId] ?? fail('No such place.');
    tx.set(['places', placeId, 'revealed'], revealed);
    tx.log(revealed ? `Discovered: ${p.name}.` : `${p.name} is hidden from the party map.`, revealed ? { kind: 'public' } : { kind: 'dm' });
  },

  'place:add': (tx, { name, x, y, description }) => {
    const id = tx.id('pl');
    tx.set(['places', id], { id, name, x, y, description, revealed: false, dmNote: '' });
    tx.log(`New place on the DM map: ${name}.`, { kind: 'dm' });
  },

  'time:advance': (tx, { minutes }) => {
    tx.set(['gameMinutes'], Math.max(0, tx.s.gameMinutes + minutes));
    tx.log(`Time passes. It is now ${formatDate(tx.s.gameMinutes)}.`, { kind: 'public' }, 'system');
  },

  'dm:deathSave': (tx, { characterId }) => {
    const c = character(tx, characterId);
    if (c.status !== 'dying') fail(`${c.name} is not dying.`);
    if (Object.values(tx.s.rollRequests).some((r) => r.characterId === c.id && r.kind === 'death')) fail('A death save is already waiting.');
    createRollRequest(tx, c, { kind: 'death', key: 'death', label: 'Death save', dc: 10, mode: 'routine', advantage: 'none', secret: false, reason: '', actionId: null });
  },
};
