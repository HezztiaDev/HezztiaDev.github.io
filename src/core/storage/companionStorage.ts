import { ALL_OPERATORS } from '../operators/catalog';

export interface AppearanceSettings {
  backgroundId: string;
  overlayOpacity: number; // 0.40 to 0.95
  blurPx: number; // 0 to 12
}

export interface RosterState {
  ownedIds: string[];
  disabledIds: string[];
  e2Ids: string[];
  favorites: string[];
}

export interface CompanionState {
  version: number;
  appearance: AppearanceSettings;
  roster: RosterState;
  modeSettings: Record<string, unknown>;
}

export const STORAGE_KEY = 'ak_companion_state_v1';
export const CURRENT_SCHEMA_VERSION = 1;

const VALID_OPERATOR_IDS = new Set<string>(ALL_OPERATORS.map((op) => op.id));

export const DEFAULT_STATE: CompanionState = {
  version: CURRENT_SCHEMA_VERSION,
  appearance: {
    backgroundId: 'rhodes-bridge',
    overlayOpacity: 0.72,
    blurPx: 2,
  },
  roster: {
    ownedIds: ALL_OPERATORS.map((op) => op.id),
    disabledIds: [],
    e2Ids: ALL_OPERATORS.filter((op) => op.rarity >= 4).map((op) => op.id),
    favorites: [],
  },
  modeSettings: {},
};

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function sanitizeStringIdList(raw: unknown, validIds?: ReadonlySet<string>): string[] {
  if (!Array.isArray(raw)) return [];
  const seen = new Set<string>();
  for (const item of raw) {
    if (typeof item === 'string' && item.length > 0 && (!validIds || validIds.has(item))) {
      seen.add(item);
    }
  }
  return Array.from(seen);
}

export function sanitizeState(raw: unknown): CompanionState {
  if (!raw || typeof raw !== 'object') {
    return structuredClone(DEFAULT_STATE);
  }
  const obj = raw as Record<string, unknown>;
  const appearanceRaw = (obj.appearance ?? {}) as Record<string, unknown>;
  const rosterRaw = (obj.roster ?? {}) as Record<string, unknown>;
  const modeSettingsRaw =
    obj.modeSettings && typeof obj.modeSettings === 'object' && !Array.isArray(obj.modeSettings)
      ? (obj.modeSettings as Record<string, unknown>)
      : {};

  return {
    version: CURRENT_SCHEMA_VERSION,
    appearance: {
      backgroundId:
        typeof appearanceRaw.backgroundId === 'string' && appearanceRaw.backgroundId.length > 0
          ? appearanceRaw.backgroundId
          : DEFAULT_STATE.appearance.backgroundId,
      overlayOpacity:
        typeof appearanceRaw.overlayOpacity === 'number' && Number.isFinite(appearanceRaw.overlayOpacity)
          ? clamp(appearanceRaw.overlayOpacity, 0.4, 0.95)
          : DEFAULT_STATE.appearance.overlayOpacity,
      blurPx:
        typeof appearanceRaw.blurPx === 'number' && Number.isFinite(appearanceRaw.blurPx)
          ? clamp(appearanceRaw.blurPx, 0, 12)
          : DEFAULT_STATE.appearance.blurPx,
    },
    roster: {
      ownedIds: sanitizeStringIdList(rosterRaw.ownedIds, VALID_OPERATOR_IDS),
      disabledIds: sanitizeStringIdList(rosterRaw.disabledIds, VALID_OPERATOR_IDS),
      e2Ids: sanitizeStringIdList(rosterRaw.e2Ids, VALID_OPERATOR_IDS),
      favorites: sanitizeStringIdList(rosterRaw.favorites, VALID_OPERATOR_IDS),
    },
    modeSettings: modeSettingsRaw,
  };
}

export function loadCompanionState(): CompanionState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return structuredClone(DEFAULT_STATE);
    return sanitizeState(JSON.parse(raw));
  } catch {
    return structuredClone(DEFAULT_STATE);
  }
}

export function saveCompanionState(state: CompanionState, skipSanitize = false): void {
  try {
    const payload = skipSanitize ? state : sanitizeState(state);
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
  } catch {
    // Ignore storage quota or private-browsing errors gracefully
  }
}

export function resetCompanionState(): CompanionState {
  const fresh = structuredClone(DEFAULT_STATE);
  saveCompanionState(fresh);
  return fresh;
}

export function exportCompanionStateJson(state: CompanionState): string {
  return JSON.stringify(sanitizeState(state), null, 2);
}

export function importCompanionStateJson(jsonText: string): CompanionState {
  const parsed: unknown = JSON.parse(jsonText);
  if (!parsed || typeof parsed !== 'object') {
    throw new Error('Invalid backup JSON format');
  }
  const sanitized = sanitizeState(parsed);
  saveCompanionState(sanitized);
  return sanitized;
}
