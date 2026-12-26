import { describe, expect, it } from 'vitest';
import { ALL_OPERATORS } from '../operators/catalog';
import { generateRandomSquad, rerollSingleSlot } from './squadGenerator';

describe('squadGenerator', () => {
  it('generates a duplicate-free 12-operator balanced squad', () => {
    const result = generateRandomSquad(ALL_OPERATORS, {
      squadSize: 12,
      preset: 'balanced',
      rng: () => 0,
    });

    expect(result.warnings).toEqual([]);
    expect(result.slots).toHaveLength(12);
    const ids = result.slots.map((op) => op?.id);
    expect(new Set(ids).size).toBe(12);
    expect(result.slots.some((op) => op?.profession === 'Vanguard')).toBe(true);
    expect(result.slots.some((op) => op?.profession === 'Medic')).toBe(true);
    expect(result.slots.some((op) => op?.profession === 'Defender')).toBe(true);
  });

  it('preserves locked slots when re-rolling unlocked slots', () => {
    const amiya = ALL_OPERATORS.find((op) => op.id === 'char_002_amiya')!;
    const result = generateRandomSquad(ALL_OPERATORS, {
      squadSize: 6,
      preset: 'chaos',
      lockedSlots: [amiya, null, null, null, null, null],
      rng: () => 0.2,
    });

    expect(result.slots[0]?.id).toBe('char_002_amiya');
    const ids = result.slots.map((op) => op?.id);
    expect(new Set(ids).size).toBe(6);
  });

  it('emits warnings when pool is too small or missing required balanced classes', () => {
    const snipersOnly = ALL_OPERATORS.filter((op) => op.profession === 'Sniper').slice(0, 3);
    const result = generateRandomSquad(snipersOnly, {
      squadSize: 5,
      preset: 'balanced',
    });

    expect(result.warnings.length).toBeGreaterThanOrEqual(3);
    expect(result.slots.filter(Boolean)).toHaveLength(3);
  });

  it('swaps a single slot without duplicating existing squad members', () => {
    const initial = generateRandomSquad(ALL_OPERATORS, {
      squadSize: 4,
      preset: 'chaos',
      rng: () => 0,
    }).slots;

    const swapped = rerollSingleSlot(initial, 1, ALL_OPERATORS, () => 0.5);
    expect(swapped.slots[1]?.id).not.toBe(initial[1]?.id);
    expect(new Set(swapped.slots.map((op) => op?.id)).size).toBe(4);
  });

  it('preserves balanced minimum professions when rerolling a single slot', () => {
    const vanguard = ALL_OPERATORS.find((op) => op.profession === 'Vanguard')!;
    const medic = ALL_OPERATORS.find((op) => op.profession === 'Medic')!;
    const defender = ALL_OPERATORS.find((op) => op.profession === 'Defender')!;
    const sniper = ALL_OPERATORS.find((op) => op.profession === 'Sniper')!;

    const swapped = rerollSingleSlot(
      [vanguard, medic, defender, sniper],
      1,
      ALL_OPERATORS,
      () => 0,
      'balanced',
    );

    expect(swapped.slots[1]?.id).not.toBe(medic.id);
    expect(swapped.slots[1]?.profession).toBe('Medic');
    expect(swapped.warning).toBeUndefined();
  });
});
