// Derived character numbers: HP, Focus, AC, inventory slots, levels.

import { attributeModifier } from './attributes.ts';

/** GDD: level 1 = maximum hit die + Dum modifier; each later level adds the die's average + Dum modifier. */
export function hpMax(hitDie: number, dumScore: number, level: number): number {
  const mod = attributeModifier(dumScore);
  const average = hitDie / 2 + 1; // the "average" of a die, rounded up (d8 → 5)
  const total = hitDie + mod + (level - 1) * (average + mod);
  return Math.max(1, total);
}

/** GDD: Focus = 2 × level + key attribute modifier (half for Discipline magic). */
export function focusMax(level: number, keyScore: number, fromDiscipline = false): number {
  const full = Math.max(0, 2 * level + attributeModifier(keyScore));
  return fromDiscipline ? Math.floor(full / 2) : full;
}

/** GDD overcasting: 1 exhaustion for every 2 Focus short, rounded up. */
export function overcastExhaustion(cost: number, focusAvailable: number): number {
  const short = Math.max(0, cost - focusAvailable);
  return Math.ceil(short / 2);
}

/** GDD: 10 + Bala modifier slots. */
export function inventorySlots(balaScore: number): number {
  return 10 + attributeModifier(balaScore);
}

/** Slots used by one inventory line: stacks share a slot up to their stack size. */
export function slotsForLine(slotsPerItem: number, stackSize: number, quantity: number): number {
  if (quantity <= 0) return 0;
  return Math.ceil(quantity / stackSize) * slotsPerItem;
}

export interface ArmourSetup {
  armour?: { base: number; addPhurti: boolean };
  shieldBonus?: number;
}

/** GDD: AC is 10 + Phurti modifier in light or no armour; armour and shields set it higher. */
export function armourClass(phurtiScore: number, setup: ArmourSetup): number {
  const mod = attributeModifier(phurtiScore);
  const base = setup.armour ? setup.armour.base + (setup.armour.addPhurti ? mod : 0) : 10 + mod;
  return base + (setup.shieldBonus ?? 0);
}

/** GDD Decision 39 (thresholds provisional). Index = level − 1. */
export const XP_THRESHOLDS = [0, 300, 900, 2700, 6500, 14000, 23000, 34000, 48000, 64000, 85000, 100000];

/** Version 1 builds levels 1–5. */
export const MAX_LEVEL_V1 = 5;

export function levelForXp(xp: number, cap = MAX_LEVEL_V1): number {
  let level = 1;
  XP_THRESHOLDS.forEach((need, i) => {
    if (xp >= need) level = i + 1;
  });
  return Math.min(level, cap);
}

/** GDD: speed usually 6 squares (9 m). */
export const BASE_SPEED = 6;
