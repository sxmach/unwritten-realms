// The core roll (GDD Decisions 20, 21, 32).
// d20 + attribute modifier + proficiency (if proficient) vs a DC.

export type Advantage = 'none' | 'advantage' | 'disadvantage';
export type CheckMode = 'routine' | 'risky';

/** Routine results and risky bands share one list of outcomes. */
export type Outcome =
  | 'exceptional' // routine natural 20, or risky: beat the DC by 10+
  | 'success'
  | 'cost' //        risky: missed by 1–4, success at a cost
  | 'consequence' // risky: missed by 5+, failure with a consequence
  | 'failure' //     routine fail
  | 'mishap'; //     routine natural 1

export const OUTCOME_LABEL: Record<Outcome, string> = {
  exceptional: 'Exceptional success',
  success: 'Success',
  cost: 'Success at a cost',
  consequence: 'Failure with a consequence',
  failure: 'Failure',
  mishap: 'Mishap',
};

export function isSuccess(outcome: Outcome): boolean {
  return outcome === 'exceptional' || outcome === 'success' || outcome === 'cost';
}

/**
 * Advantage and disadvantage don't stack; one of each cancels out.
 */
export function combineAdvantage(sources: Advantage[]): Advantage {
  const adv = sources.includes('advantage');
  const dis = sources.includes('disadvantage');
  if (adv && !dis) return 'advantage';
  if (dis && !adv) return 'disadvantage';
  return 'none';
}

/** How many d20s to roll. */
export function d20Count(advantage: Advantage): 1 | 2 {
  return advantage === 'none' ? 1 : 2;
}

/** Which d20 counts: the higher with advantage, the lower with disadvantage. */
export function keptD20(dice: number[], advantage: Advantage): number {
  if (dice.length === 0) throw new Error('No dice rolled');
  if (advantage === 'advantage') return Math.max(...dice);
  if (advantage === 'disadvantage') return Math.min(...dice);
  return dice[0]!;
}

export function proficiencyBonus(level: number): number {
  if (level <= 4) return 2;
  if (level <= 8) return 3;
  return 4;
}

const RISKY_BANDS: Outcome[] = ['consequence', 'cost', 'success', 'exceptional'];

export interface CheckInput {
  dice: number[];
  advantage: Advantage;
  modifier: number;
  dc: number;
  mode: CheckMode;
}

export interface CheckResult {
  natural: number;
  total: number;
  outcome: Outcome;
}

export function resolveCheck({ dice, advantage, modifier, dc, mode }: CheckInput): CheckResult {
  const natural = keptD20(dice, advantage);
  const total = natural + modifier;

  if (mode === 'routine') {
    // A natural 20 is an exceptional success; a natural 1 is a mishap.
    if (natural === 20) return { natural, total, outcome: 'exceptional' };
    if (natural === 1) return { natural, total, outcome: 'mishap' };
    return { natural, total, outcome: total >= dc ? 'success' : 'failure' };
  }

  // Risky: graded bands by how far the total is from the DC.
  const margin = total - dc;
  let band = margin >= 10 ? 3 : margin >= 0 ? 2 : margin >= -4 ? 1 : 0;
  // A natural 20 moves the result one band up; a natural 1 one band down.
  if (natural === 20) band = Math.min(3, band + 1);
  if (natural === 1) band = Math.max(0, band - 1);
  return { natural, total, outcome: RISKY_BANDS[band]! };
}

/** GDD difficulty scale. */
export const DC_SCALE: { dc: number; label: string }[] = [
  { dc: 5, label: 'Very easy' },
  { dc: 10, label: 'Easy' },
  { dc: 15, label: 'Moderate' },
  { dc: 20, label: 'Hard' },
  { dc: 25, label: 'Very hard' },
  { dc: 30, label: 'Nearly impossible' },
];
