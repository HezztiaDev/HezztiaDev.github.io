import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpCircle,
  Check,
  Dices,
  Lock,
  RefreshCw,
  RotateCcw,
  Search,
  Unlock,
  X,
} from 'lucide-react';
import isThemesData from '../../../data/is-themes.json';
import { useCompanion } from '../../../app/CompanionContext';
import { ALL_OPERATORS, PROFESSIONS } from '../../../core/operators/catalog';
import { RARITY_COLORS } from '../../../core/assets/operatorAssets';
import type { Operator, Profession } from '../../../core/operators/types';
import { calculateOperatorHopeCost, getStartingHope } from '../../../core/is/hopeCalculator';
import {
  generateOpeningTrio,
  getRarityWeightsForHope,
  pickMidRunOperator,
  type MidRunPickResult,
  type OpeningTrioResult,
} from '../../../core/is/openingPicker';
import type { ISTheme, ISThemeId } from '../../../core/is/types';
import { ChamferCard } from '../../../components/ChamferCard';
import { OperatorPortrait } from '../../../components/OperatorPortrait';
import { ProfessionIcon } from '../../../components/ProfessionIcon';
import { StatusBadge } from '../../../components/StatusBadge';
import { TacticalButton } from '../../../components/TacticalButton';

const IS_THEMES = isThemesData as ISTheme[];
const OPERATORS_BY_ID = new Map(ALL_OPERATORS.map((op) => [op.id, op]));

interface RecruitedEntry {
  operatorId: string;
  upgraded: boolean;
}

type RunPhase = 'squad' | 'opening' | 'mid-run';
type PoolSource = 'active-roster' | 'full-roster' | 'full-catalog';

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
  const [poolSource, setPoolSource] = useState<PoolSource>('full-catalog');

  const [vouchers, setVouchers] = useState<[Profession, Profession, Profession]>(
    activeTheme.openingVoucherSets[0].professions,
  );
  const [trioResult, setTrioResult] = useState<OpeningTrioResult | null>(null);
  const [lockedIndices, setLockedIndices] = useState<Set<number>>(new Set());

  // Mid-run quick picker
  const [midRunProfession, setMidRunProfession] = useState<Profession>('Guard');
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
  const [recruitSearchQuery, setRecruitSearchQuery] = useState('');
  const [selectedToAdd, setSelectedToAdd] = useState<Set<string>>(new Set());

  const modalFilteredOperators = useMemo(() => {
    if (!isRecruitModalOpen) return [];
    const q = recruitSearchQuery.trim().toLowerCase();
    if (!q) return ALL_OPERATORS;
    return ALL_OPERATORS.filter((op) => op.name.toLowerCase().includes(q));
  }, [isRecruitModalOpen, recruitSearchQuery]);

  const activeSquad = useMemo(
    () =>
      selectedSquadId
        ? activeTheme.squads.find((s) => s.id === selectedSquadId) ?? null
        : null,
    [activeTheme, selectedSquadId],
  );

  const startingHope = getStartingHope(activeTheme.baseStartingHope, activeSquad);

  const pool = useMemo(() => {
    if (poolSource === 'active-roster') return activeRosterOperators;
    if (poolSource === 'full-roster') return ownedOperators;
    return ALL_OPERATORS;
  }, [poolSource, activeRosterOperators, ownedOperators]);

  const midRunRarityPercentages = useMemo(() => {
    const basePool = allowNotObtained ? ALL_OPERATORS : pool;
    const eligible = basePool.filter((op) => {
      if (op.profession !== midRunProfession) return false;
      if (recruitedIdSet.has(op.id)) return false;
      if (!allowNotObtained && !ownedSet.has(op.id)) return false;
      if (!allowNonE2 && op.rarity >= 4 && !e2Set.has(op.id)) return false;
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
    let remainder = 100 - floored.reduce((a, b) => a + b, 0);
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
    allowNotObtained,
    allowNonE2,
    pool,
    midRunProfession,
    recruitedIdSet,
    ownedSet,
    e2Set,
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
  };

  const handleSelectSquad = (squadId: string) => {
    clearRollTimers();
    setRollingSquadId(null);
    setFlashingSquadId(null);
    updateModeSettings('integrated-strategies', { selectedSquadId: squadId });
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
    updateModeSettings('integrated-strategies', { selectedSquadId: picked.id });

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
      const pool = enabled.filter(
        (s) => s.id !== prevId && (!isLastRollStep || s.id !== picked.id),
      );
      const fallbackPool = pool.length > 0 ? pool : enabled;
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
    for (const slot of trioResult.slots) {
      if (slot.operator && !recruitedIdSet.has(slot.operator.id)) {
        additions.push({ operatorId: slot.operator.id, upgraded: false });
      }
    }
    updateModeSettings('integrated-strategies', {
      recruited: additions.length > 0 ? [...recruitedEntries, ...additions] : recruitedEntries,
      runPhase: 'mid-run',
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
    const basePool = allowNotObtained ? ALL_OPERATORS : pool;
    const filteredPool = basePool.filter((op) => {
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

    const excludeIds = new Set(recruitedIdSet);
    if (overrides?.excludeId) {
      excludeIds.add(overrides.excludeId);
    }

    const upgradableOperators = recruitedEntries
      .filter((entry) => !entry.upgraded && entry.operatorId !== overrides?.excludeId)
      .map((entry) => OPERATORS_BY_ID.get(entry.operatorId))
      .filter((op): op is Operator => Boolean(op && op.rarity >= 4));

    const res = pickMidRunOperator(
      filteredPool,
      midRunProfession,
      midRunHope,
      activeSquad,
      activeTheme.hopeCosts,
      Math.random,
      {
        excludeIds,
        upgradableOperators,
      },
    );
    if (!res) {
      setMidRunPick(null);
      setMidRunWarning(`No ${midRunProfession} operator available within ${midRunHope} Hope.`);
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

  const handleClearRun = () => {
    updateModeSettings('integrated-strategies', {
      recruited: [],
      selectedSquadId: null,
      runPhase: 'squad',
    });
    setTrioResult(null);
    setLockedIndices(new Set());
    setMidRunPick(null);
    setMidRunWarning(null);
    setDecisionRoll(null);
  };

  const handleRollDecision = (max: number) => {
    const value = Math.floor(Math.random() * max) + 1;
    setDecisionRoll((prev) => ({
      value,
      max,
      rollId: (prev?.rollId ?? 0) + 1,
    }));
  };

  const handleToggleSelectToAdd = (operatorId: string) => {
    setSelectedToAdd((prev) => {
      const next = new Set(prev);
      if (next.has(operatorId)) next.delete(operatorId);
      else next.add(operatorId);
      return next;
    });
  };

  const closeRecruitModal = () => {
    setSelectedToAdd(new Set());
    setRecruitSearchQuery('');
    setIsRecruitModalOpen(false);
  };

  const handleAddSelectedToRecruited = () => {
    const additions: RecruitedEntry[] = [];
    for (const id of selectedToAdd) {
      if (!recruitedIdSet.has(id)) {
        additions.push({ operatorId: id, upgraded: false });
      }
    }
    if (additions.length > 0) {
      updateModeSettings('integrated-strategies', {
        recruited: [...recruitedEntries, ...additions],
      });
    }
    closeRecruitModal();
  };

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
        className="chamfer-card relative border bg-[#12161E]/85 backdrop-blur-md shadow-xl transition-colors duration-300"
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
          <span className="inline-flex items-center border border-amber-400/60 bg-amber-400/15 px-2.5 py-0.5 font-mono text-xs font-bold uppercase tracking-widest text-amber-300 shadow-[0_0_10px_rgba(251,191,36,0.15)]">
            START HOPE: {startingHope}
          </span>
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

          {/* 3-Step Run Progress Bar */}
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
                <div
                  key={step.id}
                  className={`border px-2.5 py-1.5 text-center font-mono text-[11px] font-semibold uppercase tracking-wider transition-colors ${
                    isCurrent
                      ? 'border-cyan-400/70 bg-cyan-500/15 text-cyan-200'
                      : 'border-white/10 bg-black/25 text-slate-500'
                  }`}
                >
                  {step.label}
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Step 1: Tactical Squad Selection */}
      {runPhase === 'squad' && (
        <ChamferCard
          title="Tactical Squad"
          rightSlot={
            <div className="flex flex-wrap items-center gap-2">
              {hasDisabledSquadInTheme && (
                <TacticalButton variant="secondary" onClick={handleEnableAllSquads}>
                  <Check className="h-4 w-4" />
                  Enable All
                </TacticalButton>
              )}
              <TacticalButton variant="secondary" onClick={handleRandomizeSquad}>
                <Dices className="h-4 w-4" />
                Randomize Squad
              </TacticalButton>
              <TacticalButton
                variant="primary"
                disabled={!activeSquad}
                onClick={() => setRunPhase('opening')}
              >
                Next: Opening Vouchers
                <ArrowRight className="h-4 w-4" />
              </TacticalButton>
            </div>
          }
        >
          <div className="space-y-4">
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {activeTheme.squads.map((squad) => {
                const isSelected = squad.id === activeSquad?.id;
                const isVisuallySelected = squad.id === (rollingSquadId ?? activeSquad?.id);
                const isBlinking = squad.id === flashingSquadId;
                const isDisabled = disabledSquadIds.has(squad.id);
                return (
                  <div
                    key={squad.id}
                    data-testid={isSelected ? 'active-is-squad' : `squad-option-${squad.id}`}
                    className={`chamfer-sm flex flex-col justify-between border p-3 transition-all ${
                      isDisabled
                        ? 'border-dashed border-red-500/45 bg-[#160B0E]/80 opacity-60'
                        : isVisuallySelected
                          ? 'bg-[#1B222E] ring-1'
                          : 'border-white/10 bg-black/45 opacity-55 hover:bg-white/5 hover:opacity-85'
                    } ${isBlinking ? 'animate-squad-blink' : ''}`}
                    style={
                      !isDisabled && isVisuallySelected
                        ? {
                            borderColor: activeTheme.accentColor,
                            boxShadow: `0 0 22px ${activeTheme.accentColor}55`,
                          }
                        : undefined
                    }
                  >
                    <button
                      type="button"
                      onClick={() => handleSelectSquad(squad.id)}
                      className={`flex cursor-pointer items-start gap-3 text-left ${isDisabled ? 'grayscale' : ''}`}
                    >
                      <img
                        src={`${import.meta.env.BASE_URL}${squad.iconPath}`}
                        alt={squad.name}
                        className="h-12 w-12 shrink-0"
                      />
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <p
                            className={`font-mono text-xs font-bold ${
                              isDisabled ? 'text-slate-400 line-through' : 'text-slate-100'
                            }`}
                          >
                            {squad.name}
                          </p>
                          {isDisabled && (
                            <span className="border border-red-500/40 bg-red-500/15 px-1.5 py-0.5 font-mono text-[9px] font-bold uppercase text-red-300">
                              Excluded
                            </span>
                          )}
                        </div>
                        <p className="mt-1 text-xs text-slate-400">{squad.effectSummary}</p>
                      </div>
                    </button>
                    <div className="mt-2 flex items-center justify-between border-t border-white/10 pt-2">
                      <span
                        className={`font-mono text-[10px] ${
                          isDisabled ? 'text-slate-500' : 'text-cyan-300'
                        }`}
                      >
                        {squad.hopeBonus > 0
                          ? `+${squad.hopeBonus} Hope`
                          : squad.discountedProfessions.length > 0
                            ? `-${squad.discountAmount} Hope (${squad.discountedProfessions.join('/')})`
                            : 'Standard'}
                      </span>
                      <button
                        type="button"
                        onClick={() => toggleSquadEnabled(squad.id)}
                        className={`cursor-pointer border px-2 py-0.5 font-mono text-[10px] font-semibold uppercase transition-colors ${
                          isDisabled
                            ? 'border-emerald-400/50 bg-emerald-500/15 text-emerald-300 hover:bg-emerald-500/25'
                            : 'border-white/15 bg-black/30 text-slate-300 hover:border-red-400/60 hover:text-red-300'
                        }`}
                      >
                        {isDisabled ? 'Enable' : 'Exclude'}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/10 pt-3">
              <span className="font-mono text-xs text-slate-400">
                {activeSquad ? `Selected: ${activeSquad.name}` : 'Select a Tactical Squad or roll one randomly.'}
              </span>
            </div>
          </div>
        </ChamferCard>
      )}

      {/* Step 2: Opening Recruitment Engine */}
      {runPhase === 'opening' && (
        <ChamferCard
          title="Opening Recruitment Decision"
          accent="amber"
          rightSlot={
            <div className="flex flex-wrap items-center gap-2">
              {activeSquad && <StatusBadge label={activeSquad.name} tone="cyan" />}
              <TacticalButton variant="secondary" onClick={() => setRunPhase('squad')}>
                <ArrowLeft className="h-4 w-4" />
                Change Squad
              </TacticalButton>
            </div>
          }
        >
        <div className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="space-y-1 text-xs">
              <span className="font-mono text-slate-400">Operator Pool</span>
              <select
                aria-label="IS Operator Pool"
                value={poolSource}
                onChange={(e) => setPoolSource(e.target.value as PoolSource)}
                className="min-h-[44px] w-full border border-white/15 bg-black/40 px-3 text-sm text-slate-100"
              >
                <option value="full-catalog">Full Catalog ({ALL_OPERATORS.length})</option>
                <option value="active-roster">
                  My Active Roster ({activeRosterOperators.length})
                </option>
                <option value="full-roster">My Full Roster ({ownedOperators.length})</option>
              </select>
            </label>

            <label className="space-y-1 text-xs">
              <span className="font-mono text-slate-400">Voucher Preset</span>
              <select
                aria-label="Voucher Preset"
                value={matchingPresetId}
                onChange={(e) => {
                  const found = activeTheme.openingVoucherSets.find((v) => v.id === e.target.value);
                  if (found) {
                    setVouchers(found.professions);
                    setLockedIndices(new Set());
                  }
                }}
                className="min-h-[44px] w-full border border-white/15 bg-black/40 px-3 text-sm text-slate-100"
              >
                {activeTheme.openingVoucherSets.map((preset) => (
                  <option key={preset.id} value={preset.id}>
                    {preset.name}
                  </option>
                ))}
                <option value="custom" disabled>
                  Custom Vouchers
                </option>
              </select>
            </label>
          </div>

          <div className="grid grid-cols-3 gap-2">
            {vouchers.map((prof, idx) => (
              <select
                key={idx}
                aria-label={`Voucher ${idx + 1} class`}
                value={prof}
                onChange={(e) => {
                  const next = [...vouchers] as [Profession, Profession, Profession];
                  next[idx] = e.target.value as Profession;
                  setVouchers(next);
                  setLockedIndices((prev) => {
                    const updated = new Set(prev);
                    updated.delete(idx);
                    return updated;
                  });
                }}
                className="min-h-[40px] border border-white/15 bg-black/40 px-2 text-xs text-slate-100"
              >
                {PROFESSIONS.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
            ))}
          </div>

          <div className="flex flex-wrap gap-2">
            <TacticalButton
              variant="primary"
              disabled={pool.length === 0}
              onClick={() => handleRollOpening(false)}
            >
              <Dices className="h-4 w-4" />
              Roll
            </TacticalButton>
            {trioResult && (
              <>
                <TacticalButton
                  variant="secondary"
                  disabled={pool.length === 0}
                  onClick={() => handleRollOpening(true)}
                >
                  <RefreshCw className="h-4 w-4" />
                  Re-roll Unlocked
                </TacticalButton>
                <TacticalButton
                  variant="primary"
                  onClick={handleConfirmOpeningTrio}
                >
                  <Check className="h-4 w-4" />
                  {isOpeningConfirmed ? 'Continue to Mid-Run' : 'Confirm Choice'}
                </TacticalButton>
              </>
            )}
            <TacticalButton variant="secondary" onClick={() => setRunPhase('mid-run')}>
              Skip to Mid-Run
              <ArrowRight className="h-4 w-4" />
            </TacticalButton>
          </div>

          {trioResult && (
            <div className="space-y-3 border-t border-white/10 pt-4">
              <div className="flex flex-wrap items-center gap-3 font-mono text-xs">
                <StatusBadge label={`HOPE: ${trioResult.totalHopeSpent} / ${startingHope}`} tone="amber" />
              </div>

              {trioResult.warnings.length > 0 && (
                <div role="alert" className="border border-amber-400/40 bg-amber-500/10 p-2.5 text-xs text-amber-200">
                  {trioResult.warnings.map((w) => (
                    <p key={w}>{w}</p>
                  ))}
                </div>
              )}

              <div className="grid gap-3 sm:grid-cols-3">
                {trioResult.slots.map((slot, idx) => {
                  const op = slot.operator;
                  const isLocked = lockedIndices.has(idx);
                  if (!op) {
                    return (
                      <div
                        key={idx}
                        className="flex min-h-[140px] items-center justify-center border border-dashed border-white/15 bg-black/30 p-4 font-mono text-xs text-slate-500"
                      >
                        No {slot.profession} in budget
                      </div>
                    );
                  }
                  const rarityStyle = RARITY_COLORS[op.rarity];
                  return (
                    <div
                      key={`${op.id}-${idx}`}
                      className={`chamfer-sm flex items-center gap-3 border bg-black/40 p-2.5 ${
                        isLocked ? 'border-cyan-400 ring-1 ring-cyan-400/40' : rarityStyle.border
                      }`}
                    >
                      <div className="h-16 w-16 shrink-0 overflow-hidden bg-black/50">
                        <OperatorPortrait operatorId={op.id} operatorName={op.name} />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="truncate font-mono text-xs font-bold text-slate-100">
                          {op.name}
                        </p>
                        <p className="flex items-center gap-1 font-mono text-[10px] text-slate-400">
                          <span>{op.rarity}★</span>
                          <ProfessionIcon profession={op.profession} className="h-3 w-3" />
                          <span>· {slot.hopeCost} Hope</span>
                        </p>
                        <div className="mt-1.5 flex flex-wrap gap-1.5">
                          <button
                            type="button"
                            onClick={() =>
                              setLockedIndices((prev) => {
                                const next = new Set(prev);
                                if (next.has(idx)) next.delete(idx);
                                else next.add(idx);
                                return next;
                              })
                            }
                            className="inline-flex cursor-pointer items-center gap-1 border border-white/15 px-2 py-1 font-mono text-[10px] text-slate-300 hover:border-cyan-400"
                          >
                            {isLocked ? (
                              <>
                                <Lock className="h-3 w-3 text-cyan-300" /> Locked
                              </>
                            ) : (
                              <>
                                <Unlock className="h-3 w-3" /> Lock
                              </>
                            )}
                          </button>
                          {op.rarity >= 4 && (
                            <button
                              type="button"
                              onClick={() => handleOpeningNoE2AndReroll(idx, op.id)}
                              className="inline-flex cursor-pointer items-center gap-1 border border-amber-400/50 bg-amber-500/10 px-2 py-1 font-mono text-[10px] font-bold text-amber-300 hover:bg-amber-500/20"
                            >
                              NO E2
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => handleOpeningNotObtainedAndReroll(idx, op.id)}
                            className="inline-flex cursor-pointer items-center gap-1 border border-rose-500/60 bg-rose-500/15 px-2 py-1 font-mono text-[10px] font-bold text-rose-300 hover:bg-rose-500/25"
                          >
                            <X className="h-3 w-3" />
                            NOT OBTAINED
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </ChamferCard>
      )}

      {/* Step 3: Mid-Run Tools & Recruited Operators */}
      {runPhase === 'mid-run' && (
      <>
      {activeSquad && (
        <div className="flex flex-wrap items-center justify-between gap-2 border border-white/10 bg-[#12161E]/85 px-4 py-2.5">
          <div className="flex items-center gap-2.5">
            <img
              src={`${import.meta.env.BASE_URL}${activeSquad.iconPath}`}
              alt={activeSquad.name}
              className="h-8 w-8 shrink-0"
            />
            <div>
              <p className="font-mono text-xs font-bold text-slate-100">{activeSquad.name}</p>
              <p className="text-[11px] text-slate-400">{activeSquad.effectSummary}</p>
            </div>
          </div>
          <TacticalButton variant="secondary" onClick={() => setRunPhase('opening')}>
            <ArrowLeft className="h-4 w-4" />
            Opening Vouchers
          </TacticalButton>
        </div>
      )}

      {/* Voucher Picker */}
      <ChamferCard title="Voucher Picker">
        <div className="space-y-4">
          <div className="space-y-1.5">
            <span className="block font-mono text-xs text-slate-400">Voucher Class</span>
            <div className="flex flex-wrap gap-2" role="group" aria-label="Mid-run voucher class">
              {PROFESSIONS.map((p) => {
                const selected = midRunProfession === p;
                return (
                  <button
                    key={p}
                    type="button"
                    aria-label={p}
                    aria-pressed={selected}
                    title={p}
                    onClick={() => setMidRunProfession(p)}
                    className={`chamfer-sm flex min-h-[44px] min-w-[44px] cursor-pointer items-center justify-center border px-2.5 py-1.5 transition-all ${
                      selected
                        ? 'border-cyan-400 bg-cyan-500/20 ring-1 ring-cyan-400/50'
                        : 'border-white/15 bg-black/40 hover:border-white/35 hover:bg-white/5'
                    }`}
                  >
                    <ProfessionIcon profession={p} className="h-6 w-6" />
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-1.5">
            <span className="block font-mono text-xs text-slate-400">Available Hope</span>
            <div className="flex flex-wrap gap-1.5" role="group" aria-label="Available Hope">
              {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map((h) => {
                const selected = midRunHope === h;
                const label = h === 12 ? '12+' : String(h);
                return (
                  <button
                    key={h}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => setMidRunHope(h)}
                    className={`min-h-[40px] min-w-[40px] cursor-pointer border px-2.5 py-1 font-mono text-xs font-bold transition-all ${
                      selected
                        ? 'border-amber-400 bg-amber-500/20 text-amber-200 ring-1 ring-amber-400/50'
                        : 'border-white/15 bg-black/40 text-slate-300 hover:border-white/35 hover:bg-white/5'
                    }`}
                  >
                    {label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-4">
            <TacticalButton variant="secondary" onClick={handleMidRunPick}>
              <Dices className="h-4 w-4" />
              Pick Operator
            </TacticalButton>

            <div className="flex flex-wrap gap-4 text-xs text-slate-300">
              <label className="inline-flex cursor-pointer items-center gap-2 font-mono">
                <input
                  type="checkbox"
                  checked={allowNonE2}
                  onChange={(e) => setAllowNonE2(e.target.checked)}
                  className="h-4 w-4 accent-[#0098DC]"
                />
                Allow Non-E2
              </label>
              <label className="inline-flex cursor-pointer items-center gap-2 font-mono">
                <input
                  type="checkbox"
                  checked={allowNotObtained}
                  onChange={(e) => setAllowNotObtained(e.target.checked)}
                  className="h-4 w-4 accent-[#0098DC]"
                />
                Allow Not Obtained
              </label>
            </div>
          </div>

          {/* Fixed-size Rarity Probability Bar */}
          <div className="space-y-1.5 border-t border-white/10 pt-3">
            <div
              data-testid="rarity-probability-bar"
              className="flex h-3 w-full overflow-hidden border border-white/15 bg-black/50"
            >
              <div
                style={{ width: `${midRunRarityPercentages.low}%` }}
                className="h-full bg-cyan-400 transition-all duration-300"
                title={`≤3★: ${midRunRarityPercentages.low}%`}
              />
              <div
                style={{ width: `${midRunRarityPercentages['4']}%` }}
                className="h-full bg-purple-400 transition-all duration-300"
                title={`4★: ${midRunRarityPercentages['4']}%`}
              />
              <div
                style={{ width: `${midRunRarityPercentages['5']}%` }}
                className="h-full bg-amber-400 transition-all duration-300"
                title={`5★: ${midRunRarityPercentages['5']}%`}
              />
              <div
                style={{ width: `${midRunRarityPercentages['6']}%` }}
                className="h-full bg-orange-500 transition-all duration-300"
                title={`6★: ${midRunRarityPercentages['6']}%`}
              />
            </div>
            <div className="flex flex-wrap gap-3 font-mono text-[10px] text-slate-300">
              <span className="inline-flex items-center gap-1">
                <span className="inline-block h-2 w-2 bg-cyan-400" />
                ≤3★: {midRunRarityPercentages.low}%
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="inline-block h-2 w-2 bg-purple-400" />
                4★: {midRunRarityPercentages['4']}%
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="inline-block h-2 w-2 bg-amber-400" />
                5★: {midRunRarityPercentages['5']}%
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="inline-block h-2 w-2 bg-orange-500" />
                6★: {midRunRarityPercentages['6']}%
              </span>
            </div>
          </div>
        </div>

        {midRunWarning && (
          <p className="mt-3 font-mono text-xs text-amber-300">{midRunWarning}</p>
        )}

        {midRunPick && (
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border border-cyan-400/40 bg-black/40 p-3">
            <div className="flex items-center gap-3">
              <div className="h-14 w-14 shrink-0 overflow-hidden">
                <OperatorPortrait
                  operatorId={midRunPick.operator.id}
                  operatorName={midRunPick.operator.name}
                />
              </div>
              <div>
                <div className="mb-1 flex flex-wrap items-center gap-2">
                  <StatusBadge
                    label={midRunPick.action === 'upgrade' ? 'PROMOTE EXISTING' : 'NEW RECRUIT'}
                    tone={midRunPick.action === 'upgrade' ? 'amber' : 'cyan'}
                  />
                </div>
                <p className="font-mono text-sm font-bold text-slate-100">
                  {midRunPick.operator.name}
                </p>
                <p className="font-mono text-xs text-cyan-300">
                  {midRunPick.operator.rarity}★ {midRunPick.operator.profession}
                  {midRunPick.action === 'recruit' ? ` · Cost: ${midRunPick.hopeCost} Hope` : ' · Promotion'}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {midRunPick.action === 'recruit' ? (
                <button
                  type="button"
                  onClick={() => handleRecruitOperator(midRunPick.operator.id)}
                  disabled={recruitedIdSet.has(midRunPick.operator.id)}
                  className="inline-flex min-h-[36px] cursor-pointer items-center gap-1 border border-cyan-400/60 bg-cyan-500/15 px-2.5 py-1 font-mono text-[11px] font-bold text-cyan-200 hover:bg-cyan-500/25 disabled:cursor-default disabled:opacity-50"
                >
                  <Check className="h-3.5 w-3.5" />
                  {recruitedIdSet.has(midRunPick.operator.id) ? 'Confirmed' : 'Confirm Choice'}
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => handleSetUpgraded(midRunPick.operator.id, true)}
                  disabled={recruitedEntries.some(
                    (e) => e.operatorId === midRunPick.operator.id && e.upgraded,
                  )}
                  className="inline-flex min-h-[36px] cursor-pointer items-center gap-1 border border-amber-400/60 bg-amber-500/15 px-2.5 py-1 font-mono text-[11px] font-bold text-amber-200 hover:bg-amber-500/25 disabled:cursor-default disabled:opacity-50"
                >
                  <ArrowUpCircle className="h-3.5 w-3.5" />
                  {recruitedEntries.some(
                    (e) => e.operatorId === midRunPick.operator.id && e.upgraded,
                  )
                    ? 'Confirmed'
                    : 'Confirm Choice'}
                </button>
              )}

              {midRunPick.operator.rarity >= 4 && (
                <button
                  type="button"
                  onClick={() => handleMarkNoE2AndReroll(midRunPick.operator.id)}
                  className="inline-flex min-h-[36px] cursor-pointer items-center gap-1 border border-amber-400/50 bg-amber-500/10 px-2.5 py-1 font-mono text-[11px] font-bold text-amber-300 hover:bg-amber-500/20"
                >
                  NO E2
                </button>
              )}

              <button
                type="button"
                onClick={() => handleMarkNotObtainedAndReroll(midRunPick.operator.id)}
                className="inline-flex min-h-[36px] cursor-pointer items-center gap-1 border border-rose-500/60 bg-rose-500/15 px-2.5 py-1 font-mono text-[11px] font-bold text-rose-300 hover:bg-rose-500/25"
              >
                <X className="h-3.5 w-3.5" />
                NOT OBTAINED
              </button>
            </div>
          </div>
        )}
      </ChamferCard>

      {/* Decision Dice */}
      <ChamferCard title="Decision Dice">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap gap-2">
            {[2, 3, 4, 5, 6].map((max) => (
              <TacticalButton
                key={max}
                variant="secondary"
                aria-label={`Roll 1 to ${max}`}
                onClick={() => handleRollDecision(max)}
              >
                <Dices className="h-4 w-4" />
                1–{max}
              </TacticalButton>
            ))}
          </div>

          <div className="relative flex min-h-[96px] min-w-[180px] items-center justify-center overflow-hidden border border-white/15 bg-black/45 px-6 py-3">
            {decisionRoll ? (
              <div
                key={decisionRoll.rollId}
                data-testid="decision-roll-result"
                className="relative flex flex-col items-center justify-center"
              >
                <span
                  aria-hidden="true"
                  className="animate-wave-ripple pointer-events-none absolute h-16 w-16 rounded-full border-2"
                  style={{ borderColor: activeTheme.accentColor }}
                />
                <div
                  className="animate-dice-tumble flex h-16 w-16 items-center justify-center border-2 bg-[#12161E] shadow-lg"
                  style={{
                    borderColor: activeTheme.accentColor,
                    boxShadow: `0 0 18px ${activeTheme.accentColor}44`,
                  }}
                >
                  <span
                    className="font-display text-5xl font-extrabold leading-none"
                    style={{ color: activeTheme.accentColor }}
                  >
                    {decisionRoll.value}
                  </span>
                </div>
              </div>
            ) : (
              <span className="font-mono text-xs text-slate-500">
                Choose 1–2 .. 1–6 to roll
              </span>
            )}
          </div>
        </div>
      </ChamferCard>

      {/* Recruited Operators in Current Run */}
      <ChamferCard
        title="Recruited Operators"
        accent="cyan"
        rightSlot={
          <div className="flex items-center gap-2">
            <StatusBadge label={`${recruitedEntries.length} RECRUITED`} tone="cyan" />
            <TacticalButton
              variant="secondary"
              aria-label="Search operators to add"
              title="Search & add operators"
              onClick={() => setIsRecruitModalOpen(true)}
            >
              <Search className="h-4 w-4" />
            </TacticalButton>
            <TacticalButton variant="danger" onClick={handleClearRun}>
              <RotateCcw className="h-4 w-4" />
              New Run
            </TacticalButton>
          </div>
        }
      >
        {recruitedEntries.length === 0 ? (
          <div className="chamfer-sm border border-dashed border-white/15 bg-black/30 p-4 text-center font-mono text-xs text-slate-400">
            No operators recruited in this run yet. Pick an operator above and mark it as{' '}
            <span className="text-slate-200">Recruit</span>.
          </div>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {recruitedEntries.map((entry) => {
              const op = OPERATORS_BY_ID.get(entry.operatorId);
              if (!op) return null;
              const rarityStyle = RARITY_COLORS[op.rarity];
              return (
                <div
                  key={op.id}
                  data-testid={`recruited-op-${op.id}`}
                  className={`chamfer-sm relative flex items-center gap-3 border bg-black/40 p-2.5 ${rarityStyle.border}`}
                >
                  <button
                    type="button"
                    onClick={() => handleUnrecruitOperator(op.id)}
                    aria-label={`Remove ${op.name}`}
                    title="Remove from recruited list"
                    className="absolute top-2 right-2 inline-flex cursor-pointer items-center justify-center border border-rose-500/50 bg-rose-500/10 p-1 text-rose-300 hover:bg-rose-500/20"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                  <div className="h-14 w-14 shrink-0 overflow-hidden bg-black/50">
                    <OperatorPortrait operatorId={op.id} operatorName={op.name} />
                  </div>
                  <div className="min-w-0 flex-1 pr-7">
                    <p className="truncate font-mono text-xs font-bold text-slate-100">{op.name}</p>
                    <p className="flex items-center gap-1 font-mono text-[10px] text-slate-400">
                      <span>{op.rarity}★</span>
                      <ProfessionIcon profession={op.profession} className="h-3 w-3" />
                      <span>{op.profession}</span>
                    </p>
                    {op.rarity >= 4 && (
                      <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleSetUpgraded(op.id, !entry.upgraded)}
                          aria-pressed={entry.upgraded}
                          className={`inline-flex cursor-pointer items-center gap-1 border px-2 py-0.5 font-mono text-[10px] font-semibold ${
                            entry.upgraded
                              ? 'border-amber-400/70 bg-amber-500/20 text-amber-200'
                              : 'border-white/15 bg-black/30 text-slate-400 hover:border-amber-400/50 hover:text-amber-200'
                          }`}
                        >
                          <ArrowUpCircle className="h-3 w-3" />
                          {entry.upgraded ? 'Upgraded' : 'Not Upgraded'}
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </ChamferCard>
      </>
      )}

      {/* Floating Operator Search Modal for Recruited Operators */}
      {isRecruitModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Add operators to recruited list"
          onKeyDown={(e) => {
            if (e.key === 'Escape') closeRecruitModal();
          }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
        >
          <div className="flex max-h-[85vh] w-full max-w-3xl flex-col border border-cyan-400/40 bg-[#12161E] shadow-2xl">
            <header className="flex items-center justify-between border-b border-white/10 bg-[#1B1D22] px-4 py-3">
              <div className="flex items-center gap-2">
                <Search className="h-4 w-4 text-cyan-300" />
                <h3 className="font-mono text-sm font-bold uppercase tracking-wider text-slate-100">
                  Add Operators to Run
                </h3>
              </div>
              <button
                type="button"
                aria-label="Close operator search"
                onClick={closeRecruitModal}
                className="inline-flex h-8 w-8 cursor-pointer items-center justify-center border border-white/15 text-slate-300 hover:border-cyan-400 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </header>

            <div className="border-b border-white/10 p-3">
              <label className="relative block">
                <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  aria-label="Search operator by name"
                  placeholder="Search operator by name..."
                  value={recruitSearchQuery}
                  onChange={(e) => setRecruitSearchQuery(e.target.value)}
                  className="min-h-[42px] w-full border border-white/15 bg-black/40 pr-3 pl-9 text-sm text-slate-100 placeholder:text-slate-500 focus:border-cyan-400 focus:outline-none"
                />
              </label>
            </div>

            <div className="flex-1 overflow-y-auto p-3">
              {modalFilteredOperators.length === 0 ? (
                <p className="py-8 text-center font-mono text-xs text-slate-400">
                  No operators match "{recruitSearchQuery}".
                </p>
              ) : (
                <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                  {modalFilteredOperators.map((op) => {
                    const alreadyRecruited = recruitedIdSet.has(op.id);
                    const isSelected = selectedToAdd.has(op.id);
                    const rarityStyle = RARITY_COLORS[op.rarity];
                    return (
                      <button
                        key={op.id}
                        type="button"
                        disabled={alreadyRecruited}
                        onClick={() => handleToggleSelectToAdd(op.id)}
                        aria-pressed={isSelected}
                        className={`chamfer-sm flex cursor-pointer items-center gap-2.5 border p-2 text-left transition-all disabled:cursor-not-allowed disabled:opacity-45 ${
                          isSelected
                            ? 'border-cyan-400 bg-cyan-500/15 ring-1 ring-cyan-400/50'
                            : `${rarityStyle.border} bg-black/40 hover:bg-white/5`
                        }`}
                      >
                        <div className="h-12 w-12 shrink-0 overflow-hidden bg-black/50">
                          <OperatorPortrait operatorId={op.id} operatorName={op.name} />
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="truncate font-mono text-xs font-bold text-slate-100">
                            {op.name}
                          </p>
                          <p className="flex items-center gap-1 font-mono text-[10px] text-slate-400">
                            <span>{op.rarity}★</span>
                            <ProfessionIcon profession={op.profession} className="h-3 w-3" />
                            <span>{op.profession}</span>
                          </p>
                          {alreadyRecruited ? (
                            <span className="font-mono text-[10px] text-cyan-300">Recruited</span>
                          ) : isSelected ? (
                            <span className="font-mono text-[10px] font-bold text-cyan-300">
                              Selected
                            </span>
                          ) : null}
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            <footer className="flex flex-wrap items-center justify-between gap-2 border-t border-white/10 bg-[#1B1D22] px-4 py-3">
              <span className="font-mono text-xs text-slate-300">
                {selectedToAdd.size} selected
              </span>
              <div className="flex items-center gap-2">
                <TacticalButton
                  variant="secondary"
                  onClick={closeRecruitModal}
                >
                  Cancel
                </TacticalButton>
                <TacticalButton
                  variant="primary"
                  disabled={selectedToAdd.size === 0}
                  onClick={handleAddSelectedToRecruited}
                >
                  <Check className="h-4 w-4" />
                  Add Selected
                </TacticalButton>
              </div>
            </footer>
          </div>
        </div>
      )}
    </div>
  );
}
