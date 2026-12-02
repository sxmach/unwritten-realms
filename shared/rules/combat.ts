// Tactical combat (GDD Decisions 14, 35, 36).

export interface Square {
  x: number;
  y: number;
}

/** Square grid, 1 square = 1.5 m. Diagonals cost 1, so distance is the larger of the two gaps. */
export function gridDistance(a: Square, b: Square): number {
  return Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y));
}

/** Squares within `range` moves that are on the grid and not occupied. */
export function reachableSquares(
  from: Square,
  range: number,
  grid: { width: number; height: number },
  occupied: Square[],
): Square[] {
  const taken = new Set(occupied.map((s) => `${s.x},${s.y}`));
  const result: Square[] = [];
  for (let x = Math.max(0, from.x - range); x <= Math.min(grid.width - 1, from.x + range); x++) {
    for (let y = Math.max(0, from.y - range); y <= Math.min(grid.height - 1, from.y + range); y++) {
      if (x === from.x && y === from.y) continue;
      if (!taken.has(`${x},${y}`)) result.push({ x, y });
    }
  }
  return result;
}

export interface AttackInput {
  /** The kept d20. */
  natural: number;
  attackBonus: number;
  targetAc: number;
}

export interface AttackResult {
  total: number;
  hit: boolean;
  critical: boolean;
}

/**
 * d20 + attribute + proficiency against AC. A natural 20 doubles the damage dice
 * and inflicts an injury. Assumption to confirm with Sai: a natural 20 always
 * hits (the GDD only says what it does when it does).
 */
export function resolveAttack({ natural, attackBonus, targetAc }: AttackInput): AttackResult {
  const total = natural + attackBonus;
  const critical = natural === 20;
  return { total, critical, hit: critical || total >= targetAc };
}

/** Damage = the dice rolled (twice as many on a critical, passed in) + modifier, minimum 0. */
export function damageTotal(diceRolled: number[], modifier: number): number {
  return Math.max(0, diceRolled.reduce((a, b) => a + b, 0) + modifier);
}

/** Melee reach in squares: 1, or 2 with the reach property. Ranged weapons: placeholder 16 squares. */
export function weaponRange(properties: string[]): number {
  if (properties.includes('ranged')) return 16;
  if (properties.includes('reach')) return 2;
  return 1;
}
