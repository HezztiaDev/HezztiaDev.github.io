import { describe, expect, it } from 'vitest';
import isThemesData from '../../data/is-themes.json';
import { ALL_OPERATORS } from '../operators/catalog';
import { calculateOperatorHopeCost, getStartingHope } from './hopeCalculator';
import type { ISTheme } from './types';

const THEMES = isThemesData as ISTheme[];

describe('hopeCalculator', () => {
  it('computes base costs, 3-star zero cost, and squad class discounts across IS2-IS7', () => {
    expect(THEMES.map((t) => t.id)).toEqual(['is2', 'is3', 'is4', 'is5', 'is6', 'is7']);

    const is5 = THEMES.find((t) => t.id === 'is5')!;
    const assaultSquad = is5.squads.find((s) => s.name === 'Tactical Assault Squad')!;
    const supportSquad = is5.squads.find((s) => s.name === 'Support Squad')!;

    expect(getStartingHope(is5.baseStartingHope, supportSquad)).toBe(8);
    expect(getStartingHope(is5.baseStartingHope, assaultSquad)).toBe(6);

    const sixStarGuard = ALL_OPERATORS.find(
      (op) => op.rarity === 6 && op.profession === 'Guard',
    )!;
    const threeStarGuard = ALL_OPERATORS.find(
      (op) => op.rarity === 3 && op.profession === 'Guard',
    )!;
    const sixStarSniper = ALL_OPERATORS.find(
      (op) => op.rarity === 6 && op.profession === 'Sniper',
    )!;

    expect(calculateOperatorHopeCost(sixStarGuard, assaultSquad, is5.hopeCosts)).toBe(4);
    expect(calculateOperatorHopeCost(threeStarGuard, assaultSquad, is5.hopeCosts)).toBe(0);
    expect(calculateOperatorHopeCost(sixStarSniper, assaultSquad, is5.hopeCosts)).toBe(6);

    const fourStarGuard = ALL_OPERATORS.find(
      (op) => op.rarity === 4 && op.profession === 'Guard',
    )!;
    const is6 = THEMES.find((t) => t.id === 'is6')!;
    const is7 = THEMES.find((t) => t.id === 'is7')!;
    expect(calculateOperatorHopeCost(fourStarGuard, null, is5.hopeCosts)).toBe(2);
    expect(calculateOperatorHopeCost(fourStarGuard, null, is6.hopeCosts)).toBe(0);
    expect(calculateOperatorHopeCost(fourStarGuard, null, is7.hopeCosts)).toBe(0);
  });
});
