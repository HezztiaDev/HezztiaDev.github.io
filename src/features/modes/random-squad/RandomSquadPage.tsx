import { useMemo, useState } from 'react';
import { Check, Copy, Dices, Lock, RefreshCw, Unlock, X } from 'lucide-react';
import { useCompanion } from '../../../app/CompanionContext';
import {
  ALL_OPERATORS,
  PROFESSIONS,
  UNIQUE_FACTIONS,
  UNIQUE_TAGS,
} from '../../../core/operators/catalog';
import { RARITY_COLORS } from '../../../core/assets/operatorAssets';
import type { E2Filter } from '../../../core/operators/filters';
import type { BannerPool, Operator, Position, Profession, Rarity } from '../../../core/operators/types';
import {
  generateRandomSquad,
  rerollSingleSlot,
  type SquadPreset,
} from '../../../core/rng/squadGenerator';
import { ChamferCard } from '../../../components/ChamferCard';
import { OperatorPortrait } from '../../../components/OperatorPortrait';
import { ProfessionIcon } from '../../../components/ProfessionIcon';
import { StatusBadge } from '../../../components/StatusBadge';
import { TacticalButton } from '../../../components/TacticalButton';

type PoolSource = 'active-roster' | 'full-roster' | 'unowned-only' | 'full-catalog';

const RARITIES: Rarity[] = [6, 5, 4, 3, 2, 1];
const BANNER_POOLS: BannerPool[] = ['standard', 'kernel', 'limited', 'welfare', 'starter', 'collab'];

export function RandomSquadPage() {
  const { activeRosterOperators, ownedOperators, ownedSet, e2Set, setOwned, setE2 } = useCompanion();

  const [poolSource, setPoolSource] = useState<PoolSource>('full-catalog');
  const [squadSize, setSquadSize] = useState(12);
  const [preset, setPreset] = useState<SquadPreset>('balanced');
  const [rarities, setRarities] = useState<Rarity[]>([]);
  const [bannerPools, setBannerPools] = useState<BannerPool[]>([]);
  const [faction, setFaction] = useState('');
  const [position, setPosition] = useState<Position | 'ALL'>('ALL');
  const [tag, setTag] = useState('');
  const [e2Filter, setE2Filter] = useState<E2Filter>('all');

  const [slots, setSlots] = useState<Array<Operator | null>>([]);
  const [lockedIndices, setLockedIndices] = useState<Set<number>>(new Set());
  const [warnings, setWarnings] = useState<string[]>([]);
  const [copyFeedback, setCopyFeedback] = useState<string | null>(null);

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

    return base.filter((op) => {
      if (rarities.length > 0 && !rarities.includes(op.rarity)) return false;
      if (bannerPools.length > 0 && !bannerPools.includes(op.bannerPool)) return false;
      if (faction && op.faction.name !== faction) return false;
      if (position !== 'ALL' && op.position !== position) return false;
      if (tag && !op.tags.includes(tag)) return false;
      if (e2Filter === 'e2' && (op.rarity < 4 || !e2Set.has(op.id))) return false;
      if (e2Filter === 'not-e2' && (op.rarity < 4 || e2Set.has(op.id))) return false;
      return true;
    });
  }, [
    poolSource,
    activeRosterOperators,
    ownedOperators,
    unownedOperators,
    rarities,
    bannerPools,
    faction,
    position,
    tag,
    e2Filter,
    e2Set,
  ]);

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
    const result = rerollSingleSlot(slots, index, filteredPool);
    setSlots(result.slots);
    setWarnings(result.warning ? [result.warning] : []);
  };

  const handleMarkUnownedAndReroll = (index: number, operatorId: string) => {
    setOwned(operatorId, false);
    const poolWithoutOp = filteredPool.filter((op) => op.id !== operatorId);
    const result = rerollSingleSlot(slots, index, poolWithoutOp);
    setSlots(result.slots);
    setWarnings(result.warning ? [result.warning] : []);
  };

  const handleToggleSlotE2 = (index: number, operatorId: string) => {
    const nextE2 = !e2Set.has(operatorId);
    setE2(operatorId, nextE2);

    if (!nextE2 && e2Filter === 'e2' && !lockedIndices.has(index)) {
      const poolWithoutOp = filteredPool.filter((op) => op.id !== operatorId);
      const result = rerollSingleSlot(slots, index, poolWithoutOp);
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
      <ChamferCard
        title="Random Squad Builder"
        rightSlot={<StatusBadge label={`${filteredPool.length} ELIGIBLE OPS`} tone="cyan" />}
      >
        <div className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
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
                  setLockedIndices((prev) => {
                    const next = new Set<number>();
                    for (const idx of prev) {
                      if (idx < nextSize) next.add(idx);
                    }
                    return next;
                  });
                }}
                className="mt-3 w-full accent-cyan-400"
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
              <span className="font-mono text-slate-400">Faction</span>
              <select
                aria-label="Filter by faction"
                value={faction}
                onChange={(e) => setFaction(e.target.value)}
                className="min-h-[44px] w-full border border-white/15 bg-black/40 px-3 text-sm text-slate-100"
              >
                <option value="">Any Faction</option>
                {factions.map((f) => (
                  <option key={f} value={f}>
                    {f}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="flex flex-wrap gap-1">
              {RARITIES.map((r) => {
                const active = rarities.includes(r);
                return (
                  <button
                    key={r}
                    type="button"
                    onClick={() =>
                      setRarities((prev) =>
                        prev.includes(r) ? prev.filter((x) => x !== r) : [...prev, r],
                      )
                    }
                    className={`min-h-[36px] cursor-pointer border px-2.5 font-mono text-xs ${
                      active
                        ? 'border-amber-400 bg-amber-400/20 text-amber-200'
                        : 'border-white/10 bg-black/30 text-slate-300'
                    }`}
                  >
                    {r}★
                  </button>
                );
              })}
            </div>

            <div className="flex flex-wrap gap-1">
              {BANNER_POOLS.map((pool) => {
                const active = bannerPools.includes(pool);
                return (
                  <button
                    key={pool}
                    type="button"
                    onClick={() =>
                      setBannerPools((prev) =>
                        prev.includes(pool) ? prev.filter((x) => x !== pool) : [...prev, pool],
                      )
                    }
                    className={`min-h-[36px] cursor-pointer border px-2.5 font-mono text-[11px] uppercase ${
                      active
                        ? 'border-cyan-400 bg-cyan-400/20 text-cyan-200'
                        : 'border-white/10 bg-black/30 text-slate-400'
                    }`}
                  >
                    {pool}
                  </button>
                );
              })}
            </div>

            <select
              aria-label="Filter by position"
              value={position}
              onChange={(e) => setPosition(e.target.value as Position | 'ALL')}
              className="min-h-[36px] border border-white/15 bg-black/40 px-2.5 text-xs text-slate-200"
            >
              <option value="ALL">Melee & Ranged</option>
              <option value="MELEE">Melee Only</option>
              <option value="RANGED">Ranged Only</option>
            </select>

            <select
              aria-label="Filter by tag"
              value={tag}
              onChange={(e) => setTag(e.target.value)}
              className="min-h-[36px] border border-white/15 bg-black/40 px-2.5 text-xs text-slate-200"
            >
              <option value="">Any Tag</option>
              {tags.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>

            <select
              aria-label="Filter by E2 status"
              value={e2Filter}
              onChange={(e) => setE2Filter(e.target.value as E2Filter)}
              className="min-h-[36px] border border-white/15 bg-black/40 px-2.5 text-xs text-slate-200"
            >
              <option value="all">All Promotion Levels</option>
              <option value="e2">E2 Only (4★+)</option>
              <option value="not-e2">Not E2 (4★+)</option>
            </select>
          </div>

          <div className="flex flex-wrap gap-2 border-t border-white/10 pt-3">
            <TacticalButton
              variant="primary"
              disabled={filteredPool.length === 0}
              onClick={() => handleGenerate(false)}
            >
              <Dices className="h-4 w-4" />
              Generate Squad
            </TacticalButton>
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
            <p role="status" className="font-mono text-xs text-cyan-300">
              {copyFeedback}
            </p>
          )}
        </div>
      </ChamferCard>

      {slots.length > 0 && (
        <>
          <div className="flex flex-wrap gap-3 border border-white/10 bg-[#12161E]/85 px-4 py-2.5 font-mono text-xs">
            {PROFESSIONS.map((prof) => {
              const count = classCounts.get(prof) ?? 0;
              if (count === 0) return null;
              return (
                <span key={prof} className="inline-flex items-center gap-1.5 text-slate-300">
                  <ProfessionIcon profession={prof} className="h-3.5 w-3.5" />
                  <span className="text-cyan-300">{count}</span> {prof}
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
                  className={`chamfer-sm flex flex-col overflow-hidden border bg-[#12161E]/90 ${
                    isLocked ? 'border-cyan-400 ring-1 ring-cyan-400/50' : rarityStyle.border
                  }`}
                >
                  <div className="relative aspect-square bg-black/40">
                    <OperatorPortrait operatorId={op.id} operatorName={op.name} />
                    <span
                      className={`absolute top-1.5 left-1.5 inline-flex items-center gap-1 px-1.5 py-0.5 font-mono text-[10px] font-bold ${rarityStyle.bg} ${rarityStyle.text}`}
                    >
                      <span>{op.rarity}★</span>
                      <ProfessionIcon profession={op.profession} className="h-3 w-3" />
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
                    <p className="truncate text-[10px] text-slate-400">{op.branch}</p>
                    <div className="mt-2 flex gap-1">
                      <button
                        type="button"
                        aria-label={isLocked ? `Unlock ${op.name}` : `Lock ${op.name}`}
                        aria-pressed={isLocked}
                        onClick={() => handleToggleLock(idx)}
                        className={`flex min-h-[34px] flex-1 cursor-pointer items-center justify-center border text-xs ${
                          isLocked
                            ? 'border-cyan-400 bg-cyan-400/20 text-cyan-200'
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
                        className="flex min-h-[34px] flex-1 cursor-pointer items-center justify-center border border-white/10 text-slate-300 hover:border-cyan-400/40 hover:text-cyan-200 disabled:cursor-not-allowed disabled:opacity-40"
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
    </div>
  );
}
