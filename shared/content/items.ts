// Items (GDD Decision 40 slot rules; weapon names from the GDD's provisional list).
// PLACEHOLDER: damage dice, armour values and prices are working numbers for the
// prototype. The GDD only says "armour and shields set AC higher".

export type ItemKind = 'weapon' | 'armour' | 'shield' | 'tool' | 'consumable' | 'gear' | 'ammo';
export type WeaponProperty = 'finesse' | 'reach' | 'thrown' | 'two-handed' | 'ranged' | 'concealable';

export interface ItemInfo {
  key: string;
  name: string;
  kind: ItemKind;
  /** Slots one item (or one full stack) takes. */
  slots: number;
  /** How many share one slot (5 potions, 20 arrows). 1 = does not stack. */
  stack: number;
  priceSilver: number;
  damage?: { count: number; sides: number };
  properties?: WeaponProperty[];
  /** Armour: base AC, and whether Phurti modifier still adds (light armour). */
  armour?: { base: number; addPhurti: boolean; heavy: boolean };
  shieldBonus?: number;
  text?: string;
}

const list: ItemInfo[] = [
  { key: 'talwar', name: 'Talwar', kind: 'weapon', slots: 1, stack: 1, priceSilver: 15, damage: { count: 1, sides: 8 } },
  { key: 'khanda', name: 'Khanda', kind: 'weapon', slots: 2, stack: 1, priceSilver: 30, damage: { count: 1, sides: 12 }, properties: ['two-handed'] },
  { key: 'katar', name: 'Katar', kind: 'weapon', slots: 1, stack: 1, priceSilver: 5, damage: { count: 1, sides: 4 }, properties: ['finesse', 'concealable'] },
  { key: 'lathi', name: 'Lathi', kind: 'weapon', slots: 1, stack: 1, priceSilver: 1, damage: { count: 1, sides: 6 }, properties: ['two-handed'] },
  { key: 'spear', name: 'Spear', kind: 'weapon', slots: 1, stack: 1, priceSilver: 2, damage: { count: 1, sides: 8 }, properties: ['reach', 'thrown'] },
  { key: 'urumi', name: 'Urumi', kind: 'weapon', slots: 1, stack: 1, priceSilver: 25, damage: { count: 1, sides: 6 }, properties: ['finesse', 'reach'] },
  { key: 'bow', name: 'Bow', kind: 'weapon', slots: 2, stack: 1, priceSilver: 25, damage: { count: 1, sides: 8 }, properties: ['ranged', 'two-handed'] },
  { key: 'sling', name: 'Sling', kind: 'weapon', slots: 1, stack: 1, priceSilver: 1, damage: { count: 1, sides: 4 }, properties: ['ranged'] },
  { key: 'throwingDiscs', name: 'Throwing discs', kind: 'weapon', slots: 1, stack: 1, priceSilver: 4, damage: { count: 1, sides: 6 }, properties: ['thrown', 'finesse', 'ranged'] },
  { key: 'arrows', name: 'Arrows', kind: 'ammo', slots: 1, stack: 20, priceSilver: 1 },
  { key: 'lightArmour', name: 'Quilted armour', kind: 'armour', slots: 1, stack: 1, priceSilver: 10, armour: { base: 11, addPhurti: true, heavy: false } },
  { key: 'heavyArmour', name: 'Mail and plate', kind: 'armour', slots: 2, stack: 1, priceSilver: 75, armour: { base: 16, addPhurti: false, heavy: true }, text: 'Disadvantage on Stealth; +1 exhaustion per day of travel in the hot season.' },
  { key: 'shield', name: 'Dhal shield', kind: 'shield', slots: 1, stack: 1, priceSilver: 10, shieldBonus: 2 },
  { key: 'healingDraught', name: 'Healing draught', kind: 'consumable', slots: 1, stack: 5, priceSilver: 5, text: 'Drink as a Minor action. The DM applies the healing.' },
  { key: 'rations', name: 'Rations (days)', kind: 'gear', slots: 1, stack: 5, priceSilver: 1 },
  { key: 'rope', name: 'Rope, 15 m', kind: 'gear', slots: 1, stack: 1, priceSilver: 1 },
  { key: 'scribeKit', name: 'Scribe kit', kind: 'tool', slots: 1, stack: 1, priceSilver: 5 },
  { key: 'tradeScales', name: 'Trade scales', kind: 'tool', slots: 1, stack: 1, priceSilver: 5 },
  { key: 'healerKit', name: "Healer's kit", kind: 'tool', slots: 1, stack: 1, priceSilver: 5 },
  { key: 'thievesTools', name: 'Lockpicks', kind: 'tool', slots: 1, stack: 1, priceSilver: 25 },
  { key: 'fineClothes', name: 'Fine clothes', kind: 'gear', slots: 1, stack: 1, priceSilver: 15 },
  { key: 'instrument', name: 'Instrument', kind: 'tool', slots: 1, stack: 1, priceSilver: 10 },
  { key: 'cloak', name: 'Travelling cloak', kind: 'gear', slots: 1, stack: 1, priceSilver: 1 },
  { key: 'grimoire', name: 'Grimoire', kind: 'tool', slots: 1, stack: 1, priceSilver: 20, text: 'Your written rituals. Losing it is a real loss.' },
  { key: 'chalkAndAsh', name: 'Chalk and ash', kind: 'consumable', slots: 1, stack: 5, priceSilver: 1 },
  { key: 'torch', name: 'Torch', kind: 'gear', slots: 1, stack: 5, priceSilver: 1 },
];

export const ITEMS: Record<string, ItemInfo> = Object.fromEntries(list.map((i) => [i.key, i]));
export const ITEM_KEYS = list.map((i) => i.key);

/** Starting coins for every new character. PLACEHOLDER amount. */
export const STARTING_COINS = { copper: 0, silver: 10, gold: 0 };
