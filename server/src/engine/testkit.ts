// Helpers for engine tests: a game in a throwaway in-memory database, with
// dice that roll the numbers a test asks for.

import { afterAll, beforeAll } from 'vitest';
import { EXTRAS, type ExtraKey } from '@ur/shared/content';
import type { CommandInput, CommandName } from '@ur/shared/types';
import { openStore } from '../db.ts';
import { scriptedDice, type Dice } from './dice.ts';
import { Game } from './game.ts';

export function makeGame(rolls: number[] = [10]) {
  const store = openStore(':memory:');
  let queue = [...rolls];
  const dice: Dice = { roll: (sides) => Math.max(1, Math.min(sides, queue.length > 1 ? queue.shift()! : (queue[0] ?? 10))) };
  const game = Game.create(store, 'Test', dice);
  const setRolls = (r: number[]) => {
    queue = [...r];
  };
  const dm = <K extends CommandName>(name: K, input: CommandInput<K>) => game.dispatch({ role: 'dm' }, name, input);
  const as = <K extends CommandName>(playerId: string, name: K, input: CommandInput<K>) =>
    game.dispatch({ role: 'player', playerId }, name, input);

  dm('session:open', {});

  /** Join a player and give them a character. Returns their ids. */
  const join = (name: string, classKey = 'yoddha') => {
    const { playerId } = game.dispatch({ role: 'system' }, 'session:join', { code: game.state.session.code, name }) as { playerId: string };
    const { characterId, pin } = as(playerId, 'character:create', {
      name: `${name}'s hero`, ancestry: 'human', origin: 'caravanGuard', classKey, method: 'standardArray',
      scores: [15, 14, 13, 12, 10, 8], skills: [], look: '', bond: '', fear: '', secret: `${name} secretly fears the dark`,
    }) as { characterId: string; pin: string };
    return { playerId, characterId, pin };
  };

  return { store, game, dm, as, join, setRolls, scripted: scriptedDice };
}

/** Switch every optional extra on for the tests in this file, and back afterwards. */
export function useAllExtras() {
  const saved = { ...EXTRAS };
  beforeAll(() => {
    for (const k of Object.keys(EXTRAS) as ExtraKey[]) EXTRAS[k] = true;
  });
  afterAll(() => {
    Object.assign(EXTRAS, saved);
  });
}
