// Game content (names, classes, ancestries, items) lives here, never in logic,
// so provisional names can be changed in one place.

export const GAME_TITLE = {
  english: 'The Unwritten Realms',
  devanagari: 'अनलिखे लोक',
} as const;

export * from './attributes.ts';
export * from './skills.ts';
export * from './ancestries.ts';
export * from './origins.ts';
export * from './classes.ts';
export * from './items.ts';
export * from './world.ts';
export * from './guide.ts';
export * from './extras.ts';
