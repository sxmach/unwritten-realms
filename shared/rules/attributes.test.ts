import { describe, expect, it } from 'vitest';
import { attributeModifier } from './attributes.ts';

describe('attributeModifier', () => {
  it('is 0 for an average score of 10 or 11', () => {
    expect(attributeModifier(10)).toBe(0);
    expect(attributeModifier(11)).toBe(0);
  });

  it('rounds down, including below 10', () => {
    expect(attributeModifier(8)).toBe(-1);
    expect(attributeModifier(9)).toBe(-1);
    expect(attributeModifier(15)).toBe(2);
    expect(attributeModifier(20)).toBe(5);
  });
});
