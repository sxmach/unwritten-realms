// The server's dice. All dice in the game are rolled here (CLAUDE.md rule 2).
// Rules functions never roll; they are handed the numbers.

import { randomInt } from 'node:crypto';

export interface Dice {
  /** Roll one die with `sides` faces: 1..sides. */
  roll(sides: number): number;
}

/** Real dice, using the operating system's secure random numbers. */
export const secureDice: Dice = {
  roll: (sides) => randomInt(1, sides + 1),
};

/** Test dice: returns the given numbers in order, then repeats the last one. */
export function scriptedDice(values: number[]): Dice {
  let i = 0;
  return {
    roll: (sides) => {
      const v = values[Math.min(i, values.length - 1)] ?? 1;
      i++;
      return Math.max(1, Math.min(sides, v));
    },
  };
}

export function rollMany(dice: Dice, count: number, sides: number): number[] {
  return Array.from({ length: count }, () => dice.roll(sides));
}
