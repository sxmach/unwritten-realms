import type { AttributeKey } from './attributes.ts';

// Classes (GDD Decisions 11, 30). Names, roles, key attributes, hit dice and magic
// access come from the GDD.
// PLACEHOLDER: skill choices, starting kits and the abilities below. Class
// abilities for levels 1–5 are still to be designed. For the prototype each
// ability is a text card: using it sends an action to the DM, who decides what
// happens; the app only deducts its Focus cost.

export type MagicTradition = 'knowledge' | 'spiritual' | 'forbidden';

export interface AbilityInfo {
  key: string;
  name: string;
  text: string;
  focusCost: number;
  /** Forbidden abilities cost Corruption instead of Focus. */
  corruptionCost?: number;
  /** Still a stand-in until the GDD designs class abilities (see the note above). */
  placeholder?: boolean;
}

export interface ClassInfo {
  key: string;
  name: string;
  devanagari: string;
  role: string;
  keyAttributes: [AttributeKey, AttributeKey];
  hitDie: 6 | 8 | 10;
  magic: MagicTradition[];
  /** The attribute that sets Focus for classes with magic. */
  focusAttribute: AttributeKey | null;
  skillChoices: { count: number; from: string[] };
  kit: string[];
  abilities: AbilityInfo[];
  /** Name kept under review in the GDD. */
  underReview?: boolean;
}

const list: ClassInfo[] = [
  {
    key: 'yoddha', name: 'Yoddha', devanagari: 'योद्धा', role: 'Frontline warrior, weapon mastery, leadership',
    keyAttributes: ['bala', 'dum'], hitDie: 10, magic: [], focusAttribute: null,
    skillChoices: { count: 2, from: ['athletics', 'intimidation', 'perception', 'survival', 'acrobatics', 'insight'] },
    kit: ['talwar', 'shield', 'heavyArmour', 'rations'],
    abilities: [{ key: 'rally', name: 'Rally', placeholder: true, text: 'Shout courage to an ally who can hear you.', focusCost: 0 }],
  },
  {
    key: 'rakshaka', name: 'Rakshaka', devanagari: 'रक्षक', role: 'Defender, battlefield control, warding',
    keyAttributes: ['dum', 'soojh'], hitDie: 10, magic: ['spiritual'], focusAttribute: 'soojh',
    skillChoices: { count: 2, from: ['athletics', 'insight', 'perception', 'spiritLore', 'intimidation', 'medicine'] },
    kit: ['spear', 'shield', 'lightArmour', 'rations'],
    abilities: [{ key: 'ward', name: 'Ward', placeholder: true, text: 'Raise a protective ward over yourself or an ally.', focusCost: 2 }],
  },
  {
    key: 'dhanurdhara', name: 'Dhanurdhara', devanagari: 'धनुर्धर', role: 'Ranged combat, tracking, survival',
    keyAttributes: ['phurti', 'soojh'], hitDie: 8, magic: [], focusAttribute: null,
    skillChoices: { count: 2, from: ['survival', 'perception', 'stealth', 'nature', 'animalHandling', 'athletics'] },
    kit: ['bow', 'arrows', 'katar', 'lightArmour'],
    abilities: [{ key: 'track', name: 'Read the Trail', placeholder: true, text: 'Study tracks to learn who passed and when.', focusCost: 0 }],
  },
  {
    key: 'chora', name: 'Chora', devanagari: 'चोर', role: 'Stealth, deception, traps, opportunistic strikes',
    keyAttributes: ['phurti', 'prabhav'], hitDie: 8, magic: [], focusAttribute: null,
    skillChoices: { count: 3, from: ['stealth', 'sleight', 'deception', 'acrobatics', 'investigation', 'perception', 'persuasion'] },
    kit: ['katar', 'throwingDiscs', 'lightArmour', 'thievesTools'],
    abilities: [{ key: 'vanish', name: 'Slip Away', placeholder: true, text: 'Vanish into a crowd or shadow when no one is watching closely.', focusCost: 0 }],
  },
  {
    key: 'vaidya', name: 'Vaidya', devanagari: 'वैद्य', role: 'Medicine, restoration, protection',
    keyAttributes: ['soojh', 'buddhi'], hitDie: 8, magic: ['knowledge', 'spiritual'], focusAttribute: 'soojh',
    skillChoices: { count: 2, from: ['medicine', 'nature', 'insight', 'spiritLore', 'ancientLore', 'persuasion'] },
    kit: ['lathi', 'healerKit', 'healingDraught', 'lightArmour'],
    abilities: [
      { key: 'mend', name: 'Mend', placeholder: true, text: 'Close wounds with herbs and a mantra. The DM sets how much it heals.', focusCost: 1 },
      { key: 'calm', name: 'Calm the Fevered', placeholder: true, text: 'Ease fear, poison or a spirit\'s grip on someone you touch.', focusCost: 2 },
    ],
  },
  {
    key: 'tantrik', name: 'Tantrik', devanagari: 'तांत्रिक', role: 'Rituals, occult knowledge, spirit manipulation',
    keyAttributes: ['buddhi', 'prabhav'], hitDie: 6, magic: ['knowledge', 'spiritual', 'forbidden'], focusAttribute: 'buddhi',
    skillChoices: { count: 2, from: ['occultLore', 'ancientLore', 'spiritLore', 'deception', 'intimidation', 'insight'] },
    kit: ['lathi', 'grimoire', 'chalkAndAsh'],
    abilities: [
      { key: 'bind', name: 'Bind a Lesser Spirit', placeholder: true, text: 'Command a minor spirit to answer one question.', focusCost: 2 },
      { key: 'bloodRite', name: 'Blood Rite', placeholder: true, text: 'A forbidden rite of great power. Costs Corruption, not Focus.', focusCost: 0, corruptionCost: 1 },
    ],
    underReview: true,
  },
];

export const CLASSES: Record<string, ClassInfo> = Object.fromEntries(list.map((c) => [c.key, c]));
export const CLASS_KEYS = list.map((c) => c.key);
