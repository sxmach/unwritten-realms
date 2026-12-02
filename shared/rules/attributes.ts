// Pure rules functions: no I/O, no randomness. Dice results are always passed in.

import type { AttributeKey } from '../content/attributes.ts';

export type Attributes = Record<AttributeKey, number>;

/**
 * The modifier an attribute score gives to rolls.
 * GDD, "Characters → Attributes": modifier = (score − 10) ÷ 2, rounded down.
 */
export function attributeModifier(score: number): number {
  return Math.floor((score - 10) / 2);
}

/** GDD: maximum attribute score 20. */
export const MAX_ATTRIBUTE = 20;

/** GDD Decision 25: the quick standard array. */
export const STANDARD_ARRAY = [15, 14, 13, 12, 10, 8] as const;

/** GDD Decision 25: point buy, 27 points, scores 8–15 before bonuses. */
export const POINT_BUY_BUDGET = 27;
export const POINT_BUY_MIN = 8;
export const POINT_BUY_MAX = 15;

/**
 * Cost of one score in the point buy. The GDD fixes the budget and range but not
 * the cost table; this uses the familiar table (each point costs 1, and 14 and 15
 * cost 2 each). Provisional: confirm with Sai.
 */
const POINT_COST: Record<number, number> = { 8: 0, 9: 1, 10: 2, 11: 3, 12: 4, 13: 5, 14: 7, 15: 9 };

export function pointBuyCost(score: number): number {
  const cost = POINT_COST[score];
  if (cost === undefined) throw new Error(`Score ${score} is outside the point-buy range`);
  return cost;
}

/** Total points spent; throws if any score is out of range. */
export function pointBuyTotal(scores: number[]): number {
  return scores.reduce((sum, s) => sum + pointBuyCost(s), 0);
}

export function isValidPointBuy(scores: number[]): boolean {
  if (scores.length !== 6) return false;
  if (scores.some((s) => !Number.isInteger(s) || s < POINT_BUY_MIN || s > POINT_BUY_MAX)) return false;
  return pointBuyTotal(scores) <= POINT_BUY_BUDGET;
}

/** True if the scores are exactly the standard array in some order. */
export function isStandardArray(scores: number[]): boolean {
  return [...scores].sort((a, b) => b - a).join(',') === STANDARD_ARRAY.join(',');
}
