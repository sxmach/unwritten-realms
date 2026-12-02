// Ancestries (GDD Decisions 05, 26). Traits, not attribute bonuses. Traits are
// provisional; the app shows them as text and the DM adjudicates them, except the
// human extra skill, which character creation applies.

export interface AncestryInfo {
  key: string;
  name: string;
  rare: boolean;
  traits: string[];
  complication: string;
  extraSkills: number;
}

const list: AncestryInfo[] = [
  {
    key: 'human',
    name: 'Human',
    rare: false,
    traits: ['One extra skill proficiency', 'Once per long rest, reroll a failed check'],
    complication: 'None; humans are the norm',
    extraSkills: 1,
  },
  {
    key: 'naga',
    name: 'Naga-blooded',
    rare: true,
    traits: ['Swim speed', 'Hold breath 10 minutes', 'Resistance to poison', 'Sense vibrations within 3 m'],
    complication: 'Sluggish in cold (disadvantage on Phurti checks); scales or eyes may be noticed',
    extraSkills: 0,
  },
  {
    key: 'yaksha',
    name: 'Yaksha-blooded',
    rare: true,
    traits: ['Sense buried metal, treasure and hidden chambers within 10 m', 'Advantage on oaths and bargains with spirits'],
    complication: 'Bound by their word: breaking a sworn promise adds 1 exhaustion until amends are made',
    extraSkills: 0,
  },
  {
    key: 'vrikshaja',
    name: 'Vrikshaja (tree-born)',
    rare: true,
    traits: ['Move through undergrowth without trace', 'Speak simply with beasts'],
    complication: "Uneasy in cities: no exhaustion recovery from a long rest inside a city's walls",
    extraSkills: 0,
  },
];

export const ANCESTRIES: Record<string, AncestryInfo> = Object.fromEntries(list.map((a) => [a.key, a]));
export const ANCESTRY_KEYS = list.map((a) => a.key);
