// Attribute names (GDD Decision 22 Confirmed roles; Decision 28 names Provisional).
// Rename here and the whole app follows.

export const ATTRIBUTE_KEYS = ['bala', 'phurti', 'dum', 'buddhi', 'soojh', 'prabhav'] as const;
export type AttributeKey = (typeof ATTRIBUTE_KEYS)[number];

export interface AttributeInfo {
  key: AttributeKey;
  name: string;
  devanagari: string;
  role: string;
  governs: string;
}

export const ATTRIBUTES: Record<AttributeKey, AttributeInfo> = {
  bala: { key: 'bala', name: 'Bala', devanagari: 'बल', role: 'Strength', governs: 'Melee power, lifting, carrying capacity' },
  phurti: { key: 'phurti', name: 'Phurti', devanagari: 'फुर्ती', role: 'Dexterity', governs: 'Agility, aim, stealth, initiative, defence in light armour' },
  dum: { key: 'dum', name: 'Dum', devanagari: 'दम', role: 'Constitution', governs: 'HP, stamina, resisting poison, disease and exhaustion' },
  buddhi: { key: 'buddhi', name: 'Buddhi', devanagari: 'बुद्धि', role: 'Intelligence', governs: 'Lore, scripts, investigation, knowledge-based magic' },
  soojh: { key: 'soojh', name: 'Soojh', devanagari: 'सूझ', role: 'Wisdom', governs: 'Perception, insight, survival, spiritual magic' },
  prabhav: { key: 'prabhav', name: 'Prabhav', devanagari: 'प्रभाव', role: 'Charisma', governs: 'Persuasion, deception, bargaining with spirits and people' },
};
