import { useMemo, useState } from 'react';
import { Check, ChevronDown, ChevronUp, Copy, Dices, Lock, RefreshCw, Unlock, X } from 'lucide-react';
import { useCompanion } from '../../../app/CompanionContext';
import {
  ALL_OPERATORS,
  BRANCHES_BY_PROFESSION,
  PROFESSIONS,
  UNIQUE_FACTIONS,
  UNIQUE_TAGS,
} from '../../../core/operators/catalog';
import { getBranchDisplayName, RARITY_COLORS } from '../../../core/assets/operatorAssets';
import { DEFAULT_OPERATOR_FILTERS, filterOperators, type E2Filter } from '../../../core/operators/filters';
import type { BannerPool, Operator, Position, Profession, Rarity } from '../../../core/operators/types';
import {
  generateRandomSquad,
  rerollSingleSlot,
  type SquadPreset,
} from '../../../core/rng/squadGenerator';
import { BranchIcon } from '../../../components/BranchIcon';
import { ChamferCard } from '../../../components/ChamferCard';
import { OperatorPortrait } from '../../../components/OperatorPortrait';
import { ProfessionIcon } from '../../../components/ProfessionIcon';
import { TacticalButton } from '../../../components/TacticalButton';
import { OperatorDetailModal } from '../../roster/OperatorDetailModal';

type PoolSource = 'active-roster' | 'full-roster' | 'unowned-only' | 'full-catalog';

const RARITIES: Rarity[] = [6, 5, 4, 3, 2, 1];
const BANNER_POOLS: BannerPool[] = ['standard', 'kernel', 'limited', 'welfare', 'starter', 'collab'];

export function RandomSquadPage() {
  const {
    activeRosterOperators,
    ownedOperators,
    ownedSet,
    disabledSet,
    e2Set,
    setOwned,
    setE2,
    toggleOwned,
    toggleE2,
    toggleDisabled,
  } = useCompanion();

  const [poolSource, setPoolSource] = useState<PoolSource>('full-catalog');
  const [squadSize, setSquadSize] = useState(12);
  const [preset, setPreset] = useState<SquadPreset>('balanced');
  const [selectedProfessions, setSelectedProfessions] = useState<Profession[]>([]);
  const [selectedBranches, setSelectedBranches] = useState<string[]>([]);
  const [rarities, setRarities] = useState<Rarity[]>([]);
  const [bannerPools, setBannerPools] = useState<BannerPool[]>([]);
  const [selectedFactions, setSelectedFactions] = useState<string[]>([]);
  const [position, setPosition] = useState<Position | 'ALL'>('ALL');
  const [selectedTags, setSelectedTags] = useState<string[]>([]);
  const [e2Filter, setE2Filter] = useState<E2Filter>('all');

  const [showBranches, setShowBranches] = useState(false);
  const [showTags, setShowTags] = useState(false);
  const [showFactions, setShowFactions] = useState(false);

  const [slots, setSlots] = useState<Array<Operator | null>>([]);
  const [lockedIndices, setLockedIndices] = useState<Set<number>>(new Set());
  const [warnings, setWarnings] = useState<string[]>([]);
  const [copyFeedback, setCopyFeedback] = useState<string | null>(null);
  const [inspectedOperator, setInspectedOperator] = useState<Operator | null>(null);

  const factions = UNIQUE_FACTIONS;
  const tags = UNIQUE_TAGS;
  const unownedOperators = useMemo(
    () => ALL_OPERATORS.filter((op) => !ownedSet.has(op.id)),
    [ownedSet],
  );

  const filteredPool = useMemo(() => {
    const base =
      poolSource === 'active-roster'
        ? activeRosterOperators
        : poolSource === 'full-roster'
          ? ownedOperators
          : poolSource === 'unowned-only'
            ? unownedOperators
            : ALL_OPERATORS;

    return filterOperators(
      base,
      {
        ...DEFAULT_OPERATOR_FILTERS,
        professions: selectedProfessions,
        branches: selectedBranches,
        rarities,
        bannerPools,
        factions: selectedFactions,
        position,
        tags: selectedTags,
        e2Status: e2Filter,
      },
      ownedSet,
      new Set(),
      e2Set,
    );
  }, [
    poolSource,
    activeRosterOperators,
    ownedOperators,
    unownedOperators,
    selectedProfessions,
    selectedBranches,
    rarities,
    bannerPools,
    selectedFactions,
    position,
    selectedTags,
    e2Filter,
    e2Set,
  ]);

  const toggleProfession = (prof: Profession) => {
    setSelectedProfessions((prev) => {
      const nextProfessions = prev.includes(prof)
        ? prev.filter((p) => p !== prof)
        : [...prev, prof];
      const allowedBranches = new Set(
        nextProfessions.flatMap((p) => BRANCHES_BY_PROFESSION[p] ?? []),
      );
      setSelectedBranches((bPrev) => bPrev.filter((b) => allowedBranches.has(b)));
      return nextProfessions;
    });
  };

  const handleGenerate = (preserveLocks: boolean) => {
    const lockedSlots = preserveLocks
      ? Array.from({ length: squadSize }, (_, idx) =>
          lockedIndices.has(idx) ? (slots[idx] ?? null) : null,
        )
      : undefined;

    if (!preserveLocks) {
      setLockedIndices(new Set());
    }

    const result = generateRandomSquad(filteredPool, {
      squadSize,
      preset,
      lockedSlots,
    });
    setSlots(result.slots);
    setWarnings(result.warnings);
    setCopyFeedback(null);
  };

  const handleToggleLock = (index: number) => {
    setLockedIndices((prev) => {
      const next = new Set(prev);
      if (next.has(index)) next.delete(index);
      else next.add(index);
      return next;
    });
  };

  const handleRerollSlot = (index: number) => {
    const result = rerollSingleSlot(slots, index, filteredPool, Math.random, preset);
    setSlots(result.slots);
    setWarnings(result.warning ? [result.warning] : []);
  };

  const handleMarkUnownedAndReroll = (index: number, operatorId: string) => {
    setOwned(operatorId, false);
    const poolWithoutOp = filteredPool.filter((op) => op.id !== operatorId);
    const result = rerollSingleSlot(slots, index, poolWithoutOp, Math.random, preset);
    if (result.warning && poolSource !== 'full-catalog' && poolSource !== 'unowned-only') {
      const cleared = [...slots];
      cleared[index] = null;
      setSlots(cleared);
      setWarnings([result.warning]);
    } else {
      setSlots(result.slots);
      setWarnings(result.warning ? [result.warning] : []);
    }
  };

  const handleToggleSlotE2 = (index: number, operatorId: string) => {
    const nextE2 = !e2Set.has(operatorId);
    setE2(operatorId, nextE2);

    if (!nextE2 && e2Filter === 'e2' && !lockedIndices.has(index)) {
      const poolWithoutOp = filteredPool.filter((op) => op.id !== operatorId);
      const result = rerollSingleSlot(slots, index, poolWithoutOp, Math.random, preset);
      if (result.warning) {
        const cleared = [...slots];
        cleared[index] = null;
        setSlots(cleared);
        setWarnings([result.warning]);
      } else {
        setSlots(result.slots);
        setWarnings([]);
      }
    }
  };

  const handleCopySquad = async () => {
    const active = slots.filter((op): op is Operator => op !== null);
    if (active.length === 0) return;
    const summary = active
      .map((op, i) => `${i + 1}. ${op.name} (${op.rarity}★ ${op.profession})`)
      .join('\n');
    try {
      await navigator.clipboard.writeText(summary);
      setCopyFeedback('Squad copied to clipboard.');
    } catch {
      setCopyFeedback('Clipboard unavailable in this browser.');
    }
  };

  const classCounts = useMemo(() => {
    const counts = new Map<Profession, number>();
    for (const prof of PROFESSIONS) counts.set(prof, 0);
    for (const op of slots) {
      if (op) counts.set(op.profession, (counts.get(op.profession) ?? 0) + 1);
    }
    return counts;
  }, [slots]);

  return (
    <div className="space-y-5">
      <ChamferCard title="Random Squad Builder">
        <div className="space-y-3">
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
            <label className="space-y-1 text-xs">
              <span className="font-mono text-slate-400">Operator Pool</span>
              <select
                aria-label="Operator Pool"
                value={poolSource}
                onChange={(e) => setPoolSource(e.target.value as PoolSource)}
                className="min-h-[44px] w-full border border-white/15 bg-black/40 px-3 text-sm text-slate-100"
              >
                <option value="full-catalog">Full Catalog ({ALL_OPERATORS.length})</option>
                <option value="active-roster">
                  My Active Roster ({activeRosterOperators.length})
                </option>
                <option value="full-roster">My Full Roster ({ownedOperators.length})</option>
                <option value="unowned-only">Unowned Only ({unownedOperators.length})</option>
              </select>
            </label>

            <label className="space-y-1 text-xs">
              <span className="font-mono text-slate-400">Squad Size ({squadSize})</span>
              <input
                aria-label="Squad Size"
                type="range"
                min={1}
                max={13}
                value={squadSize}
                onChange={(e) => {
                  const nextSize = Number(e.target.value);
                  setSquadSize(nextSize);
                  setSlots((prev) => (prev.length > nextSize ? prev.slice(0, nextSize) : prev));
                  setLockedIndices((prev) => {
                    const next = new Set<number>();
                    for (const idx of prev) {
                      if (idx < nextSize) next.add(idx);
                    }
                    return next;
                  });
                }}
                className="mt-3 w-full accent-[#3B9AD0]"
              />
            </label>

            <label className="space-y-1 text-xs">
              <span className="font-mono text-slate-400">Rule Preset</span>
              <select
                aria-label="Rule Preset"
                value={preset}
                onChange={(e) => setPreset(e.target.value as SquadPreset)}
                className="min-h-[44px] w-full border border-white/15 bg-black/40 px-3 text-sm text-slate-100"
              >
                <option value="balanced">Balanced (1 VAN + 1 MED + 1 DEF)</option>
                <option value="chaos">Pure Chaos (Uniform RNG)</option>
              </select>
            </label>

            <label className="space-y-1 text-xs">
              <span className="font-mono text-slate-400">Promotion Levels</span>
              <select
                aria-label="Filter by E2 status"
                value={e2Filter}
                onChange={(e) => setE2Filter(e.target.value as E2Filter)}
                className="min-h-[44px] w-full border border-white/15 bg-black/40 px-3 text-sm text-slate-100"
              >
                <option value="all">All Promotion Levels</option>
                <option value="e2">E2 Only (4★+)</option>
                <option value="not-e2">Not E2 (4★+)</option>
              </select>
            </label>

            <label className="space-y-1 text-xs">
              <span className="font-mono text-slate-400">Position</span>
              <select
                aria-label="Filter by position"
                value={position}
                onChange={(e) => setPosition(e.target.value as Position | 'ALL')}
                className="min-h-[44px] w-full border border-white/15 bg-black/40 px-3 text-sm text-slate-100"
              >
                <option value="ALL">Melee & Ranged</option>
                <option value="MELEE">Melee Only</option>
                <option value="RANGED">Ranged Only</option>
              </select>
            </label>
          </div>

          {/* Class Row (Icons) */}
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="w-16 shrink-0 font-mono text-[10px] uppercase tracking-wider text-slate-400">
              Class
            </span>
            {PROFESSIONS.map((prof) => {
              const active = selectedProfessions.includes(prof);
              return (
                <button
                  key={prof}
                  type="button"
                  aria-label={prof}
                  title={prof}
                  aria-pressed={active}
                  onClick={() => toggleProfession(prof)}
                  className={`flex min-h-[38px] min-w-[38px] cursor-pointer items-center justify-center border p-1.5 transition-colors ${
                    active
                      ? 'border-[#49A4CC] bg-[#2B7A9E]/30 text-[#BEE3F5]'
                      : 'border-white/10 bg-black/30 text-slate-300 hover:border-white/25'
                  }`}
                >
                  <ProfessionIcon profession={prof} className="h-6 w-6" />
                </button>
              );
            })}
          </div>

          {/* Subclasses Row (only visible when at least one class is selected; collapsed by default) */}
          {selectedProfessions.length > 0 && (
            <div className="space-y-2">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  aria-expanded={showBranches}
                  onClick={() => setShowBranches((prev) => !prev)}
                  className="flex min-h-[32px] cursor-pointer items-center gap-1.5 border border-white/15 bg-black/30 px-2.5 font-mono text-[11px] uppercase tracking-wider text-slate-300 hover:border-[#49A4CC]/60 hover:text-white"
                >
                  {showBranches ? (
                    <ChevronUp className="h-3.5 w-3.5" />
                  ) : (
                    <ChevronDown className="h-3.5 w-3.5" />
                  )}
                  <span>
                    Subclasses{selectedBranches.length > 0 ? ` (${selectedBranches.length})` : ''}
                  </span>
                </button>
              </div>
              {showBranches && (
                <div className="space-y-1.5 pl-2">
                  {selectedProfessions.map((prof) => (
                    <div key={prof} className="flex flex-wrap items-center gap-1.5">
                      <span className="flex w-16 shrink-0 items-center gap-1 font-mono text-[10px] uppercase tracking-wider text-slate-400">
                        <ProfessionIcon profession={prof} className="h-3.5 w-3.5" />
                        <span className="truncate">{prof.slice(0, 4)}</span>
                      </span>
                      {(BRANCHES_BY_PROFESSION[prof] ?? []).map((branch) => {
                        const active = selectedBranches.includes(branch);
                        return (
                          <button
                            key={branch}
                            type="button"
                            aria-pressed={active}
                            onClick={() =>
                              setSelectedBranches((prev) =>
                                prev.includes(branch)
                                  ? prev.filter((b) => b !== branch)
                                  : [...prev, branch],
                              )
                            }
                            className={`flex min-h-[34px] cursor-pointer items-center gap-1.5 border px-2.5 font-mono text-xs transition-colors ${
                              active
                                ? 'border-[#49A4CC] bg-[#2B7A9E]/30 text-[#BEE3F5]'
                                : 'border-white/10 bg-black/30 text-slate-300 hover:border-white/25'
                            }`}
                          >
                            <BranchIcon branch={branch} profession={prof} className="h-4 w-4" />
                            <span>{getBranchDisplayName(branch)}</span>
                          </button>
                        );
                      })}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Rarity Row */}
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="w-16 shrink-0 font-mono text-[10px] uppercase tracking-wider text-slate-400">
              Rarity
            </span>
            {RARITIES.map((r) => {
              const active = rarities.includes(r);
              return (
                <button
                  key={r}
                  type="button"
                  aria-pressed={active}
                  onClick={() =>
                    setRarities((prev) =>
                      prev.includes(r) ? prev.filter((x) => x !== r) : [...prev, r],
                    )
                  }
                  className={`min-h-[34px] cursor-pointer border px-2.5 font-mono text-xs ${
                    active
                      ? 'border-amber-400 bg-amber-400/20 text-amber-200'
                      : 'border-white/10 bg-black/30 text-slate-300 hover:border-white/25'
                  }`}
                >
                  {r}★
                </button>
              );
            })}
          </div>

          {/* Banner Row */}
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="w-16 shrink-0 font-mono text-[10px] uppercase tracking-wider text-slate-400">
              Banner
            </span>
            {BANNER_POOLS.map((pool) => {
              const active = bannerPools.includes(pool);
              return (
                <button
                  key={pool}
                  type="button"
                  aria-pressed={active}
                  onClick={() =>
                    setBannerPools((prev) =>
                      prev.includes(pool) ? prev.filter((x) => x !== pool) : [...prev, pool],
                    )
                  }
                  className={`min-h-[34px] cursor-pointer border px-2.5 font-mono text-[11px] uppercase ${
                    active
                      ? 'border-[#49A4CC] bg-[#2B7A9E]/30 text-[#BEE3F5]'
                      : 'border-white/10 bg-black/30 text-slate-400 hover:border-white/25'
                  }`}
                >
                  {pool}
                </button>
              );
            })}
          </div>

          {/* Tags Row (Collapsible, starts hidden) */}
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <button
                type="button"
                aria-expanded={showTags}
                onClick={() => setShowTags((prev) => !prev)}
                className="flex min-h-[32px] cursor-pointer items-center gap-1.5 border border-white/15 bg-black/30 px-2.5 font-mono text-[11px] uppercase tracking-wider text-slate-300 hover:border-[#49A4CC]/60 hover:text-white"
              >
                {showTags ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
                <span>Tags{selectedTags.length > 0 ? ` (${selectedTags.length})` : ''}</span>
              </button>
            </div>
            {showTags && (
              <div className="flex flex-wrap gap-1.5 pl-2">
                {tags.map((t) => {
                  const active = selectedTags.includes(t);
                  return (
                    <button
                      key={t}
                      type="button"
                      aria-pressed={active}
                      onClick={() =>
                        setSelectedTags((prev) =>
                          prev.includes(t) ? prev.filter((x) => x !== t) : [...prev, t],
                        )
                      }
                      className={`min-h-[32px] cursor-pointer border px-2.5 font-mono text-xs transition-colors ${
                        active
                          ? 'border-[#49A4CC] bg-[#2B7A9E]/30 text-[#BEE3F5]'
                          : 'border-white/10 bg-black/30 text-slate-300 hover:border-white/25'
                      }`}
                    >
                      {t}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Factions Row (Collapsible, starts hidden) */}
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <button
                type="button"
                aria-expanded={showFactions}
                onClick={() => setShowFactions((prev) => !prev)}
                className="flex min-h-[32px] cursor-pointer items-center gap-1.5 border border-white/15 bg-black/30 px-2.5 font-mono text-[11px] uppercase tracking-wider text-slate-300 hover:border-[#49A4CC]/60 hover:text-white"
              >
                {showFactions ? (
                  <ChevronUp className="h-3.5 w-3.5" />
                ) : (
                  <ChevronDown className="h-3.5 w-3.5" />
                )}
                <span>
                  Factions{selectedFactions.length > 0 ? ` (${selectedFactions.length})` : ''}
                </span>
              </button>
            </div>
            {showFactions && (
              <div className="flex flex-wrap gap-1.5 pl-2">
                {factions.map((f) => {
                  const active = selectedFactions.includes(f);
                  return (
                    <button
                      key={f}
                      type="button"
                      aria-pressed={active}
                      onClick={() =>
                        setSelectedFactions((prev) =>
                          prev.includes(f) ? prev.filter((x) => x !== f) : [...prev, f],
                        )
                      }
                      className={`min-h-[32px] cursor-pointer border px-2.5 font-mono text-xs transition-colors ${
                        active
                          ? 'border-[#49A4CC] bg-[#2B7A9E]/30 text-[#BEE3F5]'
                          : 'border-white/10 bg-black/30 text-slate-300 hover:border-white/25'
                      }`}
                    >
                      {f}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2 border-t border-white/10 pt-3">
            <TacticalButton
              variant="primary"
              disabled={filteredPool.length === 0}
              onClick={() => handleGenerate(false)}
            >
              <Dices className="h-4 w-4" />
              Generate Squad
            </TacticalButton>
            <span className="inline-flex items-baseline gap-1.5 px-2 font-mono text-xs tracking-wide text-slate-400">
              <span className="text-sm font-bold text-[#7CC4E4]">{filteredPool.length}</span>
              <span className="text-[11px] uppercase">Eligible Ops</span>
            </span>
            {slots.length > 0 && (
              <>
                <TacticalButton
                  variant="secondary"
                  disabled={filteredPool.length === 0}
                  onClick={() => handleGenerate(true)}
                >
                  <RefreshCw className="h-4 w-4" />
                  Re-roll Unlocked
                </TacticalButton>
                <TacticalButton variant="secondary" onClick={handleCopySquad}>
                  <Copy className="h-4 w-4" />
                  Copy Squad Text
                </TacticalButton>
              </>
            )}
          </div>

          {warnings.length > 0 && (
            <div role="alert" className="border border-amber-400/40 bg-amber-500/10 p-3 text-xs text-amber-200">
              {warnings.map((w) => (
                <p key={w}>{w}</p>
              ))}
            </div>
          )}

          {copyFeedback && (
            <p role="status" className="font-mono text-xs text-[#7CC4E4]">
              {copyFeedback}
            </p>
          )}
        </div>
      </ChamferCard>

      {slots.length > 0 && (
        <>
          <div className="flex flex-wrap gap-3 border border-white/10 bg-[#1A1C21]/85 px-4 py-2.5 font-mono text-xs">
            {PROFESSIONS.map((prof) => {
              const count = classCounts.get(prof) ?? 0;
              if (count === 0) return null;
              return (
                <span key={prof} className="inline-flex items-center gap-1.5 text-slate-300">
                  <ProfessionIcon profession={prof} className="h-3.5 w-3.5" />
                  <span className="text-[#7CC4E4]">{count}</span> {prof}
                </span>
              );
            })}
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
            {slots.map((op, idx) => {
              const isLocked = lockedIndices.has(idx);
              if (!op) {
                return (
                  <div
                    key={`empty-${idx}`}
                    className="flex aspect-square items-center justify-center border border-dashed border-white/15 bg-black/30 font-mono text-xs text-slate-500"
                  >
                    EMPTY SLOT
                  </div>
                );
              }
              const rarityStyle = RARITY_COLORS[op.rarity];
              const isOwned = ownedSet.has(op.id);
              return (
                <div
                  key={`${op.id}-${idx}`}
                  className={`chamfer-sm flex flex-col overflow-hidden border bg-[#1A1C21]/90 ${
                    isLocked ? 'border-[#49A4CC]' : rarityStyle.border
                  }`}
                >
                  <div className="relative aspect-square bg-black/40">
                    <button
                      type="button"
                      aria-label={`Inspect ${op.name}`}
                      onClick={() => setInspectedOperator(op)}
                      className="block h-full w-full cursor-pointer text-left"
                    >
                      <OperatorPortrait operatorId={op.id} operatorName={op.name} />
                    </button>
                    <span
                      title={`${op.rarity}★ ${op.profession} · ${getBranchDisplayName(op.branch)}`}
                      className={`absolute top-1.5 left-1.5 inline-flex items-center gap-1.5 border bg-black/75 px-2 py-1 font-mono text-xs font-bold shadow ${rarityStyle.border} ${rarityStyle.text}`}
                    >
                      <span>{op.rarity}★</span>
                      <ProfessionIcon profession={op.profession} className="h-4 w-4" />
                      <BranchIcon branch={op.branch} profession={op.profession} className="h-4 w-4" />
                    </span>

                    <div className="absolute top-1.5 right-1.5 flex items-center gap-1">
                      {op.rarity >= 4 && (
                        <button
                          type="button"
                          title={e2Set.has(op.id) ? 'E2 (click to mark Not E2)' : 'Not E2 (click to mark E2)'}
                          aria-pressed={e2Set.has(op.id)}
                          aria-label={`Toggle ${op.name} E2`}
                          onClick={() => handleToggleSlotE2(idx, op.id)}
                          className={`flex h-6 cursor-pointer items-center justify-center border px-1.5 font-mono text-[10px] font-bold shadow ${
                            e2Set.has(op.id)
                              ? 'border-purple-300 bg-purple-600/90 text-white'
                              : 'border-white/25 bg-black/80 text-slate-300 hover:border-purple-400'
                          }`}
                        >
                          E2
                        </button>
                      )}
                      {isOwned ? (
                        <button
                          type="button"
                          title="Mark as unowned & re-roll"
                          aria-label={`Mark ${op.name} unowned & re-roll`}
                          disabled={isLocked}
                          onClick={() => handleMarkUnownedAndReroll(idx, op.id)}
                          className="flex h-6 w-6 cursor-pointer items-center justify-center bg-red-500/90 text-white shadow hover:bg-red-400 disabled:cursor-not-allowed disabled:opacity-40"
                        >
                          <X className="h-3.5 w-3.5" />
                        </button>
                      ) : (
                        <button
                          type="button"
                          title="Mark as owned"
                          aria-label={`Mark ${op.name} as owned`}
                          onClick={() => setOwned(op.id, true)}
                          className="flex h-6 w-6 cursor-pointer items-center justify-center bg-emerald-500/90 text-slate-950 shadow hover:bg-emerald-400"
                        >
                          <Check className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                  <div className="border-t border-white/10 p-2">
                    <p className="truncate font-mono text-xs font-semibold text-slate-100">
                      {op.name}
                    </p>
                    <div className="mt-2 flex gap-1">
                      <button
                        type="button"
                        aria-label={isLocked ? `Unlock ${op.name}` : `Lock ${op.name}`}
                        aria-pressed={isLocked}
                        onClick={() => handleToggleLock(idx)}
                        className={`flex min-h-[34px] flex-1 cursor-pointer items-center justify-center border text-xs ${
                          isLocked
                            ? 'border-[#49A4CC] bg-[#2B7A9E]/30 text-[#BEE3F5]'
                            : 'border-white/10 text-slate-300 hover:border-white/30'
                        }`}
                      >
                        {isLocked ? <Lock className="h-3.5 w-3.5" /> : <Unlock className="h-3.5 w-3.5" />}
                      </button>
                      <button
                        type="button"
                        aria-label={`Re-roll ${op.name}`}
                        disabled={isLocked}
                        onClick={() => handleRerollSlot(idx)}
                        className="flex min-h-[34px] flex-1 cursor-pointer items-center justify-center border border-white/10 text-slate-300 hover:border-[#49A4CC]/45 hover:text-[#BEE3F5] disabled:cursor-not-allowed disabled:opacity-40"
                      >
                        <RefreshCw className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </>
      )}

      <OperatorDetailModal
        operator={inspectedOperator}
        isOwned={inspectedOperator ? ownedSet.has(inspectedOperator.id) : false}
        isE2={inspectedOperator ? e2Set.has(inspectedOperator.id) : false}
        isDisabled={inspectedOperator ? disabledSet.has(inspectedOperator.id) : false}
        onToggleOwned={toggleOwned}
        onToggleE2={toggleE2}
        onToggleDisabled={toggleDisabled}
        onClose={() => setInspectedOperator(null)}
      />
    </div>
  );
}
