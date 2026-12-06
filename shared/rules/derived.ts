// Numbers worked out from a character's sheet and the content files. Shared so the
// phone can display exactly what the server uses (the server stays the authority).

import { ATTRIBUTES, type AttributeKey } from '../content/attributes.ts';
import { CLASSES } from '../content/classes.ts';
import { EXTRAS } from '../content/extras.ts';
import { ITEMS, type ItemInfo } from '../content/items.ts';
import { SKILLS } from '../content/skills.ts';
import type { CharacterSheet, InventoryLine } from '../types/state.ts';
import { attributeModifier } from './attributes.ts';
import { armourClass, BASE_SPEED, inventorySlots, slotsForLine } from './character.ts';
import { proficiencyBonus } from './checks.ts';
import { effectiveHpMax, effectiveSpeed } from './health.ts';

type Sheet = Pick<
  CharacterSheet,
  'attributes' | 'inventory' | 'level' | 'skills' | 'expertise' | 'exhaustion' | 'hpMax' | 'classKey'
>;

export function itemFor(line: InventoryLine): ItemInfo | undefined {
  return line.itemKey ? ITEMS[line.itemKey] : undefined;
}

export function slotsUsed(inventory: InventoryLine[]): number {
  return inventory.reduce((sum, line) => {
    const item = itemFor(line);
    return sum + slotsForLine(item?.slots ?? 1, item?.stack ?? 1, line.quantity);
  }, 0);
}

export function deriveSheet(c: Sheet) {
  const mod = (k: AttributeKey) => attributeModifier(c.attributes[k]);
  const equipped = c.inventory.filter((l) => l.equipped);
  const armourItem = equipped.map(itemFor).find((i) => i?.kind === 'armour');
  const shieldItem = equipped.map(itemFor).find((i) => i?.kind === 'shield');
  const slotsMax = inventorySlots(c.attributes.bala);
  const used = slotsUsed(c.inventory);
  // Switched-off extras (see content/extras.ts) have no effect on the numbers.
  const burdened = EXTRAS.burden && used > slotsMax;
  const exhaustion = EXTRAS.exhaustion ? c.exhaustion : 0;
  const speed = effectiveSpeed(burdened ? Math.floor(BASE_SPEED / 2) : BASE_SPEED, exhaustion);
  const pb = proficiencyBonus(c.level);

  return {
    pb,
    ac: armourClass(c.attributes.phurti, {
      armour: armourItem?.armour,
      shieldBonus: shieldItem?.shieldBonus,
    }),
    heavyArmour: armourItem?.armour?.heavy ?? false,
    slotsMax,
    slotsUsed: used,
    burdened,
    speed,
    hpMaxNow: effectiveHpMax(c.hpMax, exhaustion),
    initiativeMod: mod('phurti'),
    classInfo: CLASSES[c.classKey],
  };
}

/** Modifier for a skill check: attribute modifier + proficiency (doubled with Expertise). */
export function skillModifier(c: Sheet, skillKey: string): number {
  const skill = SKILLS[skillKey];
  if (!skill) return 0;
  const pb = proficiencyBonus(c.level);
  const prof = c.skills.includes(skillKey) ? pb : 0;
  const exp = c.expertise.includes(skillKey) ? pb : 0;
  return attributeModifier(c.attributes[skill.attribute]) + prof + exp;
}

/** Modifier for a plain attribute check or save. */
export function attributeCheckModifier(c: Sheet, key: AttributeKey): number {
  return attributeModifier(c.attributes[key]);
}

export function checkLabel(kind: string, key: string): string {
  if (kind === 'skill') return SKILLS[key]?.name ?? key;
  const attr = ATTRIBUTES[key as AttributeKey];
  if (!attr) return key;
  return kind === 'save' ? `${attr.name} save` : `${attr.name} check`;
}

export interface WeaponOption {
  lineId: string | null;
  name: string;
  attackBonus: number;
  damage: { count: number; sides: number; bonus: number };
  range: number;
}

/**
 * How this character can attack: each equipped weapon, or bare hands.
 * Finesse and ranged weapons use Phurti (finesse: the better of Bala and Phurti).
 * PLACEHOLDER: characters are treated as proficient with every weapon, and the
 * unarmed strike (1 + Bala) is a stand-in until the GDD covers it.
 */
export function weaponOptions(c: Sheet): WeaponOption[] {
  const pb = proficiencyBonus(c.level);
  const bala = attributeModifier(c.attributes.bala);
  const phurti = attributeModifier(c.attributes.phurti);
  const options: WeaponOption[] = [];

  for (const line of c.inventory) {
    const item = itemFor(line);
    if (!line.equipped || item?.kind !== 'weapon' || !item.damage) continue;
    const props = item.properties ?? [];
    const mod = props.includes('ranged') && !props.includes('finesse')
      ? phurti
      : props.includes('finesse')
        ? Math.max(bala, phurti)
        : bala;
    const range = props.includes('ranged') ? 16 : props.includes('reach') ? 2 : 1;
    options.push({ lineId: line.id, name: item.name, attackBonus: mod + pb, damage: { ...item.damage, bonus: mod }, range });
  }

  options.push({ lineId: null, name: 'Unarmed strike', attackBonus: bala + pb, damage: { count: 1, sides: 1, bonus: bala }, range: 1 });
  return options;
}
