// Pure rules functions: no I/O, no randomness. Dice results are always passed in.

/**
 * The modifier an attribute score gives to rolls.
 * GDD, "Characters → Attributes": modifier = (score − 10) ÷ 2, rounded down.
 */
export function attributeModifier(score: number): number {
  return Math.floor((score - 10) / 2);
}
