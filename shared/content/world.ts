// World content: enemies, map places, calendar names, status effects, the cost library.
// PLACEHOLDER throughout except where marked: the starting region, enemies and
// month names are still to be designed (GDD "Open items").

export interface EnemyTemplate {
  key: string;
  name: string;
  layer: 'Local folklore' | 'Regional power' | 'Mortal';
  ac: number;
  hp: number;
  speed: number;
  attackBonus: number;
  damage: { count: number; sides: number; bonus: number };
  abilities: string[];
  /** HP fraction at which it flees or surrenders. */
  morale: string;
  faction: string;
}

export const ENEMIES: EnemyTemplate[] = [
  { key: 'bandit', name: 'Highway bandit', layer: 'Mortal', ac: 12, hp: 11, speed: 6, attackBonus: 3, damage: { count: 1, sides: 6, bonus: 1 }, abilities: ['Gang up: advantage when an ally is next to the target'], morale: 'Flees below half HP', faction: 'Salt-road gangs' },
  { key: 'banditCaptain', name: 'Bandit captain', layer: 'Mortal', ac: 14, hp: 26, speed: 6, attackBonus: 4, damage: { count: 1, sides: 8, bonus: 2 }, abilities: ['Command: one bandit moves now', 'Parry once per round'], morale: 'Surrenders if alone', faction: 'Salt-road gangs' },
  { key: 'restlessDead', name: 'Restless dead', layer: 'Local folklore', ac: 10, hp: 18, speed: 4, attackBonus: 3, damage: { count: 1, sides: 6, bonus: 1 }, abilities: ['Grasp: target is grappled on a hit', 'Fears running water'], morale: 'Never flees', faction: 'None' },
  { key: 'wolf', name: 'Forest wolf', layer: 'Mortal', ac: 12, hp: 9, speed: 8, attackBonus: 4, damage: { count: 1, sides: 6, bonus: 1 }, abilities: ['Trip: target falls prone on a hit (Bala save DC 11)'], morale: 'Flees below half HP', faction: 'None' },
  { key: 'thornSpirit', name: 'Thorn-grove spirit', layer: 'Regional power', ac: 13, hp: 30, speed: 5, attackBonus: 5, damage: { count: 2, sides: 6, bonus: 0 }, abilities: ['Thorn wall: blocks a 3-square line', 'Bargains if offered something living'], morale: 'Withdraws, never dies, remembers', faction: 'Grove of the Old Banyan' },
];

export interface PlaceTemplate {
  key: string;
  name: string;
  /** Position on the map image, 0–100 (% of width/height). */
  x: number;
  y: number;
  description: string;
}

/** PLACEHOLDER starting region. */
export const STARTING_PLACES: PlaceTemplate[] = [
  { key: 'stepwellVillage', name: 'Stepwell Village', x: 24, y: 62, description: 'A dusty village gathered around a deep, carved stepwell.' },
  { key: 'banyanCrossroads', name: 'Banyan Crossroads', x: 43, y: 48, description: 'Four roads meet under a banyan older than the Collapse.' },
  { key: 'riverGhat', name: 'River Ghat', x: 63, y: 66, description: 'Broken steps lead down into a slow brown river.' },
  { key: 'drownedShrine', name: 'Drowned Shrine', x: 75, y: 40, description: 'A shrine half under water, its lamps still lit.' },
  { key: 'oldFort', name: 'Old Fort Ruins', x: 52, y: 22, description: 'A hill fort with sealed gates that opened last monsoon.' },
  { key: 'thornGrove', name: 'Thorn Grove', x: 22, y: 30, description: 'A grove no woodcutter enters twice.' },
];

/** Calendar: 12 months × 30 days, three seasons of four months (GDD). Month names PLACEHOLDER. */
export const MONTHS = [
  'First Month', 'Second Month', 'Third Month', 'Fourth Month', 'Fifth Month', 'Sixth Month',
  'Seventh Month', 'Eighth Month', 'Ninth Month', 'Tenth Month', 'Eleventh Month', 'Twelfth Month',
];
export const SEASONS = ['Hot', 'Monsoon', 'Cool'] as const;
export type Season = (typeof SEASONS)[number];

/** Status effects (GDD combat section). */
export const CONDITIONS: Record<string, { name: string; icon: string }> = {
  prone: { name: 'Prone', icon: '⤓' },
  grappled: { name: 'Grappled', icon: '⛓' },
  blinded: { name: 'Blinded', icon: '◌' },
  frightened: { name: 'Frightened', icon: '!' },
  poisoned: { name: 'Poisoned', icon: '☠' },
  bleeding: { name: 'Bleeding', icon: '◆' },
  burning: { name: 'Burning', icon: '▲' },
  possessed: { name: 'Possessed', icon: '◎' },
};

/** The cost library for risky checks (GDD core resolution). Some apply a tracked effect. */
export const COST_LIBRARY: { key: string; name: string; effect?: 'injury' | 'exhaustion' | 'corruption' }[] = [
  { key: 'loseItem', name: 'Lose an item' },
  { key: 'injury', name: 'Take an injury (minor)', effect: 'injury' },
  { key: 'exhaustion', name: 'Gain 1 exhaustion', effect: 'exhaustion' },
  { key: 'alarm', name: 'Raise an alarm' },
  { key: 'corruption', name: 'Gain 1 Corruption', effect: 'corruption' },
  { key: 'clock', name: 'A faction clock ticks' },
  { key: 'spirit', name: 'A spirit takes notice' },
];

/** Standard player actions on the Act tab (GDD player agency section). */
export const STANDARD_ACTIONS = [
  'Attack', 'Move', 'Cast', 'Use Item', 'Interact', 'Persuade', 'Deceive', 'Stealth', 'Investigate', 'Defend', 'Flee',
];

/** Examples of a Minor action, offered when a player uses one in a fight (GDD combat: a turn). */
export const MINOR_ACTIONS = ['Draw a weapon', 'Drink a potion', 'Speak a command word'];
