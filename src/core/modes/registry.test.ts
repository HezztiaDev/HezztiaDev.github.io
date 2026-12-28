import { describe, expect, it } from 'vitest';
import { GAME_MODES, getActiveModes, getModeById } from './registry';

describe('ModeRegistry', () => {
  it('registers active and planned game modes', () => {
    expect(GAME_MODES.length).toBeGreaterThanOrEqual(4);
    expect(getActiveModes().map((m) => m.id)).toEqual([
      'random-squad',
      'integrated-strategies',
      'recruitment-selector',
      'base-optimizer',
    ]);
  });

  it('includes planned placeholders for Reclamation Algorithm and Stronghold Protocol', () => {
    expect(getModeById('reclamation-algorithm')?.status).toBe('coming-soon');
    expect(getModeById('stronghold-protocol')?.status).toBe('coming-soon');
  });
});
