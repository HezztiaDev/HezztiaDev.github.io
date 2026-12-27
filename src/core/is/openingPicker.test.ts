import { describe, expect, it } from 'vitest';
import isThemesData from '../../data/is-themes.json';
import { ALL_OPERATORS } from '../operators/catalog';
import {
  generateOpeningTrio,
  getRarityWeightsForHope,
  pickMidRunOperator,
} from './openingPicker';
import type { ISTheme } from './types';

const THEMES = isThemesData as ISTheme[];

describe('openingPicker', () => {
  it('generates a 3-operator opening trio within the Hope budget across themes', () => {
    for (const theme of THEMES) {
      const squad = theme.squads[0];
      const budget = theme.baseStartingHope + squad.hopeBonus;
      const result = generateOpeningTrio(
        ALL_OPERATORS,
        ['Vanguard', 'Medic', 'Specialist'],
        budget,
        squad,
        theme.hopeCosts,
        undefined,
        () => 0,
      );

      expect(result.warnings).toEqual([]);
      expect(result.totalHopeSpent).toBeLessThanOrEqual(budget);
      expect(result.slots[0].operator?.profession).toBe('Vanguard');
      expect(result.slots[1].operator?.profession).toBe('Medic');
      expect(result.slots[2].operator?.profession).toBe('Specialist');
    }
  });

  it('picks a mid-run operator within maxHope', () => {
    const is4 = THEMES.find((t) => t.id === 'is4')!;
    const pick = pickMidRunOperator(
      ALL_OPERATORS,
      'Sniper',
      2,
      is4.squads[0],
      is4.hopeCosts,
      () => 0,
    );

    expect(pick).not.toBeNull();
    expect(pick!.operator.profession).toBe('Sniper');
    expect(pick!.hopeCost).toBeLessThanOrEqual(2);
  });

  it('reserves distinct cheapest candidates when multiple vouchers share a profession', () => {
    const is5 = THEMES.find((t) => t.id === 'is5')!;
    const miniPool = [
      ALL_OPERATORS.find((op) => op.profession === 'Vanguard' && op.rarity === 3)!,
      ALL_OPERATORS.find((op) => op.profession === 'Vanguard' && op.rarity === 4)!,
      ALL_OPERATORS.find((op) => op.profession === 'Guard' && op.rarity === 3)!,
      ALL_OPERATORS.find((op) => op.profession === 'Guard' && op.rarity === 4)!,
    ];

    // Budget = 2. Only one 0-Hope Guard exists; the second Guard costs 2 Hope.
    // Vanguard slot MUST pick the 0-Hope Vanguard (cannot pick the 2-Hope Vanguard).
    const result = generateOpeningTrio(
      miniPool,
      ['Vanguard', 'Guard', 'Guard'],
      2,
      null,
      is5.hopeCosts,
      undefined,
      () => 0.99,
    );

    expect(result.warnings).toEqual([]);
    expect(result.totalHopeSpent).toBe(2);
    expect(result.slots.every((s) => s.operator !== null)).toBe(true);
  });

  it('accounts for candidate selection when reserving Hope for subsequent same-class vouchers', () => {
    const is5 = THEMES.find((t) => t.id === 'is5')!;
    const guards = ALL_OPERATORS.filter((op) => op.profession === 'Guard');
    const threeStarGuard = guards.find((op) => op.rarity === 3)!;
    const fourStarGuard = guards.find((op) => op.rarity === 4)!;
    const fiveStarGuard = guards.find((op) => op.rarity === 5)!;
    const budget = is5.hopeCosts[3] + is5.hopeCosts[4] + is5.hopeCosts[5];

    const result = generateOpeningTrio(
      [threeStarGuard, fourStarGuard, fiveStarGuard],
      ['Guard', 'Guard', 'Guard'],
      budget,
      null,
      is5.hopeCosts,
      undefined,
      () => 0.99,
    );

    expect(result.warnings).toEqual([]);
    expect(result.totalHopeSpent).toBe(budget);
    expect(result.slots.every((s) => s.operator !== null)).toBe(true);
  });

  it('scales rarity weights with Hope (30% 6-star at 6 Hope to 70% at 12+ Hope) and keeps <=3-star at 20-80 with 4-star', () => {
    const w1 = getRarityWeightsForHope(1);
    const w6 = getRarityWeightsForHope(6);
    const w12 = getRarityWeightsForHope(12);
    expect(w1.low / (w1.low + w1['4'])).toBeCloseTo(0.2, 5);
    expect(w6.low / (w6.low + w6['4'])).toBeCloseTo(0.2, 5);
    expect(w12.low / (w12.low + w12['4'])).toBeCloseTo(0.2, 5);
    expect(w6['6']).toBeCloseTo(30, 5);
    expect(w12['6']).toBeCloseTo(70, 5);

    const is5 = THEMES.find((t) => t.id === 'is5')!;
    const is6 = THEMES.find((t) => t.id === 'is6')!;
    // At 6 Hope, 6★ is NOT 100%: rng() = 0 picks the lowest-rarity bucket, rng() = 0.99 picks 6★
    const lowRoll = pickMidRunOperator(
      ALL_OPERATORS,
      'Guard',
      6,
      null,
      is5.hopeCosts,
      () => 0,
    );
    expect(lowRoll?.operator.rarity).toBeLessThanOrEqual(3);

    const highRoll = pickMidRunOperator(
      ALL_OPERATORS,
      'Guard',
      6,
      null,
      is5.hopeCosts,
      () => 0.99,
    );
    expect(highRoll?.operator.rarity).toBe(6);

    // At 0 Hope in IS6, 4★ costs 0 Hope so rng() = 0.5 picks 4★ (20/80 split)
    const is6ZeroHopeFourStar = pickMidRunOperator(
      ALL_OPERATORS,
      'Guard',
      0,
      null,
      is6.hopeCosts,
      () => 0.5,
    );
    expect(is6ZeroHopeFourStar?.operator.rarity).toBe(4);
    expect(is6ZeroHopeFourStar?.hopeCost).toBe(0);

    // At 0 Hope, upgrades are blocked even if upgradableOperators exist
    const recruitedGuard = ALL_OPERATORS.find(
      (op) => op.profession === 'Guard' && op.rarity === 6,
    )!;
    const zeroHopePick = pickMidRunOperator(
      ALL_OPERATORS,
      'Guard',
      0,
      null,
      is5.hopeCosts,
      () => 0,
      {
        upgradableOperators: [recruitedGuard],
        upgradeChance: 1,
      },
    );
    expect(zeroHopePick?.action).toBe('recruit');
    expect(zeroHopePick?.hopeCost).toBe(0);
  });

  it('supports upgrading an already-recruited operator vs recruiting a new one', () => {
    const is5 = THEMES.find((t) => t.id === 'is5')!;
    const recruitedGuard = ALL_OPERATORS.find(
      (op) => op.profession === 'Guard' && op.rarity === 6,
    )!;

    const upgradePick = pickMidRunOperator(
      ALL_OPERATORS,
      'Guard',
      4,
      null,
      is5.hopeCosts,
      () => 0.1,
      {
        excludeIds: new Set([recruitedGuard.id]),
        upgradableOperators: [recruitedGuard],
      },
    );
    expect(upgradePick?.action).toBe('upgrade');
    expect(upgradePick?.operator.id).toBe(recruitedGuard.id);

    const recruitPick = pickMidRunOperator(
      ALL_OPERATORS,
      'Guard',
      4,
      null,
      is5.hopeCosts,
      () => 0.9,
      {
        excludeIds: new Set([recruitedGuard.id]),
        upgradableOperators: [recruitedGuard],
      },
    );
    expect(recruitPick?.action).toBe('recruit');
    expect(recruitPick?.operator.id).not.toBe(recruitedGuard.id);
  });
});
