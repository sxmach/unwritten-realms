// Shared steps that several commands use: harm and healing, exhaustion,
// Corruption, building a character. All changes go through the transaction.

import { createHash, randomInt } from 'node:crypto';
import { ANCESTRIES, ATTRIBUTE_KEYS, CLASSES, EXTRAS, ITEMS, ORIGINS, STARTING_COINS } from '@ur/shared/content';
import {
  clampCorruption,
  clampExhaustion,
  effectiveHpMax,
  focusMax,
  hpMax,
  isConsumed,
  marksCrossed,
} from '@ur/shared/rules';
import type { Character, InventoryLine, Visibility } from '@ur/shared/types';
import { fail, type Tx } from './tx.ts';

export function sha256(text: string): string {
  return createHash('sha256').update(text).digest('hex');
}

export function pinHash(characterId: string, pin: string): string {
  return sha256(`pin:${characterId}:${pin}`);
}

export function newPin(): string {
  return String(randomInt(0, 10000)).padStart(4, '0');
}

/** Session codes avoid letters that look alike (0/O, 1/I). */
export function newSessionCode(): string {
  const letters = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  return Array.from({ length: 5 }, () => letters[randomInt(0, letters.length)]).join('');
}

export function character(tx: Tx, id: string): Character {
  return tx.s.characters[id] ?? fail('That character does not exist.');
}

/** The character the acting player controls. */
export function myCharacter(tx: Tx): Character {
  const pid = tx.playerId ?? fail('Only players can do that.');
  const cid = tx.s.players[pid]?.characterId ?? fail('Create or claim a character first.');
  return character(tx, cid);
}

/** Visible to the DM and the character's owner (if any). */
export function ownerOnly(c: Character): Visibility {
  return c.ownerPlayerId ? { kind: 'players', playerIds: [c.ownerPlayerId] } : { kind: 'dm' };
}

/**
 * Take a character out of the party: out of any fight, and no longer anyone's.
 * The character isn't deleted, so its player can take it back later with its PIN.
 */
export function releaseCharacter(tx: Tx, characterId: string) {
  const c = tx.s.characters[characterId];
  if (!c) return;
  for (const cb of Object.values(tx.s.combat.combatants)) {
    if (cb.characterId === c.id) tx.set(['combat', 'combatants', cb.id, 'defeated'], true);
  }
  for (const id of Object.keys(tx.s.rollRequests)) {
    if (tx.s.rollRequests[id]!.characterId === c.id) tx.delete(['rollRequests', id]);
  }
  const owner = c.ownerPlayerId ? tx.s.players[c.ownerPlayerId] : undefined;
  if (owner && owner.characterId === c.id) tx.set(['players', owner.id, 'characterId'], null);
  tx.set(['characters', c.id, 'ownerPlayerId'], null);
}

/** Lose HP. At 0 HP a character falls, takes an injury and starts dying (GDD Decision 38). */
export function damageCharacter(tx: Tx, c: Character, amount: number, source: string) {
  if (amount <= 0) return;
  const base = ['characters', c.id];
  const wasUp = c.hp > 0;
  const hp = Math.max(0, c.hp - amount);
  tx.set([...base, 'hp'], hp);
  if (wasUp && hp === 0 && (c.status === 'active' || c.status === 'stable')) {
    tx.set([...base, 'status'], 'dying');
    tx.set([...base, 'deathSaves'], { successes: 0, failures: 0 });
    // GDD: dropping to 0 HP gives an injury. Severity isn't specified; minor for
    // now and the DM can change it.
    addInjury(tx, c, 'minor', `Wound from ${source}`);
    tx.log(`${c.name} falls, dying.`, { kind: 'public' }, 'combat');
  }
}

/** Regain HP. Any healing brings a dying or stable character back up. */
export function healCharacter(tx: Tx, c: Character, amount: number) {
  if (amount <= 0 || c.status === 'dead' || c.status === 'consumed') return;
  const base = ['characters', c.id];
  tx.set([...base, 'hp'], Math.min(effectiveHpMax(c.hpMax, EXTRAS.exhaustion ? c.exhaustion : 0), c.hp + amount));
  if (c.status === 'dying' || c.status === 'stable') {
    tx.set([...base, 'status'], 'active');
    tx.set([...base, 'deathSaves'], { successes: 0, failures: 0 });
    tx.log(`${c.name} is back on their feet.`);
  }
}

export function addInjury(tx: Tx, c: Character, severity: 'minor' | 'serious' | 'permanent', text: string) {
  if (!EXTRAS.injuries) return; // simple game: no lasting injuries
  tx.push(['characters', c.id, 'injuries'], { id: tx.id('inj'), severity, text });
  tx.log(`${c.name} suffers a ${severity} injury: ${text}.`, ownerOnly(c));
}

/** Change exhaustion; stage 6 means collapse and dying (GDD). */
export function changeExhaustion(tx: Tx, c: Character, delta: number) {
  if (!EXTRAS.exhaustion) return; // simple game: no exhaustion
  const next = clampExhaustion(c.exhaustion + delta);
  if (next === c.exhaustion) return;
  tx.set(['characters', c.id, 'exhaustion'], next);
  tx.log(`${c.name}'s exhaustion is now ${next}.`, ownerOnly(c));
  // HP can't exceed the (possibly halved) maximum.
  const cap = effectiveHpMax(c.hpMax, next);
  if (c.hp > cap) tx.set(['characters', c.id, 'hp'], cap);
  if (next >= 6 && c.status === 'active') {
    tx.set(['characters', c.id, 'hp'], 0);
    tx.set(['characters', c.id, 'status'], 'dying');
    tx.set(['characters', c.id, 'deathSaves'], { successes: 0, failures: 0 });
    tx.log(`${c.name} collapses from exhaustion and is dying.`);
  }
}

/** Change Corruption: Marks at 3/6/9, Consumed at 10 (GDD Decision 34, Confirmed). */
export function changeCorruption(tx: Tx, c: Character, delta: number) {
  if (!EXTRAS.corruption) return; // simple game: no Corruption
  const before = c.corruption;
  const next = clampCorruption(before + delta);
  if (next === before) return;
  tx.set(['characters', c.id, 'corruption'], next);
  tx.log(`${c.name}'s Corruption is now ${next}.`, ownerOnly(c));
  for (const mark of marksCrossed(before, next)) {
    tx.log(`${c.name} reaches Corruption ${mark} and gains a Mark. DM: choose its power, visible sign and cost.`, ownerOnly(c));
  }
  if (isConsumed(next) && c.status !== 'consumed') {
    tx.set(['characters', c.id, 'status'], 'consumed');
    tx.log(`${c.name} is Consumed. The character leaves their player's control and becomes the DM's villain.`);
  }
}

export interface NewCharacterInput {
  name: string;
  ancestry: string;
  origin: string;
  classKey: string;
  /** Scores before origin bonuses, in attribute order. */
  scores: number[];
  skills: string[];
  look: string;
  bond: string;
  fear: string;
  secret: string;
}

/** Build a level-1 character from creation choices (validated by the caller). */
export function buildCharacter(tx: Tx, input: NewCharacterInput, ownerPlayerId: string | null, isBot: boolean) {
  const cls = CLASSES[input.classKey] ?? fail('Unknown class.');
  const origin = ORIGINS[input.origin] ?? fail('Unknown origin.');
  if (!ANCESTRIES[input.ancestry]) fail('Unknown ancestry.');

  const attributes = Object.fromEntries(ATTRIBUTE_KEYS.map((k, i) => [k, input.scores[i]!])) as Character['attributes'];
  attributes[origin.plus2] += 2;
  attributes[origin.plus1] += 1;

  const id = tx.id('c');
  const pin = newPin();
  const items = [...cls.kit, origin.itemId];
  const inventory: InventoryLine[] = items.map((key) => {
    const item = ITEMS[key];
    const stack = item?.stack ?? 1;
    // Equip armour, shields and the first two weapons straight away.
    return { id: tx.id('i'), itemKey: key, name: item?.name ?? key, quantity: stack > 1 ? stack : 1, equipped: false };
  });
  let weapons = 0;
  for (const line of inventory) {
    const kind = line.itemKey ? ITEMS[line.itemKey]?.kind : undefined;
    if (kind === 'armour' || kind === 'shield') line.equipped = true;
    if (kind === 'weapon' && weapons < 2) {
      line.equipped = true;
      weapons++;
    }
  }

  const hp = hpMax(cls.hitDie, attributes.dum, 1);
  const focus = cls.focusAttribute ? focusMax(1, attributes[cls.focusAttribute]) : 0;
  const skills = [...new Set([...origin.skills, ...input.skills])];

  const c: Character = {
    id,
    ownerPlayerId,
    pinHash: pinHash(id, pin),
    name: input.name,
    ancestry: input.ancestry,
    origin: input.origin,
    classKey: input.classKey,
    level: 1,
    xp: 0,
    attributes,
    skills,
    expertise: [],
    practiceMarks: {},
    markedThisSession: [],
    hpMax: hp,
    hp,
    recoveryDiceSpent: 0,
    injuries: [],
    exhaustion: 0,
    focusMax: focus,
    focus,
    corruption: 0,
    deathSaves: { successes: 0, failures: 0 },
    status: 'active',
    humanRerollUsed: false,
    inventory,
    coins: { ...STARTING_COINS },
    look: input.look,
    bond: input.bond,
    fear: input.fear,
    secret: input.secret,
    contact: origin.contact,
    isBot,
  };
  tx.set(['characters', id], c);

  // GDD: each origin puts one rumour marker on the player's private map. Private
  // map layers are Version 1.5, so for now the rumour goes in their secret notes.
  if (ownerPlayerId) {
    tx.push(['notes'], { id: tx.id('n'), ownerPlayerId, scope: 'secret', text: `Rumour from your past: ${origin.rumour}`, at: tx.now });
  }
  return { character: c, pin };
}
