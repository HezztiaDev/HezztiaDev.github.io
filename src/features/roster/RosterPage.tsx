import { useEffect, useMemo, useState } from 'react';
import { CheckSquare, RotateCcw, Search, Square } from 'lucide-react';
import { useCompanion } from '../../app/CompanionContext';
import {
  ALL_OPERATORS,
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
import { ChamferCard } from '../../components/ChamferCard';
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
    setFilters((prev) => ({
      ...prev,
      professions: prev.professions.includes(prof)
        ? prev.professions.filter((p) => p !== prof)
        : [...prev.professions, prof],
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
        <div className="space-y-4">
          {/* Search & Ownership */}
          <div className="grid gap-3 md:grid-cols-4">
            <div className="relative md:col-span-2">
              <Search className="pointer-events-none absolute top-3 left-3 h-4 w-4 text-slate-400" />
              <input
                type="search"
                aria-label="Search operators"
                placeholder="Search by operator name or branch..."
                value={filters.search}
                onChange={(e) => setFilters((prev) => ({ ...prev, search: e.target.value }))}
                className="min-h-[44px] w-full border border-white/15 bg-black/40 pr-3 pl-9 text-sm text-slate-100 focus:border-cyan-400 focus:outline-none"
              />
            </div>

            <select
              aria-label="Filter by ownership"
              value={filters.ownership}
              onChange={(e) =>
                setFilters((prev) => ({ ...prev, ownership: e.target.value as OwnershipFilter }))
              }
              className="min-h-[44px] border border-white/15 bg-black/40 px-3 text-sm text-slate-100 focus:border-cyan-400 focus:outline-none"
            >
              <option value="all">All Operators</option>
              <option value="owned">Owned Only</option>
              <option value="not-owned">Not Owned</option>
              <option value="rng-enabled">Enabled in RNG</option>
              <option value="rng-disabled">Excluded from RNG</option>
            </select>

            <select
              aria-label="Filter by faction"
              value={filters.faction}
              onChange={(e) => setFilters((prev) => ({ ...prev, faction: e.target.value }))}
              className="min-h-[44px] border border-white/15 bg-black/40 px-3 text-sm text-slate-100 focus:border-cyan-400 focus:outline-none"
            >
              <option value="">All Factions</option>
              {factions.map((f) => (
                <option key={f} value={f}>
                  {f}
                </option>
              ))}
            </select>
          </div>

          {/* Class Chips */}
          <div className="flex flex-wrap gap-1.5">
            {PROFESSIONS.map((prof) => {
              const active = filters.professions.includes(prof);
              return (
                <button
                  key={prof}
                  type="button"
                  onClick={() => toggleProfession(prof)}
                  className={`min-h-[36px] cursor-pointer border px-2.5 font-mono text-xs transition-colors ${
                    active
                      ? 'border-cyan-400 bg-cyan-400/20 text-cyan-200'
                      : 'border-white/10 bg-black/30 text-slate-300 hover:border-white/25'
                  }`}
                >
                  {prof}
                </button>
              );
            })}
          </div>

          {/* Rarity + Banner + Tag + Position */}
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex flex-wrap gap-1">
              {RARITIES.map((r) => {
                const active = filters.rarities.includes(r);
                return (
                  <button
                    key={r}
                    type="button"
                    onClick={() => toggleRarity(r)}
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
                const active = filters.bannerPools.includes(pool);
                return (
                  <button
                    key={pool}
                    type="button"
                    onClick={() => toggleBanner(pool)}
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
              aria-label="Filter by tag"
              value={filters.tag}
              onChange={(e) => setFilters((prev) => ({ ...prev, tag: e.target.value }))}
              className="min-h-[36px] border border-white/15 bg-black/40 px-2.5 text-xs text-slate-200"
            >
              <option value="">All Tags</option>
              {tags.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>

            <select
              aria-label="Filter by E2 status"
              value={filters.e2Status}
              onChange={(e) =>
                setFilters((prev) => ({ ...prev, e2Status: e.target.value as E2Filter }))
              }
              className="min-h-[36px] border border-white/15 bg-black/40 px-2.5 text-xs text-slate-200"
            >
              <option value="all">All Promotion Levels</option>
              <option value="e2">E2 Only (4★+)</option>
              <option value="not-e2">Not E2 (4★+)</option>
            </select>
          </div>

          {/* Bulk Ownership & E2 Actions & Filter Reset */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/10 pt-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-mono text-[10px] uppercase tracking-wider text-slate-400">
                Bulk Actions:
              </span>
              <TacticalButton
                variant="secondary"
                disabled={filteredOperators.length === 0}
                onClick={() =>
                  setPendingBulkAction({
                    kind: 'owned',
                    label: `Mark all ${filteredOperators.length} filtered operators as Owned?`,
                    ids: filteredOperators.map((op) => op.id),
                    value: true,
                  })
                }
              >
                <CheckSquare className="h-4 w-4" />
                Mark Filtered Owned ({filteredOperators.length})
              </TacticalButton>
              <TacticalButton
                variant="secondary"
                disabled={filteredOperators.length === 0}
                onClick={() =>
                  setPendingBulkAction({
                    kind: 'owned',
                    label: `Mark all ${filteredOperators.length} filtered operators as Unowned?`,
                    ids: filteredOperators.map((op) => op.id),
                    value: false,
                  })
                }
              >
                <Square className="h-4 w-4" />
                Mark Filtered Unowned ({filteredOperators.length})
              </TacticalButton>
              <TacticalButton
                variant="secondary"
                disabled={e2EligibleIds.length === 0}
                onClick={() =>
                  setPendingBulkAction({
                    kind: 'e2',
                    label: `Mark all ${e2EligibleIds.length} filtered 4★+ operators as E2?`,
                    ids: e2EligibleIds,
                    value: true,
                  })
                }
              >
                <CheckSquare className="h-4 w-4" />
                Mark All as E2 ({e2EligibleIds.length})
              </TacticalButton>
              <TacticalButton
                variant="secondary"
                disabled={e2EligibleIds.length === 0}
                onClick={() =>
                  setPendingBulkAction({
                    kind: 'e2',
                    label: `Mark all ${e2EligibleIds.length} filtered 4★+ operators as Non-E2?`,
                    ids: e2EligibleIds,
                    value: false,
                  })
                }
              >
                <Square className="h-4 w-4" />
                Mark All as Non-E2 ({e2EligibleIds.length})
              </TacticalButton>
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
        <div className="border border-white/10 bg-[#12161E]/80 p-8 text-center font-mono text-sm text-slate-400">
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
          <div className="chamfer-card w-full max-w-md border border-amber-400/40 bg-[#12161E] p-5 shadow-2xl">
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
