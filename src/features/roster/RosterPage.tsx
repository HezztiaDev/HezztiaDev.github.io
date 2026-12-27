import { useEffect, useMemo, useState } from 'react';
import { ChevronDown, ChevronUp, RotateCcw, Search } from 'lucide-react';
import { useCompanion } from '../../app/CompanionContext';
import {
  ALL_OPERATORS,
  BRANCHES_BY_PROFESSION,
  PROFESSIONS,
  UNIQUE_FACTIONS,
  UNIQUE_TAGS,
} from '../../core/operators/catalog';
import {
  DEFAULT_OPERATOR_FILTERS,
  filterOperators,
  type E2Filter,
  type OperatorFilterCriteria,
  type OwnershipFilter,
} from '../../core/operators/filters';
import type { BannerPool, Operator, Profession, Rarity } from '../../core/operators/types';
import { BranchIcon } from '../../components/BranchIcon';
import { getBranchDisplayName } from '../../core/assets/operatorAssets';
import { ChamferCard } from '../../components/ChamferCard';
import { ProfessionIcon } from '../../components/ProfessionIcon';
import { StatusBadge } from '../../components/StatusBadge';
import { TacticalButton } from '../../components/TacticalButton';
import { OperatorCard } from './OperatorCard';
import { OperatorDetailModal } from './OperatorDetailModal';

const RARITIES: Rarity[] = [6, 5, 4, 3, 2, 1];
const BANNER_POOLS: BannerPool[] = ['standard', 'kernel', 'limited', 'welfare', 'starter', 'collab'];
const PAGE_SIZE = 60;

export function RosterPage() {
  const {
    ownedSet,
    disabledSet,
    e2Set,
    ownedOperators,
    activeRosterOperators,
    toggleOwned,
    toggleE2,
    toggleDisabled,
    bulkSetOwned,
    bulkSetE2,
  } = useCompanion();

  const [filters, setFilters] = useState<OperatorFilterCriteria>(DEFAULT_OPERATOR_FILTERS);
  const [showBranches, setShowBranches] = useState(false);
  const [showTags, setShowTags] = useState(false);
  const [showFactions, setShowFactions] = useState(false);
  const [visibleCount, setVisibleCount] = useState<number>(PAGE_SIZE);
  const [selectedOperator, setSelectedOperator] = useState<Operator | null>(null);
  const [pendingBulkAction, setPendingBulkAction] = useState<{
    kind: 'owned' | 'e2';
    label: string;
    ids: string[];
    value: boolean;
  } | null>(null);

  const factions = UNIQUE_FACTIONS;
  const tags = UNIQUE_TAGS;

  useEffect(() => {
    setVisibleCount(PAGE_SIZE);
  }, [filters]);

  useEffect(() => {
    if (!selectedOperator && !pendingBulkAction) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setSelectedOperator(null);
        setPendingBulkAction(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [selectedOperator, pendingBulkAction]);

  const filteredOperators = useMemo(
    () => filterOperators(ALL_OPERATORS, filters, ownedSet, disabledSet, e2Set),
    [filters, ownedSet, disabledSet, e2Set],
  );

  const visibleOperators = useMemo(
    () => filteredOperators.slice(0, visibleCount),
    [filteredOperators, visibleCount],
  );

  const e2EligibleIds = useMemo(
    () => filteredOperators.filter((op) => op.rarity >= 4).map((op) => op.id),
    [filteredOperators],
  );

  const toggleProfession = (prof: Profession) => {
    setFilters((prev) => {
      const nextProfessions = prev.professions.includes(prof)
        ? prev.professions.filter((p) => p !== prof)
        : [...prev.professions, prof];
      const allowedBranches = new Set(
        nextProfessions.flatMap((p) => BRANCHES_BY_PROFESSION[p] ?? []),
      );
      return {
        ...prev,
        professions: nextProfessions,
        branches: prev.branches.filter((b) => allowedBranches.has(b)),
      };
    });
  };

  const toggleBranch = (branch: string) => {
    setFilters((prev) => ({
      ...prev,
      branches: prev.branches.includes(branch)
        ? prev.branches.filter((b) => b !== branch)
        : [...prev.branches, branch],
    }));
  };

  const toggleTag = (tag: string) => {
    setFilters((prev) => ({
      ...prev,
      tags: prev.tags.includes(tag)
        ? prev.tags.filter((t) => t !== tag)
        : [...prev.tags, tag],
    }));
  };

  const toggleFaction = (faction: string) => {
    setFilters((prev) => ({
      ...prev,
      factions: prev.factions.includes(faction)
        ? prev.factions.filter((f) => f !== faction)
        : [...prev.factions, faction],
    }));
  };

  const toggleRarity = (rarity: Rarity) => {
    setFilters((prev) => ({
      ...prev,
      rarities: prev.rarities.includes(rarity)
        ? prev.rarities.filter((r) => r !== rarity)
        : [...prev.rarities, rarity],
    }));
  };

  const toggleBanner = (pool: BannerPool) => {
    setFilters((prev) => ({
      ...prev,
      bannerPools: prev.bannerPools.includes(pool)
        ? prev.bannerPools.filter((b) => b !== pool)
        : [...prev.bannerPools, pool],
    }));
  };

  return (
    <div className="space-y-5">
      <ChamferCard
        title="Operator Database & Personal Roster"
        rightSlot={
          <div className="flex flex-wrap gap-1.5">
            <StatusBadge label={`${ownedOperators.length} / ${ALL_OPERATORS.length} OWNED`} tone="cyan" />
            <StatusBadge label={`${activeRosterOperators.length} RNG ACTIVE`} tone="amber" />
          </div>
        }
      >
        <div className="space-y-3">
          {/* Row 1: Search, Promotion Levels & Ownership */}
          <div className="grid gap-3 md:grid-cols-4">
            <div className="relative md:col-span-2">
              <Search className="pointer-events-none absolute top-3 left-3 h-4 w-4 text-slate-400" />
              <input
                type="search"
                aria-label="Search operators"
                placeholder="Search by operator name or branch..."
                value={filters.search}
                onChange={(e) => setFilters((prev) => ({ ...prev, search: e.target.value }))}
                className="min-h-[44px] w-full border border-white/15 bg-black/40 pr-3 pl-9 text-sm text-slate-100 focus:border-[#49A4CC] focus:outline-none"
              />
            </div>

            <select
              aria-label="Filter by E2 status"
              value={filters.e2Status}
              onChange={(e) =>
                setFilters((prev) => ({ ...prev, e2Status: e.target.value as E2Filter }))
              }
              className="min-h-[44px] border border-white/15 bg-black/40 px-3 text-sm text-slate-100 focus:border-[#49A4CC] focus:outline-none"
            >
              <option value="all">All Promotion Levels</option>
              <option value="e2">E2 Only (4★+)</option>
              <option value="not-e2">Not E2 (4★+)</option>
            </select>

            <select
              aria-label="Filter by ownership"
              value={filters.ownership}
              onChange={(e) =>
                setFilters((prev) => ({ ...prev, ownership: e.target.value as OwnershipFilter }))
              }
              className="min-h-[44px] border border-white/15 bg-black/40 px-3 text-sm text-slate-100 focus:border-[#49A4CC] focus:outline-none"
            >
              <option value="all">All Operators</option>
              <option value="owned">Owned Only</option>
              <option value="not-owned">Not Owned</option>
              <option value="rng-enabled">Enabled in RNG</option>
              <option value="rng-disabled">Excluded from RNG</option>
            </select>
          </div>

          {/* Row 2: Class (Icons) */}
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="w-16 shrink-0 font-mono text-[10px] uppercase tracking-wider text-slate-400">
              Class
            </span>
            {PROFESSIONS.map((prof) => {
              const active = filters.professions.includes(prof);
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

          {/* Row 3+: Subclasses (only visible when at least one class is selected; collapsed by default) */}
          {filters.professions.length > 0 && (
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
                    Subclasses{filters.branches.length > 0 ? ` (${filters.branches.length})` : ''}
                  </span>
                </button>
              </div>
              {showBranches && (
                <div className="space-y-1.5 pl-2">
                  {filters.professions.map((prof) => (
                    <div key={prof} className="flex flex-wrap items-center gap-1.5">
                      <span className="flex w-16 shrink-0 items-center gap-1 font-mono text-[10px] uppercase tracking-wider text-slate-400">
                        <ProfessionIcon profession={prof} className="h-3.5 w-3.5" />
                        <span className="truncate">{prof.slice(0, 4)}</span>
                      </span>
                      {(BRANCHES_BY_PROFESSION[prof] ?? []).map((branch) => {
                        const active = filters.branches.includes(branch);
                        return (
                          <button
                            key={branch}
                            type="button"
                            aria-pressed={active}
                            onClick={() => toggleBranch(branch)}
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
              const active = filters.rarities.includes(r);
              return (
                <button
                  key={r}
                  type="button"
                  aria-pressed={active}
                  onClick={() => toggleRarity(r)}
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
              const active = filters.bannerPools.includes(pool);
              return (
                <button
                  key={pool}
                  type="button"
                  aria-pressed={active}
                  onClick={() => toggleBanner(pool)}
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
                <span>Tags{filters.tags.length > 0 ? ` (${filters.tags.length})` : ''}</span>
              </button>
            </div>
            {showTags && (
              <div className="flex flex-wrap gap-1.5 pl-2">
                {tags.map((t) => {
                  const active = filters.tags.includes(t);
                  return (
                    <button
                      key={t}
                      type="button"
                      aria-pressed={active}
                      onClick={() => toggleTag(t)}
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
                  Factions{filters.factions.length > 0 ? ` (${filters.factions.length})` : ''}
                </span>
              </button>
            </div>
            {showFactions && (
              <div className="flex flex-wrap gap-1.5 pl-2">
                {factions.map((f) => {
                  const active = filters.factions.includes(f);
                  return (
                    <button
                      key={f}
                      type="button"
                      aria-pressed={active}
                      onClick={() => toggleFaction(f)}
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

          {/* Mark X as [OWNED] [UNOWNED] [E2] [NOT E2] + Reset */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-mono text-xs uppercase tracking-wider text-slate-300">
                Mark {filteredOperators.length} as
              </span>
              <div className="inline-flex flex-wrap border border-white/15 bg-black/30">
                <button
                  type="button"
                  disabled={filteredOperators.length === 0}
                  onClick={() =>
                    setPendingBulkAction({
                      kind: 'owned',
                      label: `Mark all ${filteredOperators.length} filtered operators as Owned?`,
                      ids: filteredOperators.map((op) => op.id),
                      value: true,
                    })
                  }
                  className="min-h-[36px] cursor-pointer border-r border-white/15 px-3 font-mono text-xs font-bold uppercase text-[#7CC4E4] transition-colors hover:bg-[#2B7A9E]/25 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  OWNED
                </button>
                <button
                  type="button"
                  disabled={filteredOperators.length === 0}
                  onClick={() =>
                    setPendingBulkAction({
                      kind: 'owned',
                      label: `Mark all ${filteredOperators.length} filtered operators as Unowned?`,
                      ids: filteredOperators.map((op) => op.id),
                      value: false,
                    })
                  }
                  className="min-h-[36px] cursor-pointer border-r border-white/15 px-3 font-mono text-xs font-bold uppercase text-slate-300 transition-colors hover:bg-white/10 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  UNOWNED
                </button>
                <button
                  type="button"
                  disabled={e2EligibleIds.length === 0}
                  onClick={() =>
                    setPendingBulkAction({
                      kind: 'e2',
                      label: `Mark all ${e2EligibleIds.length} filtered 4★+ operators as E2?`,
                      ids: e2EligibleIds,
                      value: true,
                    })
                  }
                  className="min-h-[36px] cursor-pointer border-r border-white/15 px-3 font-mono text-xs font-bold uppercase text-purple-300 transition-colors hover:bg-purple-400/15 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  E2
                </button>
                <button
                  type="button"
                  disabled={e2EligibleIds.length === 0}
                  onClick={() =>
                    setPendingBulkAction({
                      kind: 'e2',
                      label: `Mark all ${e2EligibleIds.length} filtered 4★+ operators as Non-E2?`,
                      ids: e2EligibleIds,
                      value: false,
                    })
                  }
                  className="min-h-[36px] cursor-pointer px-3 font-mono text-xs font-bold uppercase text-slate-300 transition-colors hover:bg-white/10 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  NOT E2
                </button>
              </div>
            </div>

            <TacticalButton
              variant="danger"
              onClick={() => setFilters(DEFAULT_OPERATOR_FILTERS)}
            >
              <RotateCcw className="h-4 w-4" />
              Reset Search Filters
            </TacticalButton>
          </div>
        </div>
      </ChamferCard>

      {/* Grid */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
        {visibleOperators.map((op) => (
          <OperatorCard
            key={op.id}
            operator={op}
            isOwned={ownedSet.has(op.id)}
            isE2={e2Set.has(op.id)}
            isDisabled={disabledSet.has(op.id)}
            onToggleOwned={toggleOwned}
            onToggleE2={toggleE2}
            onInspect={setSelectedOperator}
          />
        ))}
      </div>

      {filteredOperators.length > visibleCount && (
        <div className="flex flex-wrap justify-center gap-3 pt-2">
          <TacticalButton
            variant="secondary"
            onClick={() => setVisibleCount((prev) => prev + PAGE_SIZE)}
          >
            Load More ({filteredOperators.length - visibleCount} remaining)
          </TacticalButton>
          <TacticalButton
            variant="secondary"
            onClick={() => setVisibleCount(filteredOperators.length)}
          >
            Show All ({filteredOperators.length})
          </TacticalButton>
        </div>
      )}

      {filteredOperators.length === 0 && (
        <div className="border border-white/10 bg-[#1A1C21]/80 p-8 text-center font-mono text-sm text-slate-400">
          No operators match the current filter criteria.
        </div>
      )}

      <OperatorDetailModal
        operator={selectedOperator}
        isOwned={selectedOperator ? ownedSet.has(selectedOperator.id) : false}
        isE2={selectedOperator ? e2Set.has(selectedOperator.id) : false}
        isDisabled={selectedOperator ? disabledSet.has(selectedOperator.id) : false}
        onToggleOwned={toggleOwned}
        onToggleE2={toggleE2}
        onToggleDisabled={toggleDisabled}
        onClose={() => setSelectedOperator(null)}
      />

      {pendingBulkAction && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="bulk-confirm-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
        >
          <div className="chamfer-card w-full max-w-md border border-amber-400/40 bg-[#1A1C21] p-5 shadow-2xl">
            <h3 id="bulk-confirm-title" className="font-mono text-sm font-bold uppercase text-amber-300">
              Confirm Bulk Roster Update
            </h3>
            <p className="mt-2 text-sm text-slate-200">{pendingBulkAction.label}</p>
            <div className="mt-5 flex justify-end gap-2">
              <TacticalButton variant="secondary" onClick={() => setPendingBulkAction(null)}>
                Cancel
              </TacticalButton>
              <TacticalButton
                variant="danger"
                onClick={() => {
                  if (pendingBulkAction.kind === 'owned') {
                    bulkSetOwned(pendingBulkAction.ids, pendingBulkAction.value);
                  } else {
                    bulkSetE2(pendingBulkAction.ids, pendingBulkAction.value);
                  }
                  setPendingBulkAction(null);
                }}
              >
                Confirm
              </TacticalButton>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
