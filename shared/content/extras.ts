// The game's optional extras. Sai decided (December 2026) to start with a simple,
// basic version so new players understand it, so every extra is switched off.
// The code for each one is still there: set a line to `true` to bring it back.
//
// With everything off, play is: HP, attributes, skills, a d20 against a difficulty
// (pass or fail, natural 20/1), combat, death saves, rests and levels 1–5.

export const EXTRAS = {
  /** Exhaustion 0–6: stacking tiredness penalties. */
  exhaustion: false,
  /** Corruption 0–10, Marks and becoming Consumed. Also hides abilities that cost Corruption. */
  corruption: false,
  /** Lasting injuries on top of HP. */
  injuries: false,
  /** Focus as a resource for class abilities. Off: abilities have no cost. */
  focus: false,
  /** Risky checks with graded results (success at a cost, etc.). Off: every check is pass or fail. */
  gradedResults: false,
  /** Practice marks: three uses of an untrained skill make you proficient. */
  practice: false,
  /** Carrying too much halves speed. */
  burden: false,
  /** The game calendar: dates, seasons and time passing. */
  calendar: false,
  /** Favours owed and each character's contact. */
  favours: false,
  /** Secret actions, and lines and veils in the table charter. */
  secretsAndVeils: false,
  /** Typing in results from physical dice. */
  physicalDice: false,
};

export type ExtraKey = keyof typeof EXTRAS;

/** Abilities that cost Corruption only exist while Corruption is switched on. */
export function abilityAvailable(a: { corruptionCost?: number }): boolean {
  return EXTRAS.corruption || !a.corruptionCost;
}
