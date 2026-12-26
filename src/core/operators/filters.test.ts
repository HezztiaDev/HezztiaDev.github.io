import { describe, expect, it } from 'vitest';
import { ALL_OPERATORS, UNIQUE_TAGS } from './catalog';
import { DEFAULT_OPERATOR_FILTERS, filterOperators } from './filters';

describe('operator catalog & filters', () => {
  it('loads the synced EN operator catalog', () => {
    expect(ALL_OPERATORS.length).toBeGreaterThan(300);
    expect(UNIQUE_TAGS.every((t) => t.trim().length > 0)).toBe(true);
    const amiya = ALL_OPERATORS.find((op) => op.id === 'char_002_amiya');
    expect(amiya).toBeDefined();
    expect(amiya?.stats.maxHp).toBeGreaterThan(0);
  });

  it('filters by search, profession, rarity, and ownership/RNG status', () => {
    const owned = new Set(['char_002_amiya', 'char_225_haak']);
    const disabled = new Set(['char_225_haak']);

    const byName = filterOperators(
      ALL_OPERATORS,
      { ...DEFAULT_OPERATOR_FILTERS, search: 'amiya' },
      owned,
      disabled,
    );
    expect(byName.some((op) => op.id === 'char_002_amiya')).toBe(true);

    const rngEnabled = filterOperators(
      ALL_OPERATORS,
      { ...DEFAULT_OPERATOR_FILTERS, ownership: 'rng-enabled' },
      owned,
      disabled,
    );
    expect(rngEnabled.map((op) => op.id)).toEqual(['char_002_amiya']);

    const rngDisabled = filterOperators(
      ALL_OPERATORS,
      { ...DEFAULT_OPERATOR_FILTERS, ownership: 'rng-disabled' },
      owned,
      disabled,
    );
    expect(rngDisabled.map((op) => op.id)).toEqual(['char_225_haak']);

    const e2Set = new Set(['char_002_amiya']);
    const e2Only = filterOperators(
      ALL_OPERATORS,
      { ...DEFAULT_OPERATOR_FILTERS, e2Status: 'e2' },
      owned,
      disabled,
      e2Set,
    );
    expect(e2Only.map((op) => op.id)).toEqual(['char_002_amiya']);

    const byBranch = filterOperators(
      ALL_OPERATORS,
      { ...DEFAULT_OPERATOR_FILTERS, professions: ['Sniper'], branches: ['Fastshot'] },
      owned,
      disabled,
    );
    expect(byBranch.length).toBeGreaterThan(0);
    expect(byBranch.every((op) => op.profession === 'Sniper' && op.branch === 'Fastshot')).toBe(
      true,
    );

    const byMultiTagsAndFactions = filterOperators(
      ALL_OPERATORS,
      {
        ...DEFAULT_OPERATOR_FILTERS,
        tags: ['Robot', 'Nuker'],
        factions: ['Rhodes Island'],
      },
      owned,
      disabled,
    );
    expect(byMultiTagsAndFactions.length).toBeGreaterThan(0);
    expect(
      byMultiTagsAndFactions.every(
        (op) =>
          op.faction.name === 'Rhodes Island' &&
          (op.tags.includes('Robot') || op.tags.includes('Nuker')),
      ),
    ).toBe(true);
  });
});
