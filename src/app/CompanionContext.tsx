import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import {
  exportCompanionStateJson,
  importCompanionStateJson,
  loadCompanionState,
  resetCompanionState,
  saveCompanionState,
  type AppearanceSettings,
  type CompanionState,
} from '../core/storage/companionStorage';
import { ALL_OPERATORS } from '../core/operators/catalog';
import type { Operator } from '../core/operators/types';

interface CompanionContextValue {
  state: CompanionState;
  ownedSet: ReadonlySet<string>;
  disabledSet: ReadonlySet<string>;
  e2Set: ReadonlySet<string>;
  ownedOperators: Operator[];
  activeRosterOperators: Operator[];
  updateAppearance: (patch: Partial<AppearanceSettings>) => void;
  updateModeSettings: <T extends Record<string, unknown>>(modeId: string, patch: Partial<T>) => void;
  toggleOwned: (operatorId: string) => void;
  setOwned: (operatorId: string, owned: boolean) => void;
  toggleE2: (operatorId: string) => void;
  setE2: (operatorId: string, e2: boolean) => void;
  toggleDisabled: (operatorId: string) => void;
  bulkSetOwned: (operatorIds: string[], owned: boolean) => void;
  bulkSetE2: (operatorIds: string[], e2: boolean) => void;
  bulkSetDisabled: (operatorIds: string[], disabled: boolean) => void;
  exportBackup: () => string;
  importBackup: (jsonText: string) => void;
  resetAll: () => void;
}

const CompanionContext = createContext<CompanionContextValue | null>(null);

function toggleIdInList(list: string[], id: string): string[] {
  return list.includes(id) ? list.filter((item) => item !== id) : [...list, id];
}

export function CompanionProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<CompanionState>(() => loadCompanionState());
  const stateRef = useRef(state);
  stateRef.current = state;

  useEffect(() => {
    saveCompanionState(state, true);
  }, [state]);

  const ownedSet = useMemo(() => new Set(state.roster.ownedIds), [state.roster.ownedIds]);
  const disabledSet = useMemo(() => new Set(state.roster.disabledIds), [state.roster.disabledIds]);
  const e2Set = useMemo(() => new Set(state.roster.e2Ids), [state.roster.e2Ids]);

  const ownedOperators = useMemo(
    () => ALL_OPERATORS.filter((op) => ownedSet.has(op.id)),
    [ownedSet],
  );

  const activeRosterOperators = useMemo(
    () => ALL_OPERATORS.filter((op) => ownedSet.has(op.id) && !disabledSet.has(op.id)),
    [ownedSet, disabledSet],
  );

  const updateAppearance = useCallback((patch: Partial<AppearanceSettings>) => {
    setState((prev) => ({
      ...prev,
      appearance: {
        ...prev.appearance,
        ...patch,
      },
    }));
  }, []);

  const updateModeSettings = useCallback(
    <T extends Record<string, unknown>>(modeId: string, patch: Partial<T>) => {
      setState((prev) => {
        const existing =
          prev.modeSettings[modeId] && typeof prev.modeSettings[modeId] === 'object'
            ? (prev.modeSettings[modeId] as Record<string, unknown>)
            : {};
        return {
          ...prev,
          modeSettings: {
            ...prev.modeSettings,
            [modeId]: {
              ...existing,
              ...patch,
            },
          },
        };
      });
    },
    [],
  );

  const toggleOwned = useCallback((operatorId: string) => {
    setState((prev) => {
      const currentlyOwned = prev.roster.ownedIds.includes(operatorId);
      return {
        ...prev,
        roster: {
          ...prev.roster,
          ownedIds: toggleIdInList(prev.roster.ownedIds, operatorId),
          e2Ids: currentlyOwned
            ? prev.roster.e2Ids.filter((id) => id !== operatorId)
            : prev.roster.e2Ids,
        },
      };
    });
  }, []);

  const setOwned = useCallback((operatorId: string, owned: boolean) => {
    setState((prev) => {
      const exists = prev.roster.ownedIds.includes(operatorId);
      const hasE2 = prev.roster.e2Ids.includes(operatorId);
      if (owned === exists && (owned || !hasE2)) return prev;
      return {
        ...prev,
        roster: {
          ...prev.roster,
          ownedIds: owned
            ? exists
              ? prev.roster.ownedIds
              : [...prev.roster.ownedIds, operatorId]
            : prev.roster.ownedIds.filter((id) => id !== operatorId),
          e2Ids: owned
            ? prev.roster.e2Ids
            : prev.roster.e2Ids.filter((id) => id !== operatorId),
        },
      };
    });
  }, []);

  const toggleE2 = useCallback((operatorId: string) => {
    setState((prev) => ({
      ...prev,
      roster: {
        ...prev.roster,
        e2Ids: toggleIdInList(prev.roster.e2Ids, operatorId),
      },
    }));
  }, []);

  const setE2 = useCallback((operatorId: string, e2: boolean) => {
    setState((prev) => {
      const exists = prev.roster.e2Ids.includes(operatorId);
      if (e2 === exists) return prev;
      return {
        ...prev,
        roster: {
          ...prev.roster,
          e2Ids: e2
            ? [...prev.roster.e2Ids, operatorId]
            : prev.roster.e2Ids.filter((id) => id !== operatorId),
        },
      };
    });
  }, []);

  const toggleDisabled = useCallback((operatorId: string) => {
    setState((prev) => ({
      ...prev,
      roster: {
        ...prev.roster,
        disabledIds: toggleIdInList(prev.roster.disabledIds, operatorId),
      },
    }));
  }, []);

  const bulkSetOwned = useCallback((operatorIds: string[], owned: boolean) => {
    setState((prev) => {
      const nextOwned = new Set(prev.roster.ownedIds);
      const nextE2 = new Set(prev.roster.e2Ids);
      for (const id of operatorIds) {
        if (owned) {
          nextOwned.add(id);
        } else {
          nextOwned.delete(id);
          nextE2.delete(id);
        }
      }
      return {
        ...prev,
        roster: {
          ...prev.roster,
          ownedIds: Array.from(nextOwned),
          e2Ids: Array.from(nextE2),
        },
      };
    });
  }, []);

  const bulkSetE2 = useCallback((operatorIds: string[], e2: boolean) => {
    setState((prev) => {
      const next = new Set(prev.roster.e2Ids);
      for (const id of operatorIds) {
        if (e2) next.add(id);
        else next.delete(id);
      }
      return {
        ...prev,
        roster: {
          ...prev.roster,
          e2Ids: Array.from(next),
        },
      };
    });
  }, []);

  const bulkSetDisabled = useCallback((operatorIds: string[], disabled: boolean) => {
    setState((prev) => {
      const next = new Set(prev.roster.disabledIds);
      for (const id of operatorIds) {
        if (disabled) next.add(id);
        else next.delete(id);
      }
      return {
        ...prev,
        roster: {
          ...prev.roster,
          disabledIds: Array.from(next),
        },
      };
    });
  }, []);

  const exportBackup = useCallback(() => exportCompanionStateJson(stateRef.current), []);

  const importBackup = useCallback((jsonText: string) => {
    const next = importCompanionStateJson(jsonText);
    setState(next);
  }, []);

  const resetAll = useCallback(() => {
    setState(resetCompanionState());
  }, []);

  const value = useMemo(
    () => ({
      state,
      ownedSet,
      disabledSet,
      e2Set,
      ownedOperators,
      activeRosterOperators,
      updateAppearance,
      updateModeSettings,
      toggleOwned,
      setOwned,
      toggleE2,
      setE2,
      toggleDisabled,
      bulkSetOwned,
      bulkSetE2,
      bulkSetDisabled,
      exportBackup,
      importBackup,
      resetAll,
    }),
    [
      state,
      ownedSet,
      disabledSet,
      e2Set,
      ownedOperators,
      activeRosterOperators,
      updateAppearance,
      updateModeSettings,
      toggleOwned,
      setOwned,
      toggleE2,
      setE2,
      toggleDisabled,
      bulkSetOwned,
      bulkSetE2,
      bulkSetDisabled,
      exportBackup,
      importBackup,
      resetAll,
    ],
  );

  return <CompanionContext.Provider value={value}>{children}</CompanionContext.Provider>;
}

export function useCompanion(): CompanionContextValue {
  const ctx = useContext(CompanionContext);
  if (!ctx) {
    throw new Error('useCompanion must be used within a CompanionProvider');
  }
  return ctx;
}
