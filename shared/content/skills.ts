import type { AttributeKey } from './attributes.ts';

// The 18 skills (GDD Decision 29). Dum has no skills; it is used for endurance saves.

export interface SkillInfo {
  key: string;
  name: string;
  attribute: AttributeKey;
}

const list: SkillInfo[] = [
  { key: 'athletics', name: 'Athletics', attribute: 'bala' },
  { key: 'acrobatics', name: 'Acrobatics', attribute: 'phurti' },
  { key: 'stealth', name: 'Stealth', attribute: 'phurti' },
  { key: 'sleight', name: 'Sleight of Hand', attribute: 'phurti' },
  { key: 'ancientLore', name: 'Ancient Lore', attribute: 'buddhi' },
  { key: 'occultLore', name: 'Occult Lore', attribute: 'buddhi' },
  { key: 'investigation', name: 'Investigation', attribute: 'buddhi' },
  { key: 'nature', name: 'Nature', attribute: 'buddhi' },
  { key: 'medicine', name: 'Medicine', attribute: 'buddhi' },
  { key: 'perception', name: 'Perception', attribute: 'soojh' },
  { key: 'insight', name: 'Insight', attribute: 'soojh' },
  { key: 'survival', name: 'Survival', attribute: 'soojh' },
  { key: 'spiritLore', name: 'Spirit Lore', attribute: 'soojh' },
  { key: 'animalHandling', name: 'Animal Handling', attribute: 'soojh' },
  { key: 'persuasion', name: 'Persuasion', attribute: 'prabhav' },
  { key: 'deception', name: 'Deception', attribute: 'prabhav' },
  { key: 'intimidation', name: 'Intimidation', attribute: 'prabhav' },
  { key: 'performance', name: 'Performance', attribute: 'prabhav' },
];

export const SKILLS: Record<string, SkillInfo> = Object.fromEntries(list.map((s) => [s.key, s]));
export const SKILL_KEYS = list.map((s) => s.key);
