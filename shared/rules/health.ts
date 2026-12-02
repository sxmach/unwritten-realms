// Exhaustion, dying, death saves, Corruption and rest (GDD Decisions 24, 34, 37, 38).

export const MAX_EXHAUSTION = 6;
export const MAX_CORRUPTION = 10;

/** Each exhaustion stage adds to the ones before it. */
export const EXHAUSTION_EFFECTS = [
  'Disadvantage on checks',
  'Speed halved',
  'Disadvantage on attacks and saves',
  'HP maximum halved',
  'Speed 0',
  'Collapse: fall unconscious and begin dying',
];

export interface ExhaustionState {
  checkDisadvantage: boolean;
  speedHalved: boolean;
  attackSaveDisadvantage: boolean;
  hpMaxHalved: boolean;
  speedZero: boolean;
  collapsed: boolean;
}

export function exhaustionState(stage: number): ExhaustionState {
  return {
    checkDisadvantage: stage >= 1,
    speedHalved: stage >= 2,
    attackSaveDisadvantage: stage >= 3,
    hpMaxHalved: stage >= 4,
    speedZero: stage >= 5,
    collapsed: stage >= 6,
  };
}

/** Speed after exhaustion. */
export function effectiveSpeed(baseSpeed: number, exhaustion: number): number {
  const e = exhaustionState(exhaustion);
  if (e.speedZero) return 0;
  return e.speedHalved ? Math.floor(baseSpeed / 2) : baseSpeed;
}

/** HP maximum after exhaustion. */
export function effectiveHpMax(hpMax: number, exhaustion: number): number {
  return exhaustionState(exhaustion).hpMaxHalved ? Math.floor(hpMax / 2) : hpMax;
}

export const clampExhaustion = (n: number) => Math.max(0, Math.min(MAX_EXHAUSTION, n));
export const clampCorruption = (n: number) => Math.max(0, Math.min(MAX_CORRUPTION, n));

/** GDD: at 3, 6 and 9 Corruption the character gains a Mark. */
export const CORRUPTION_MARKS = [3, 6, 9];

/** Marks newly reached when Corruption goes from `before` to `after`. */
export function marksCrossed(before: number, after: number): number[] {
  return CORRUPTION_MARKS.filter((m) => before < m && after >= m);
}

/** GDD: at 10 the character is Consumed and becomes a DM-controlled villain. */
export function isConsumed(corruption: number): boolean {
  return corruption >= MAX_CORRUPTION;
}

export interface DeathSaves {
  successes: number;
  failures: number;
}

export type DeathSaveOutcome = 'continue' | 'stable' | 'dead';

/** GDD: d20, 10 or higher succeeds. Three successes: stable. Three failures: dead. */
export function applyDeathSave(saves: DeathSaves, d20: number): { saves: DeathSaves; outcome: DeathSaveOutcome } {
  const next = d20 >= 10 ? { ...saves, successes: saves.successes + 1 } : { ...saves, failures: saves.failures + 1 };
  if (next.failures >= 3) return { saves: next, outcome: 'dead' };
  if (next.successes >= 3) return { saves: next, outcome: 'stable' };
  return { saves: next, outcome: 'continue' };
}

export interface RestInput {
  hp: number;
  hpMax: number;
  focusMax: number;
  recoveryDiceMax: number;
  recoveryDiceSpent: number;
  exhaustion: number;
  /** Vrikshaja inside city walls get no exhaustion recovery. */
  noExhaustionRecovery?: boolean;
}

/**
 * GDD long rest: all HP, half of spent recovery dice back, all Focus, exhaustion −1.
 * "Half" rounds down but always returns at least one die if any were spent (provisional).
 */
export function longRest(input: RestInput) {
  const regained = input.recoveryDiceSpent > 0 ? Math.max(1, Math.floor(input.recoveryDiceSpent / 2)) : 0;
  return {
    hp: input.hpMax,
    focus: input.focusMax,
    recoveryDiceSpent: input.recoveryDiceSpent - regained,
    exhaustion: input.noExhaustionRecovery ? input.exhaustion : clampExhaustion(input.exhaustion - 1),
  };
}

/** GDD short rest: spend recovery dice (size of hit die) to regain HP. Rolls passed in. */
export function shortRestHealing(rolls: number[], dumModifier: number): number {
  return rolls.reduce((sum, r) => sum + Math.max(1, r + dumModifier), 0);
}
