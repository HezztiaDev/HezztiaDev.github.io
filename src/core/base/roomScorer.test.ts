import { describe, expect, it } from 'vitest';
import { getOperatorUnlockPhase, isPhaseUnlocked, scoreRoomTeam } from './roomScorer';

describe('roomScorer', () => {
  it('enforces E0/E1/E2 phase unlock gating', () => {
    expect(isPhaseUnlocked('E0', 'E0')).toBe(true);
    expect(isPhaseUnlocked('E2', 'E1')).toBe(false);
    expect(isPhaseUnlocked('E2', 'E2')).toBe(true);

    const e2Set = new Set(['char_4032_provs']);
    expect(getOperatorUnlockPhase('char_4032_provs', 'strict-roster', e2Set)).toBe('E2');
    expect(getOperatorUnlockPhase('char_486_takila', 'strict-roster', e2Set)).toBe('E1');
    expect(getOperatorUnlockPhase('char_486_takila', 'assume-all-e2', e2Set)).toBe('E2');
  });

  it('activates Trading Post meta combo only when all members are E2 unlocked', () => {
    const trio = ['char_4032_provs', 'char_486_takila', 'char_254_vodfox'];

    const withoutE2 = scoreRoomTeam(trio, 'TRADING', undefined, 'strict-roster', new Set());
    expect(withoutE2.appliedCombos).toHaveLength(0);

    const withAllE2 = scoreRoomTeam(trio, 'TRADING', undefined, 'strict-roster', new Set(trio));
    expect(withAllE2.appliedCombos.map((c) => c.id)).toContain('tp-proviso-tequila-shamare');
    expect(withAllE2.efficiencyBonus).toBeGreaterThan(withoutE2.efficiencyBonus);
    expect(withAllE2.efficiencyBonus).toBeGreaterThanOrEqual(185);
    expect(withAllE2.dailyOutput.lmd).toBeGreaterThan(30000);
  });

  it('scores Control Center global bonuses for Team Rainbow', () => {
    const teamRainbow = ['char_456_ash', 'char_457_blitz', 'char_458_rfrost', 'char_459_tachak'];
    const result = scoreRoomTeam(teamRainbow, 'CONTROL', undefined, 'strict-roster', new Set());

    expect(result.appliedCombos.map((c) => c.id)).toContain('ctrl-rainbow-six');
    expect(result.globalFactoryBonus).toBe(4);
    expect(result.globalTradingBonus).toBe(4);
  });
});
