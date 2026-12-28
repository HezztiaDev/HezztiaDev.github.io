import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { History } from 'lucide-react';
import isThemesData from '../../../data/is-themes.json';
import { useCompanion } from '../../../app/CompanionContext';
import { ALL_OPERATORS } from '../../../core/operators/catalog';
import type { Operator, Profession, Rarity } from '../../../core/operators/types';
import { calculateOperatorHopeCost, getStartingHope } from '../../../core/is/hopeCalculator';
import {
  generateOpeningTrio,
  getRarityWeightsForHope,
  pickMidRunOperator,
  type MidRunPickResult,
  type OpeningTrioResult,
} from '../../../core/is/openingPicker';
import type { ISRunOutcome, ISRunRecord, ISTheme, ISThemeId } from '../../../core/is/types';
import { RecruitOperatorModal } from './RecruitOperatorModal';
import { NewRunConfirmModal } from './NewRunConfirmModal';
import { RunHistoryModal } from './RunHistoryModal';
import { SquadSelectionStep } from './SquadSelectionStep';
import { OpeningVouchersStep, type ISPoolSource } from './OpeningVouchersStep';
import { MidRunToolsStep, type RecruitedEntry } from './MidRunToolsStep';

const IS_THEMES = isThemesData as ISTheme[];
const OPERATORS_BY_ID = new Map(ALL_OPERATORS.map((op) => [op.id, op]));

type RunPhase = 'squad' | 'opening' | 'mid-run';

export function IntegratedStrategiesPage() {
  const {
    state,
    activeRosterOperators,
    ownedOperators,
    ownedSet,
    e2Set,
    setOwned,
    setE2,
    updateModeSettings,
  } = useCompanion();

  const savedIsSettings = (state.modeSettings['integrated-strategies'] ?? {}) as {
    themeId?: ISThemeId;
    disabledSquadIds?: string[];
    selectedSquadId?: string | null;
    recruited?: RecruitedEntry[];
    runPhase?: RunPhase;
    currentRunStartedAt?: string | null;
    currentRunOpeningIds?: string[];
    runHistory?: ISRunRecord[];
  };

  const themeId: ISThemeId =
    savedIsSettings.themeId && IS_THEMES.some((t) => t.id === savedIsSettings.themeId)
      ? savedIsSettings.themeId
      : 'is5';

  const activeTheme = useMemo(
    () => IS_THEMES.find((t) => t.id === themeId) ?? IS_THEMES[0],
    [themeId],
  );

  const selectedSquadId = savedIsSettings.selectedSquadId ?? null;
  const disabledSquadIds = useMemo(
    () => new Set(savedIsSettings.disabledSquadIds ?? []),
    [savedIsSettings.disabledSquadIds],
  );
  const [poolSource, setPoolSource] = useState<ISPoolSource>('full-catalog');

  const [vouchers, setVouchers] = useState<[Profession, Profession, Profession]>(
    activeTheme.openingVoucherSets[0].professions,
  );
  const [trioResult, setTrioResult] = useState<OpeningTrioResult | null>(null);
  const [lockedIndices, setLockedIndices] = useState<Set<number>>(new Set());

  // Mid-run quick picker
  const [midRunProfession, setMidRunProfession] = useState<Profession>('Guard');
  const [midRunRarity, setMidRunRarity] = useState<Rarity | null>(null);
  const [midRunHope, setMidRunHope] = useState<number>(6);
  const [allowNonE2, setAllowNonE2] = useState<boolean>(true);
  const [allowNotObtained, setAllowNotObtained] = useState<boolean>(false);
  const [midRunPick, setMidRunPick] = useState<MidRunPickResult | null>(null);
  const [midRunWarning, setMidRunWarning] = useState<string | null>(null);

  // Mid-run 1-X decision dice
  const [decisionRoll, setDecisionRoll] = useState<{
    value: number;
    max: number;
    rollId: number;
  } | null>(null);

  const recruitedEntries = useMemo(
    () => (Array.isArray(savedIsSettings.recruited) ? savedIsSettings.recruited : []),
    [savedIsSettings.recruited],
  );
  const recruitedIdSet = useMemo(
    () => new Set(recruitedEntries.map((e) => e.operatorId)),
    [recruitedEntries],
  );

  const runPhase: RunPhase = savedIsSettings.runPhase
    ? savedIsSettings.runPhase
    : recruitedEntries.length > 0
      ? 'mid-run'
      : 'squad';

  const setRunPhase = (phase: RunPhase) => {
    updateModeSettings('integrated-strategies', { runPhase: phase });
  };

  // Floating operator search modal for Recruited Operators
  const [isRecruitModalOpen, setIsRecruitModalOpen] = useState(false);
  const [isNewRunConfirmOpen, setIsNewRunConfirmOpen] = useState(false);
  const [isRunHistoryOpen, setIsRunHistoryOpen] = useState(false);

  const runHistory = useMemo(
    () => (Array.isArray(savedIsSettings.runHistory) ? savedIsSettings.runHistory : []),
    [savedIsSettings.runHistory],
  );
  const currentRunStartedAt = savedIsSettings.currentRunStartedAt ?? null;
  const currentRunOpeningIds = useMemo(
    () =>
      Array.isArray(savedIsSettings.currentRunOpeningIds)
        ? savedIsSettings.currentRunOpeningIds
        : [],
    [savedIsSettings.currentRunOpeningIds],
  );

  const activeSquad = useMemo(
    () =>
      selectedSquadId
        ? activeTheme.squads.find((s) => s.id === selectedSquadId) ?? null
        : null,
    [activeTheme, selectedSquadId],
  );

  const startingHope = getStartingHope(activeTheme.baseStartingHope, activeSquad);

  const onlyE2Operators = useMemo(
    () => ownedOperators.filter((op) => op.rarity >= 4 && e2Set.has(op.id)),
    [ownedOperators, e2Set],
  );

  const pool = useMemo(() => {
    if (poolSource === 'active-roster') return activeRosterOperators;
    if (poolSource === 'full-roster') return ownedOperators;
    if (poolSource === 'only-e2') return onlyE2Operators;
    return ALL_OPERATORS;
  }, [poolSource, activeRosterOperators, ownedOperators, onlyE2Operators]);

  const getMidRunFilteredPool = useCallback(
    (overrides?: {
      ownedOverride?: { id: string; owned: boolean };
      e2Override?: { id: string; e2: boolean };
    }) => {
      const basePool = allowNotObtained ? ALL_OPERATORS : pool;
      return basePool.filter((op) => {
        const isOwned =
          overrides?.ownedOverride?.id === op.id
            ? overrides.ownedOverride.owned
            : ownedSet.has(op.id);
        if (!allowNotObtained && !isOwned) return false;

        const isE2 =
          overrides?.e2Override?.id === op.id ? overrides.e2Override.e2 : e2Set.has(op.id);
        if (!allowNonE2 && op.rarity >= 4 && !isE2) return false;

        return true;
      });
    },
    [allowNotObtained, allowNonE2, pool, ownedSet, e2Set],
  );

  const midRunRarityPercentages = useMemo(() => {
    const eligible = getMidRunFilteredPool().filter((op) => {
      if (op.profession !== midRunProfession) return false;
      if (recruitedIdSet.has(op.id)) return false;
      return calculateOperatorHopeCost(op, activeSquad, activeTheme.hopeCosts) <= midRunHope;
    });

    const hasBucket = {
      low: eligible.some((op) => op.rarity <= 3),
      '4': eligible.some((op) => op.rarity === 4),
      '5': eligible.some((op) => op.rarity === 5),
      '6': eligible.some((op) => op.rarity === 6),
    };

    const weights = getRarityWeightsForHope(midRunHope);
    const activeWeights = {
      low: hasBucket.low ? weights.low : 0,
      '4': hasBucket['4'] ? weights['4'] : 0,
      '5': hasBucket['5'] ? weights['5'] : 0,
      '6': hasBucket['6'] ? weights['6'] : 0,
    };

    const total = activeWeights.low + activeWeights['4'] + activeWeights['5'] + activeWeights['6'];
    if (total === 0) {
      return { low: 0, '4': 0, '5': 0, '6': 0 };
    }

    // Largest-remainder rounding so displayed percentages always sum to 100%
    const keys = ['low', '4', '5', '6'] as const;
    const rawPcts = keys.map((k) => (activeWeights[k] / total) * 100);
    const floored = rawPcts.map((p) => Math.floor(p));
    const remainder = 100 - floored.reduce((a, b) => a + b, 0);
    const order = keys
      .map((_, i) => ({ i, frac: rawPcts[i] - floored[i] }))
      .sort((a, b) => b.frac - a.frac);
    for (let j = 0; j < remainder; j++) {
      floored[order[j].i] += 1;
    }

    return {
      low: floored[0],
      '4': floored[1],
      '5': floored[2],
      '6': floored[3],
    };
  }, [
    getMidRunFilteredPool,
    midRunProfession,
    recruitedIdSet,
    activeSquad,
    activeTheme.hopeCosts,
    midRunHope,
  ]);

  const [rollingSquadId, setRollingSquadId] = useState<string | null>(null);
  const [flashingSquadId, setFlashingSquadId] = useState<string | null>(null);
  const rollTimersRef = useRef<number[]>([]);

  const clearRollTimers = () => {
    for (const id of rollTimersRef.current) {
      window.clearTimeout(id);
    }
    rollTimersRef.current = [];
  };

  useEffect(() => clearRollTimers, []);

  const handleSelectTheme = (nextId: ISThemeId) => {
    clearRollTimers();
    setRollingSquadId(null);
    setFlashingSquadId(null);
    updateModeSettings('integrated-strategies', {
      themeId: nextId,
      selectedSquadId: null,
      runPhase: 'squad',
    });
    const nextTheme = IS_THEMES.find((t) => t.id === nextId) ?? IS_THEMES[0];
    setVouchers(nextTheme.openingVoucherSets[0].professions);
    setTrioResult(null);
    setLockedIndices(new Set());
    setMidRunPick(null);
    setMidRunWarning(null);
    setDecisionRoll(null);
  };

  const handleSelectSquad = (squadId: string) => {
    clearRollTimers();
    setRollingSquadId(null);
    setFlashingSquadId(null);
    updateModeSettings('integrated-strategies', {
      selectedSquadId: squadId,
      currentRunStartedAt: currentRunStartedAt ?? new Date().toISOString(),
    });
  };

  const toggleSquadEnabled = (squadId: string) => {
    const next = new Set(disabledSquadIds);
    if (next.has(squadId)) {
      next.delete(squadId);
    } else {
      const enabledCount = activeTheme.squads.filter((s) => !next.has(s.id)).length;
      if (enabledCount <= 1) return;
      next.add(squadId);
    }
    updateModeSettings('integrated-strategies', { disabledSquadIds: Array.from(next) });
  };

  const hasDisabledSquadInTheme = activeTheme.squads.some((s) => disabledSquadIds.has(s.id));

  const handleEnableAllSquads = () => {
    const next = new Set(disabledSquadIds);
    for (const s of activeTheme.squads) {
      next.delete(s.id);
    }
    updateModeSettings('integrated-strategies', { disabledSquadIds: Array.from(next) });
  };

  const handleRandomizeSquad = () => {
    const enabled = activeTheme.squads.filter((s) => !disabledSquadIds.has(s.id));
    if (enabled.length === 0) return;
    const candidates =
      enabled.length > 1 && selectedSquadId
        ? enabled.filter((s) => s.id !== selectedSquadId)
        : enabled;
    const picked = candidates[Math.floor(Math.random() * candidates.length)];

    clearRollTimers();
    setFlashingSquadId(null);
    updateModeSettings('integrated-strategies', {
      selectedSquadId: picked.id,
      currentRunStartedAt: currentRunStartedAt ?? new Date().toISOString(),
    });

    if (enabled.length <= 1) {
      setFlashingSquadId(picked.id);
      const t = window.setTimeout(() => setFlashingSquadId(null), 600);
      rollTimersRef.current = [t];
      return;
    }

    // Ease-out roulette steps (~1.38s roll + 0.6s blink = ~1.98s total)
    const stepDelays = [60, 75, 95, 115, 140, 170, 210, 260];
    let prevId = selectedSquadId;
    let elapsed = 0;

    for (let i = 0; i < stepDelays.length; i += 1) {
      const isLastRollStep = i === stepDelays.length - 1;
      const stepPool = enabled.filter(
        (s) => s.id !== prevId && (!isLastRollStep || s.id !== picked.id),
      );
      const fallbackPool = stepPool.length > 0 ? stepPool : enabled;
      const stepPick = fallbackPool[Math.floor(Math.random() * fallbackPool.length)];
      prevId = stepPick.id;

      const t = window.setTimeout(() => {
        setRollingSquadId(stepPick.id);
      }, elapsed);
      rollTimersRef.current.push(t);
      elapsed += stepDelays[i];
    }

    const landTimer = window.setTimeout(() => {
      setRollingSquadId(null);
      setFlashingSquadId(picked.id);
    }, elapsed);
    const clearFlashTimer = window.setTimeout(() => {
      setFlashingSquadId(null);
    }, elapsed + 600);
    rollTimersRef.current.push(landTimer, clearFlashTimer);
  };

  const matchingPresetId = useMemo(() => {
    const found = activeTheme.openingVoucherSets.find(
      (preset) =>
        preset.professions[0] === vouchers[0] &&
        preset.professions[1] === vouchers[1] &&
        preset.professions[2] === vouchers[2],
    );
    return found ? found.id : 'custom';
  }, [activeTheme.openingVoucherSets, vouchers]);

  const handleRollOpening = (preserveLocks: boolean) => {
    const lockedSlots =
      preserveLocks && trioResult
        ? trioResult.slots.map((slot, idx) => (lockedIndices.has(idx) ? slot.operator : null))
        : undefined;

    if (!preserveLocks) {
      setLockedIndices(new Set());
    }

    const res = generateOpeningTrio(
      pool,
      vouchers,
      startingHope,
      activeSquad,
      activeTheme.hopeCosts,
      lockedSlots,
    );
    setTrioResult(res);
  };

  const rerollOpeningSlot = (slotIdx: number, excludedOperatorId: string) => {
    if (!trioResult) return;
    const lockedSlots = trioResult.slots.map((slot, idx) =>
      idx === slotIdx ? null : slot.operator,
    );
    const effectivePool = pool.filter((op) => op.id !== excludedOperatorId);
    const res = generateOpeningTrio(
      effectivePool,
      vouchers,
      startingHope,
      activeSquad,
      activeTheme.hopeCosts,
      lockedSlots,
    );
    setTrioResult(res);
  };

  const handleOpeningNoE2AndReroll = (slotIdx: number, operatorId: string) => {
    setE2(operatorId, false);
    rerollOpeningSlot(slotIdx, operatorId);
  };

  const handleOpeningNotObtainedAndReroll = (slotIdx: number, operatorId: string) => {
    setOwned(operatorId, false);
    rerollOpeningSlot(slotIdx, operatorId);
  };

  const handleConfirmOpeningTrio = () => {
    if (!trioResult) return;
    const additions: RecruitedEntry[] = [];
    const openingIds: string[] = [];
    for (const slot of trioResult.slots) {
      if (slot.operator) {
        openingIds.push(slot.operator.id);
        if (!recruitedIdSet.has(slot.operator.id)) {
          additions.push({ operatorId: slot.operator.id, upgraded: false });
        }
      }
    }
    updateModeSettings('integrated-strategies', {
      recruited: additions.length > 0 ? [...recruitedEntries, ...additions] : recruitedEntries,
      runPhase: 'mid-run',
      currentRunStartedAt: currentRunStartedAt ?? new Date().toISOString(),
      currentRunOpeningIds: openingIds,
    });
  };

  const isOpeningConfirmed = useMemo(() => {
    if (!trioResult) return false;
    const ops = trioResult.slots.map((s) => s.operator).filter((op): op is Operator => op !== null);
    return ops.length > 0 && ops.every((op) => recruitedIdSet.has(op.id));
  }, [trioResult, recruitedIdSet]);

  const runMidRunPick = (overrides?: {
    excludeId?: string;
    ownedOverride?: { id: string; owned: boolean };
    e2Override?: { id: string; e2: boolean };
  }) => {
    const filteredPool = getMidRunFilteredPool(overrides);

    const excludeIds = new Set(recruitedIdSet);
    if (overrides?.excludeId) {
      excludeIds.add(overrides.excludeId);
    }

    const upgradableOperators = recruitedEntries
      .filter((entry) => !entry.upgraded && entry.operatorId !== overrides?.excludeId)
      .map((entry) => OPERATORS_BY_ID.get(entry.operatorId))
      .filter((op): op is Operator => {
        if (!op || op.rarity < 4) return false;
        const isOwned =
          overrides?.ownedOverride?.id === op.id
            ? overrides.ownedOverride.owned
            : ownedSet.has(op.id);
        if (!allowNotObtained && !isOwned) return false;
        const isE2 =
          overrides?.e2Override?.id === op.id ? overrides.e2Override.e2 : e2Set.has(op.id);
        if (!allowNonE2 && !isE2) return false;
        return true;
      });

    const effectivePool =
      midRunRarity !== null
        ? filteredPool.filter((op) => op.rarity === midRunRarity)
        : filteredPool;
    const effectiveUpgradable =
      midRunRarity !== null
        ? upgradableOperators.filter((op) => op.rarity === midRunRarity)
        : upgradableOperators;
    const effectiveHope = midRunRarity !== null ? 99 : midRunHope;

    const res = pickMidRunOperator(
      effectivePool,
      midRunProfession,
      effectiveHope,
      activeSquad,
      activeTheme.hopeCosts,
      Math.random,
      {
        excludeIds,
        upgradableOperators: effectiveUpgradable,
      },
    );
    if (!res) {
      setMidRunPick(null);
      setMidRunWarning(
        midRunRarity !== null
          ? `No ${midRunRarity}★ ${midRunProfession} operator available in the selected pool.`
          : `No ${midRunProfession} operator available within ${midRunHope} Hope.`,
      );
      return;
    }
    setMidRunWarning(null);
    setMidRunPick(res);
  };

  const handleMidRunPick = () => {
    runMidRunPick();
  };

  const handleMarkNoE2AndReroll = (operatorId: string) => {
    setE2(operatorId, false);
    runMidRunPick({
      excludeId: operatorId,
      e2Override: { id: operatorId, e2: false },
    });
  };

  const handleMarkNotObtainedAndReroll = (operatorId: string) => {
    setOwned(operatorId, false);
    runMidRunPick({
      excludeId: operatorId,
      ownedOverride: { id: operatorId, owned: false },
    });
  };

  const handleRecruitOperator = (operatorId: string) => {
    if (recruitedIdSet.has(operatorId)) return;
    updateModeSettings('integrated-strategies', {
      recruited: [...recruitedEntries, { operatorId, upgraded: false }],
      currentRunStartedAt: currentRunStartedAt ?? new Date().toISOString(),
    });
  };

  const handleUnrecruitOperator = (operatorId: string) => {
    updateModeSettings('integrated-strategies', {
      recruited: recruitedEntries.filter((entry) => entry.operatorId !== operatorId),
    });
  };

  const handleSetUpgraded = (operatorId: string, upgraded: boolean) => {
    updateModeSettings('integrated-strategies', {
      recruited: recruitedEntries.map((entry) =>
        entry.operatorId === operatorId ? { ...entry, upgraded } : entry,
      ),
    });
  };

  const resetCurrentRunState = (nextRunHistory?: ISRunRecord[]) => {
    updateModeSettings('integrated-strategies', {
      recruited: [],
      selectedSquadId: null,
      runPhase: 'squad',
      currentRunStartedAt: null,
      currentRunOpeningIds: [],
      ...(nextRunHistory ? { runHistory: nextRunHistory } : {}),
    });
    setTrioResult(null);
    setLockedIndices(new Set());
    setMidRunPick(null);
    setMidRunWarning(null);
    setDecisionRoll(null);
  };

  const handleRequestNewRun = () => {
    setIsNewRunConfirmOpen(true);
  };

  const handleResolveNewRun = (action: ISRunOutcome | 'delete', ending: string | null) => {
    setIsNewRunConfirmOpen(false);
    if (action === 'delete') {
      resetCurrentRunState();
      return;
    }

    const record: ISRunRecord = {
      id:
        typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
          ? crypto.randomUUID()
          : `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      themeId,
      squadId: selectedSquadId,
      openingOperatorIds: currentRunOpeningIds,
      recruited: recruitedEntries,
      startedAt: currentRunStartedAt,
      endedAt: new Date().toISOString(),
      outcome: action,
      ending,
    };
    resetCurrentRunState([record, ...runHistory]);
  };

  const handleDeleteRunRecord = (runId: string) => {
    updateModeSettings('integrated-strategies', {
      runHistory: runHistory.filter((r) => r.id !== runId),
    });
  };

  const handleRollDecision = (max: number) => {
    const value = Math.floor(Math.random() * max) + 1;
    setDecisionRoll((prev) => ({
      value,
      max,
      rollId: (prev?.rollId ?? 0) + 1,
    }));
  };

  const closeRecruitModal = useCallback(() => {
    setIsRecruitModalOpen(false);
  }, []);

  const handleAddSelectedToRecruited = useCallback(
    (operatorIds: string[]) => {
      const additions: RecruitedEntry[] = [];
      for (const id of operatorIds) {
        if (!recruitedIdSet.has(id)) {
          additions.push({ operatorId: id, upgraded: false });
        }
      }
      if (additions.length > 0) {
        updateModeSettings('integrated-strategies', {
          recruited: [...recruitedEntries, ...additions],
          currentRunStartedAt: currentRunStartedAt ?? new Date().toISOString(),
        });
      }
    },
    [currentRunStartedAt, recruitedEntries, recruitedIdSet, updateModeSettings],
  );

  return (
    <div
      className="relative space-y-5"
      style={{ '--is-accent': activeTheme.accentColor } as React.CSSProperties}
    >
      {/* Dynamic IS Theme Atmospheric Glow */}
      <div
        aria-hidden="true"
        data-testid="is-theme-atmosphere"
        className="pointer-events-none fixed inset-0 -z-10 transition-all duration-500"
        style={{
          background: `radial-gradient(circle at 70% 18%, ${activeTheme.accentColor}26 0%, transparent 55%), radial-gradient(circle at 20% 80%, ${activeTheme.accentColor}14 0%, transparent 50%)`,
        }}
      />

      {/* Theme Tabs */}
      <section
        className="chamfer-card relative border bg-[#1A1C21]/85 backdrop-blur-md shadow-xl transition-colors duration-300"
        style={{ borderColor: `${activeTheme.accentColor}55` }}
      >
        <div
          className="h-1 w-full transition-colors duration-300"
          style={{ backgroundColor: activeTheme.accentColor }}
        />
        <header className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 px-4 py-3 sm:px-5">
          <h2
            className="font-mono text-sm font-bold uppercase tracking-wider transition-colors duration-300"
            style={{ color: activeTheme.accentColor }}
          >
            {activeTheme.name}
          </h2>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setIsRunHistoryOpen(true)}
              className="inline-flex h-8 cursor-pointer items-center justify-center gap-1.5 border border-[#49A4CC]/45 bg-[#2B7A9E]/20 px-3 font-mono text-xs font-bold uppercase tracking-wider text-[#BEE3F5] transition-colors hover:border-[#49A4CC] hover:bg-[#2B7A9E]/35"
            >
              <History className="h-3.5 w-3.5" />
              Run History{runHistory.length > 0 ? ` (${runHistory.length})` : ''}
            </button>
            <span className="inline-flex h-8 items-center justify-center border border-amber-400/60 bg-amber-400/15 px-3 font-mono text-xs font-bold uppercase tracking-wider text-amber-300 shadow-[0_0_10px_rgba(251,191,36,0.15)]">
              START HOPE: {startingHope}
            </span>
          </div>
        </header>
        <div className="p-4 sm:p-5">
          <div className="flex flex-wrap gap-2">
            {IS_THEMES.map((theme) => {
              const active = theme.id === themeId;
              return (
                <button
                  key={theme.id}
                  type="button"
                  onClick={() => handleSelectTheme(theme.id)}
                  className="chamfer-sm min-h-[42px] cursor-pointer border px-4 py-2 font-mono text-xs font-semibold transition-all"
                  style={
                    active
                      ? {
                          borderColor: theme.accentColor,
                          backgroundColor: `${theme.accentColor}26`,
                          color: '#f8fafc',
                          boxShadow: `0 0 12px ${theme.accentColor}33`,
                        }
                      : {
                          borderColor: 'rgba(255,255,255,0.1)',
                          backgroundColor: 'rgba(0,0,0,0.3)',
                          color: '#cbd5e1',
                        }
                  }
                >
                  {theme.shortName}
                </button>
              );
            })}
          </div>

          {/* 3-Step Run Navigation */}
          <div className="mt-4 grid grid-cols-3 gap-2 border-t border-white/10 pt-3">
            {(
              [
                { id: 'squad', label: '1. Tactical Squad' },
                { id: 'opening', label: '2. Opening Vouchers' },
                { id: 'mid-run', label: '3. Mid-Run Tools' },
              ] as const
            ).map((step) => {
              const isCurrent = runPhase === step.id;
              return (
                <button
                  key={step.id}
                  type="button"
                  aria-pressed={isCurrent}
                  onClick={() => setRunPhase(step.id)}
                  className={`cursor-pointer border px-2.5 py-2 text-center font-mono text-[11px] font-semibold uppercase tracking-wider transition-colors ${
                    isCurrent
                      ? 'border-[#49A4CC]/70 bg-[#2B7A9E]/25 text-[#BEE3F5]'
                      : 'border-white/15 bg-black/30 text-slate-300 hover:border-white/35 hover:bg-white/5 hover:text-white'
                  }`}
                >
                  {step.label}
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Step 1: Tactical Squad Selection */}
      {runPhase === 'squad' && (
        <SquadSelectionStep
          activeTheme={activeTheme}
          activeSquad={activeSquad}
          rollingSquadId={rollingSquadId}
          flashingSquadId={flashingSquadId}
          disabledSquadIds={disabledSquadIds}
          hasDisabledSquadInTheme={hasDisabledSquadInTheme}
          onSelectSquad={handleSelectSquad}
          onToggleSquadEnabled={toggleSquadEnabled}
          onEnableAllSquads={handleEnableAllSquads}
          onRandomizeSquad={handleRandomizeSquad}
          onNextStep={() => setRunPhase('opening')}
        />
      )}

      {/* Step 2: Opening Recruitment Engine */}
      {runPhase === 'opening' && (
        <OpeningVouchersStep
          activeTheme={activeTheme}
          activeSquad={activeSquad}
          startingHope={startingHope}
          poolSource={poolSource}
          poolSize={pool.length}
          onlyE2Count={onlyE2Operators.length}
          activeRosterCount={activeRosterOperators.length}
          ownedCount={ownedOperators.length}
          vouchers={vouchers}
          matchingPresetId={matchingPresetId}
          trioResult={trioResult}
          lockedIndices={lockedIndices}
          isOpeningConfirmed={isOpeningConfirmed}
          onChangePoolSource={setPoolSource}
          onSelectPreset={(professions) => {
            setVouchers(professions);
            setLockedIndices(new Set());
          }}
          onSelectVoucherProfession={(idx, p) => {
            const next = [...vouchers] as [Profession, Profession, Profession];
            next[idx] = p;
            setVouchers(next);
            setLockedIndices((prev) => {
              const updated = new Set(prev);
              updated.delete(idx);
              return updated;
            });
          }}
          onRollOpening={handleRollOpening}
          onConfirmOpeningTrio={handleConfirmOpeningTrio}
          onToggleLock={(idx) =>
            setLockedIndices((prev) => {
              const next = new Set(prev);
              if (next.has(idx)) next.delete(idx);
              else next.add(idx);
              return next;
            })
          }
          onNoE2AndReroll={handleOpeningNoE2AndReroll}
          onNotObtainedAndReroll={handleOpeningNotObtainedAndReroll}
          onBackToSquad={() => setRunPhase('squad')}
          onSkipToMidRun={() => setRunPhase('mid-run')}
        />
      )}

      {/* Step 3: Mid-Run Tools & Recruited Operators */}
      {runPhase === 'mid-run' && (
        <MidRunToolsStep
          activeTheme={activeTheme}
          activeSquad={activeSquad}
          operatorsById={OPERATORS_BY_ID}
          midRunProfession={midRunProfession}
          midRunRarity={midRunRarity}
          midRunHope={midRunHope}
          allowNonE2={allowNonE2}
          allowNotObtained={allowNotObtained}
          midRunRarityPercentages={midRunRarityPercentages}
          midRunPick={midRunPick}
          midRunWarning={midRunWarning}
          decisionRoll={decisionRoll}
          recruitedEntries={recruitedEntries}
          recruitedIdSet={recruitedIdSet}
          onBackToOpening={() => setRunPhase('opening')}
          onChangeProfession={setMidRunProfession}
          onChangeRarity={setMidRunRarity}
          onChangeHope={setMidRunHope}
          onToggleAllowNonE2={setAllowNonE2}
          onToggleAllowNotObtained={setAllowNotObtained}
          onMidRunPick={handleMidRunPick}
          onRecruitOperator={handleRecruitOperator}
          onUnrecruitOperator={handleUnrecruitOperator}
          onSetUpgraded={handleSetUpgraded}
          onMarkNoE2AndReroll={handleMarkNoE2AndReroll}
          onMarkNotObtainedAndReroll={handleMarkNotObtainedAndReroll}
          onRollDecision={handleRollDecision}
          onOpenRecruitModal={() => setIsRecruitModalOpen(true)}
          onClearRun={handleRequestNewRun}
        />
      )}

      {/* Floating Operator Search Modal for Recruited Operators */}
      <RecruitOperatorModal
        isOpen={isRecruitModalOpen}
        recruitedIdSet={recruitedIdSet}
        onAddOperators={handleAddSelectedToRecruited}
        onClose={closeRecruitModal}
      />

      {/* New Run Outcome Confirmation Modal */}
      <NewRunConfirmModal
        isOpen={isNewRunConfirmOpen}
        themeId={themeId}
        recruitedCount={recruitedEntries.length}
        squadName={activeSquad?.name ?? null}
        onResolve={handleResolveNewRun}
        onCancel={() => setIsNewRunConfirmOpen(false)}
      />

      {/* Recorded Runs History Modal */}
      <RunHistoryModal
        isOpen={isRunHistoryOpen}
        runs={runHistory}
        themes={IS_THEMES}
        operatorsById={OPERATORS_BY_ID}
        onDeleteRun={handleDeleteRunRecord}
        onClose={() => setIsRunHistoryOpen(false)}
      />
    </div>
  );
}
