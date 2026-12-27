import { beforeEach, describe, expect, it } from 'vitest';
import {
  DEFAULT_STATE,
  STORAGE_KEY,
  exportCompanionStateJson,
  importCompanionStateJson,
  loadCompanionState,
  resetCompanionState,
  sanitizeState,
  saveCompanionState,
} from './companionStorage';

describe('companionStorage', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it('returns default state when localStorage is empty', () => {
    const state = loadCompanionState();
    expect(state).toEqual(DEFAULT_STATE);
  });

  it('persists and reloads state', () => {
    const modified = {
      ...DEFAULT_STATE,
      appearance: {
        backgroundId: 'chernobog-sector',
        overlayOpacity: 0.85,
        blurPx: 6,
      },
      roster: {
        ownedIds: ['char_002_amiya'],
        disabledIds: [],
        e2Ids: [],
        favorites: ['char_002_amiya'],
      },
    };
    saveCompanionState(modified);
    expect(loadCompanionState()).toEqual(modified);
  });

  it('clamps out-of-range appearance values', () => {
    const sanitized = sanitizeState({
      appearance: {
        backgroundId: 'sarkaz-furnace',
        overlayOpacity: 0.1,
        blurPx: 99,
      },
    });
    expect(sanitized.appearance.overlayOpacity).toBe(0.4);
    expect(sanitized.appearance.blurPx).toBe(12);
  });

  it('exports and imports JSON backup', () => {
    const custom = {
      ...DEFAULT_STATE,
      appearance: { backgroundId: 'caerula-arbor', overlayOpacity: 0.6, blurPx: 4 },
    };
    const json = exportCompanionStateJson(custom);
    const imported = importCompanionStateJson(json);
    expect(imported.appearance.backgroundId).toBe('caerula-arbor');
    expect(window.localStorage.getItem(STORAGE_KEY)).toContain('caerula-arbor');
  });

  it('throws on invalid JSON import', () => {
    expect(() => importCompanionStateJson('not-valid-json')).toThrow();
  });

  it('resets state to defaults', () => {
    saveCompanionState({
      ...DEFAULT_STATE,
      appearance: { backgroundId: 'sarkaz-furnace', overlayOpacity: 0.9, blurPx: 8 },
    });
    const reset = resetCompanionState();
    expect(reset).toEqual(DEFAULT_STATE);
    expect(loadCompanionState()).toEqual(DEFAULT_STATE);
  });

  it('deduplicates and filters invalid or unknown entries from roster ID lists', () => {
    const sanitized = sanitizeState({
      roster: {
        ownedIds: ['char_002_amiya', 'char_002_amiya', 'unknown_op_id', '', 123],
        disabledIds: ['char_103_angel', 'char_103_angel', 'stale_id'],
        e2Ids: ['char_002_amiya', 'char_002_amiya'],
        favorites: [],
      },
    });
    expect(sanitized.roster.ownedIds).toEqual(['char_002_amiya']);
    expect(sanitized.roster.disabledIds).toEqual(['char_103_angel']);
    expect(sanitized.roster.e2Ids).toEqual(['char_002_amiya']);
  });
});
