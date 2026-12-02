import type { AttributeKey } from './attributes.ts';

// Origins (GDD Decision 27). The eight names come from the GDD.
// PLACEHOLDER: which attributes get +2/+1, the two skills, the item, the contact
// and the rumour are working guesses for the prototype, to be designed by Sai.

export interface OriginInfo {
  key: string;
  name: string;
  plus2: AttributeKey;
  plus1: AttributeKey;
  skills: [string, string];
  itemId: string;
  contact: string;
  rumour: string;
}

const list: OriginInfo[] = [
  { key: 'templeScribe', name: 'Temple Scribe', plus2: 'buddhi', plus1: 'soojh', skills: ['ancientLore', 'investigation'], itemId: 'scribeKit', contact: 'An old archivist who still copies the forbidden indexes', rumour: 'A sealed script-vault lies under the drowned shrine' },
  { key: 'riverTrader', name: 'River Trader', plus2: 'prabhav', plus1: 'buddhi', skills: ['persuasion', 'insight'], itemId: 'tradeScales', contact: 'A ferry captain who owes you a favour', rumour: 'Boats vanish where the river runs backwards at night' },
  { key: 'villageHealer', name: 'Village Healer', plus2: 'soojh', plus1: 'dum', skills: ['medicine', 'nature'], itemId: 'healerKit', contact: 'A herb-seller who knows every grove spirit by name', rumour: 'A fever moves from village to village, always on the new moon' },
  { key: 'caravanGuard', name: 'Caravan Guard', plus2: 'bala', plus1: 'dum', skills: ['athletics', 'perception'], itemId: 'rations', contact: 'A caravan master hiring blades', rumour: 'Bandits on the salt road wear temple ash' },
  { key: 'stepwellKeeper', name: 'Stepwell Keeper', plus2: 'dum', plus1: 'soojh', skills: ['survival', 'spiritLore'], itemId: 'rope', contact: 'The keeper of the next stepwell down the road', rumour: 'Something answers when you call down the old well' },
  { key: 'courtServant', name: 'Court Servant', plus2: 'prabhav', plus1: 'phurti', skills: ['deception', 'insight'], itemId: 'fineClothes', contact: 'A cook in a noble household', rumour: 'The regent has not been seen in daylight for a year' },
  { key: 'wanderingPerformer', name: 'Wandering Performer', plus2: 'prabhav', plus1: 'phurti', skills: ['performance', 'acrobatics'], itemId: 'instrument', contact: 'A troupe leader who travels every festival road', rumour: 'A song about the old fort makes listeners weep without knowing why' },
  { key: 'exile', name: 'Exile', plus2: 'phurti', plus1: 'soojh', skills: ['stealth', 'survival'], itemId: 'cloak', contact: 'Someone who still writes to you in secret', rumour: 'The people who exiled you are searching for something in the hills' },
];

export const ORIGINS: Record<string, OriginInfo> = Object.fromEntries(list.map((o) => [o.key, o]));
export const ORIGIN_KEYS = list.map((o) => o.key);
