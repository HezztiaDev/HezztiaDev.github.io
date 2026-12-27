import { describe, expect, it } from 'vitest';
import {
  analyzeSelectedTags,
  evaluateTagCombination,
  getGuaranteedFourStarCombos,
  getOneStarRobotGuides,
  RECRUITMENT_POOL,
} from './recruitmentEngine';

describe('recruitmentEngine', () => {
  it('loads the official recruitable pool including all 8 1-star robots', () => {
    expect(RECRUITMENT_POOL.length).toBe(158);
    const oneStars = RECRUITMENT_POOL.filter((entry) => entry.operator.rarity === 1);
    expect(oneStars).toHaveLength(8);
  });

  it('excludes 6-star operators unless Top Operator tag is selected', () => {
    const withoutTop = evaluateTagCombination(['Guard', 'Nuker']);
    expect(withoutTop).not.toBeNull();
    expect(withoutTop!.matchingOperators.some((op) => op.rarity === 6)).toBe(false);

    const withTop = evaluateTagCombination(['Top Operator', 'Guard', 'Nuker']);
    expect(withTop).not.toBeNull();
    expect(withTop!.guaranteedRarity).toBe(6);
    expect(withTop!.matchingOperators.some((op) => op.name === "Ch'en")).toBe(true);
  });

  it('evaluates up to 5 selected tags and prioritizes 6★, 5★, 4★, and 1★ combos', () => {
    const results = analyzeSelectedTags([
      'Specialist',
      'Fast-Redeploy',
      'Robot',
      'Melee',
      'DPS',
    ]);

    expect(results.length).toBeGreaterThan(0);
    // Specialist + Fast-Redeploy guarantees 4★+ (Gravel / Projekt Red / Waai Fu / Kafka)
    const specFast = results.find(
      (r) => r.tags.includes('Specialist') && r.tags.includes('Fast-Redeploy') && r.tags.length === 2,
    );
    expect(specFast).toBeDefined();
    expect(specFast!.guaranteedRarity).toBeGreaterThanOrEqual(4);

    // Robot guarantees 1★ at 3:50
    const robotOnly = results.find((r) => r.tags.length === 1 && r.tags[0] === 'Robot');
    expect(robotOnly).toBeDefined();
    expect(robotOnly!.guaranteedRarity).toBe(1);
    expect(robotOnly!.timerAdvice).toBe('3:50');
  });

  it('finds all minimal 4★+ guaranteed single tags and combinations', () => {
    const combos = getGuaranteedFourStarCombos();
    expect(combos.length).toBeGreaterThan(10);

    // Single tags like Specialist, Fast-Redeploy, Shift, Debuff, Summon, Crowd-Control, Nuker, Support
    const singleTags = combos.filter((c) => c.tags.length === 1).map((c) => c.tags[0]);
    expect(singleTags).toEqual(
      expect.arrayContaining(['Specialist', 'Fast-Redeploy', 'Shift', 'Debuff', 'Summon', 'Crowd-Control', 'Nuker']),
    );
    expect(combos.every((c) => c.guaranteedRarity >= 4)).toBe(true);
  });

  it('builds 1★ Robot guides with guaranteed Robot combos and non-Robot alternatives', () => {
    const guides = getOneStarRobotGuides();
    expect(guides).toHaveLength(8);

    const castle = guides.find((g) => g.operator.name === 'Castle-3');
    expect(castle).toBeDefined();
    expect(castle!.guaranteedCombos.some((c) => c.tags.includes('Robot') && c.tags.includes('Guard'))).toBe(true);

    const confess = guides.find((g) => g.operator.name === 'CONFESS-47');
    expect(confess).toBeDefined();
    expect(
      confess!.nonRobotCombos.some(
        (c) => c.tags.includes('Vanguard') && c.tags.includes('Crowd-Control'),
      ),
    ).toBe(true);
  });
});
