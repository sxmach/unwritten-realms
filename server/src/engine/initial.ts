import { STARTING_PLACES } from '@ur/shared/content';
import type { GameState } from '@ur/shared/types';

/** A brand-new campaign. */
export function newGameState(id: string, name: string, now: number): GameState {
  return {
    campaign: { id, name, createdAt: now },
    session: { code: '', open: false, locked: false, number: 0 },
    players: {},
    characters: {},
    charter: {
      pvp: 'off', // GDD Decision 43 (Confirmed): PvP defaults to Off
      secretActions: true,
      lines: [],
      veils: [],
      consent: {},
      physicalDice: false,
      rareAncestries: true,
      confirmed: false,
    },
    rollRequests: {},
    rollResults: [],
    actions: {},
    log: [],
    notes: [],
    quests: [],
    favours: [],
    combat: { active: false, round: 0, turnIndex: 0, order: [], combatants: {}, grid: { width: 14, height: 10 } },
    scene: { mode: 'narrative', title: 'The road begins', narration: '', dmNotes: '' },
    places: Object.fromEntries(
      STARTING_PLACES.map((p) => [p.key, { id: p.key, name: p.name, x: p.x, y: p.y, description: p.description, revealed: false, dmNote: '' }]),
    ),
    // The campaign starts at 08:00 on the first day of the cool season (placeholder).
    gameMinutes: 8 * 30 * 24 * 60 + 8 * 60,
    pausedAt: null,
  };
}
