import { describe, expect, it } from 'vitest';
import {
  applyDeathSave,
  armourClass,
  combineAdvantage,
  effectiveSpeed,
  focusMax,
  gridDistance,
  hpMax,
  inventorySlots,
  isStandardArray,
  isValidPointBuy,
  keptD20,
  levelForXp,
  longRest,
  marksCrossed,
  overcastExhaustion,
  proficiencyBonus,
  reachableSquares,
  resolveAttack,
  resolveCheck,
  slotsForLine,
  toDate,
} from './index.ts';

describe('advantage', () => {
  it("doesn't stack, and one of each cancels out", () => {
    expect(combineAdvantage(['advantage', 'advantage'])).toBe('advantage');
    expect(combineAdvantage(['advantage', 'disadvantage'])).toBe('none');
    expect(combineAdvantage(['advantage', 'advantage', 'disadvantage'])).toBe('none');
    expect(combineAdvantage([])).toBe('none');
  });
  it('keeps the higher or lower die', () => {
    expect(keptD20([4, 17], 'advantage')).toBe(17);
    expect(keptD20([4, 17], 'disadvantage')).toBe(4);
    expect(keptD20([9], 'none')).toBe(9);
  });
});

describe('proficiency bonus', () => {
  it('is +2 at 1–4, +3 at 5–8, +4 at 9–12', () => {
    expect([1, 4, 5, 8, 9, 12].map(proficiencyBonus)).toEqual([2, 2, 3, 3, 4, 4]);
  });
});

describe('routine checks', () => {
  const base = { advantage: 'none' as const, modifier: 3, dc: 15, mode: 'routine' as const };
  it('pass when meeting the DC, fail below it', () => {
    expect(resolveCheck({ ...base, dice: [12] }).outcome).toBe('success');
    expect(resolveCheck({ ...base, dice: [11] }).outcome).toBe('failure');
  });
  it('natural 20 is exceptional even below the DC; natural 1 is a mishap even above it', () => {
    expect(resolveCheck({ ...base, dc: 30, dice: [20] }).outcome).toBe('exceptional');
    expect(resolveCheck({ ...base, dc: 2, dice: [1] }).outcome).toBe('mishap');
  });
});

describe('risky checks: graded bands', () => {
  const risky = (natural: number, modifier = 0, dc = 15) =>
    resolveCheck({ dice: [natural], advantage: 'none', modifier, dc, mode: 'risky' }).outcome;

  it('beat by 10+ → exceptional', () => expect(risky(19, 6)).toBe('exceptional'));
  it('meet the DC exactly → success', () => expect(risky(15)).toBe('success'));
  it('beat by 9 → success', () => expect(risky(18, 6)).toBe('success'));
  it('miss by 1 → success at a cost', () => expect(risky(14)).toBe('cost'));
  it('miss by 4 → success at a cost', () => expect(risky(11)).toBe('cost'));
  it('miss by 5 → failure with a consequence', () => expect(risky(10)).toBe('consequence'));
  it('natural 20 moves one band up', () => {
    expect(risky(20, 0, 30)).toBe('cost'); // missed by 10 → consequence → up to cost
    expect(risky(20, 0, 22)).toBe('success'); // missed by 2 → cost → up to success
  });
  it('natural 20 cannot go above exceptional', () => expect(risky(20, 0, 5)).toBe('exceptional'));
  it('natural 1 moves one band down', () => {
    expect(risky(1, 20, 15)).toBe('cost'); // total 21 beats DC by 6 → success → down to cost
    expect(risky(1, 30, 15)).toBe('success'); // total 31 beats by 16 → exceptional → down to success
  });
  it('natural 1 cannot go below consequence', () => expect(risky(1, 0, 15)).toBe('consequence'));
});

describe('character numbers', () => {
  it('HP: level 1 = max die + Dum mod; later levels add average + mod', () => {
    expect(hpMax(10, 14, 1)).toBe(12); // 10 + 2
    expect(hpMax(10, 14, 2)).toBe(12 + 6 + 2); // + (5+1) + 2
    expect(hpMax(6, 8, 1)).toBe(5); // 6 − 1
  });
  it('Focus = 2 × level + key modifier, halved for Disciplines', () => {
    expect(focusMax(1, 14)).toBe(4);
    expect(focusMax(3, 16, true)).toBe(4);
  });
  it('overcasting: 1 exhaustion per 2 Focus short, rounded up', () => {
    expect(overcastExhaustion(3, 3)).toBe(0);
    expect(overcastExhaustion(3, 2)).toBe(1);
    expect(overcastExhaustion(5, 1)).toBe(2);
    expect(overcastExhaustion(5, 0)).toBe(3);
  });
  it('slots = 10 + Bala modifier; stacks share slots', () => {
    expect(inventorySlots(14)).toBe(12);
    expect(slotsForLine(1, 20, 21)).toBe(2);
    expect(slotsForLine(2, 1, 1)).toBe(2);
  });
  it('AC: 10 + Phurti in no armour; light armour adds Phurti; heavy does not', () => {
    expect(armourClass(14, {})).toBe(12);
    expect(armourClass(14, { armour: { base: 11, addPhurti: true } })).toBe(13);
    expect(armourClass(14, { armour: { base: 16, addPhurti: false }, shieldBonus: 2 })).toBe(18);
  });
  it('point buy: 27 points, scores 8–15', () => {
    expect(isValidPointBuy([15, 15, 15, 8, 8, 8])).toBe(true); // 27
    expect(isValidPointBuy([15, 15, 15, 9, 8, 8])).toBe(false); // 28
    expect(isValidPointBuy([16, 8, 8, 8, 8, 8])).toBe(false);
    expect(isStandardArray([8, 10, 12, 13, 14, 15])).toBe(true);
  });
  it('levels from XP, capped at 5 in Version 1', () => {
    expect(levelForXp(299)).toBe(1);
    expect(levelForXp(300)).toBe(2);
    expect(levelForXp(100000)).toBe(5);
  });
});

describe('health', () => {
  it('death saves: three successes stabilise, three failures kill', () => {
    let s = { successes: 0, failures: 0 };
    s = applyDeathSave(s, 10).saves;
    s = applyDeathSave(s, 15).saves;
    expect(applyDeathSave(s, 12).outcome).toBe('stable');
    let f = { successes: 2, failures: 2 };
    expect(applyDeathSave(f, 9).outcome).toBe('dead');
    f = { successes: 0, failures: 0 };
    expect(applyDeathSave(f, 9).outcome).toBe('continue');
  });
  it('exhaustion halves then zeroes speed', () => {
    expect([0, 1, 2, 4, 5].map((e) => effectiveSpeed(6, e))).toEqual([6, 6, 3, 3, 0]);
  });
  it('Corruption Marks at 3, 6 and 9', () => {
    expect(marksCrossed(2, 6)).toEqual([3, 6]);
    expect(marksCrossed(3, 4)).toEqual([]);
  });
  it('long rest: all HP and Focus, half spent dice back, exhaustion −1', () => {
    expect(
      longRest({ hp: 2, hpMax: 20, focusMax: 6, recoveryDiceMax: 4, recoveryDiceSpent: 3, exhaustion: 2 }),
    ).toEqual({ hp: 20, focus: 6, recoveryDiceSpent: 2, exhaustion: 1 });
  });
});

describe('combat', () => {
  it('diagonals cost 1', () => expect(gridDistance({ x: 0, y: 0 }, { x: 3, y: 2 })).toBe(3));
  it('reachable squares exclude occupied and off-grid squares', () => {
    const r = reachableSquares({ x: 0, y: 0 }, 1, { width: 5, height: 5 }, [{ x: 1, y: 1 }]);
    expect(r).toHaveLength(2);
  });
  it('natural 20 always hits and is critical', () => {
    expect(resolveAttack({ natural: 20, attackBonus: 0, targetAc: 30 })).toEqual({ total: 20, hit: true, critical: true });
    expect(resolveAttack({ natural: 10, attackBonus: 2, targetAc: 12 }).hit).toBe(true);
    expect(resolveAttack({ natural: 9, attackBonus: 2, targetAc: 12 }).hit).toBe(false);
  });
});

describe('calendar', () => {
  it('turns minutes into day, month and season', () => {
    const d = toDate(0);
    expect([d.day, d.monthIndex, d.season, d.year]).toEqual([1, 0, 'Hot', 1]);
    const monsoon = toDate(4 * 30 * 24 * 60 + 90);
    expect([monsoon.day, monsoon.monthIndex, monsoon.season, monsoon.hour, monsoon.minute]).toEqual([1, 4, 'Monsoon', 1, 30]);
  });
});
