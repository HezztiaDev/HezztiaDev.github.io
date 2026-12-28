import { memo, useEffect, useMemo, useState } from 'react';
import { Check, Search, X } from 'lucide-react';
import { ALL_OPERATORS } from '../../../core/operators/catalog';
import { RARITY_COLORS } from '../../../core/assets/operatorAssets';
import { OperatorPortrait } from '../../../components/OperatorPortrait';
import { ProfessionIcon } from '../../../components/ProfessionIcon';
import { TacticalButton } from '../../../components/TacticalButton';

const MODAL_PAGE_SIZE = 60;

interface RecruitOperatorModalProps {
  isOpen: boolean;
  recruitedIdSet: ReadonlySet<string>;
  onAddOperators: (operatorIds: string[]) => void;
  onClose: () => void;
}

/**
 * Paginated modal for manually adding operators to the current IS run.
 * Isolated and memoized so search typing/selection does not re-render IntegratedStrategiesPage.
 */
export const RecruitOperatorModal = memo(function RecruitOperatorModal({
  isOpen,
  recruitedIdSet,
  onAddOperators,
  onClose,
}: RecruitOperatorModalProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedToAdd, setSelectedToAdd] = useState<Set<string>>(new Set());
  const [visibleCount, setVisibleCount] = useState(MODAL_PAGE_SIZE);

  useEffect(() => {
    if (!isOpen) {
      setSearchQuery('');
      setSelectedToAdd(new Set());
      setVisibleCount(MODAL_PAGE_SIZE);
    }
  }, [isOpen]);

  useEffect(() => {
    setVisibleCount(MODAL_PAGE_SIZE);
  }, [searchQuery]);

  const filteredOperators = useMemo(() => {
    if (!isOpen) return [];
    const q = searchQuery.trim().toLowerCase();
    const selectedOps: typeof ALL_OPERATORS = [];
    const otherOps: typeof ALL_OPERATORS = [];

    for (const op of ALL_OPERATORS) {
      if (selectedToAdd.has(op.id)) {
        selectedOps.push(op);
      } else if (!q || op.name.toLowerCase().includes(q)) {
        otherOps.push(op);
      }
    }

    return [...selectedOps, ...otherOps];
  }, [isOpen, searchQuery, selectedToAdd]);

  const visibleOperators = useMemo(
    () => filteredOperators.slice(0, visibleCount),
    [filteredOperators, visibleCount],
  );

  if (!isOpen) return null;

  const toggleSelect = (operatorId: string) => {
    setSelectedToAdd((prev) => {
      const next = new Set(prev);
      if (next.has(operatorId)) next.delete(operatorId);
      else next.add(operatorId);
      return next;
    });
  };

  const handleConfirm = () => {
    if (selectedToAdd.size === 0) return;
    onAddOperators(Array.from(selectedToAdd));
    onClose();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Add operators to recruited list"
      onKeyDown={(e) => {
        if (e.key === 'Escape') onClose();
      }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
    >
      <div className="flex max-h-[85vh] w-full max-w-3xl flex-col border border-[#49A4CC]/45 bg-[#1A1C21] shadow-2xl">
        <header className="flex items-center justify-between border-b border-white/10 bg-[#1B1D22] px-4 py-3">
          <div className="flex items-center gap-2">
            <Search className="h-4 w-4 text-[#7CC4E4]" />
            <h3 className="font-mono text-sm font-bold uppercase tracking-wider text-slate-100">
              Add Operators to Run
            </h3>
          </div>
          <button
            type="button"
            aria-label="Close operator search"
            onClick={onClose}
            className="inline-flex h-8 w-8 cursor-pointer items-center justify-center border border-white/15 text-slate-300 hover:border-[#49A4CC] hover:text-white"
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
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="min-h-[42px] w-full border border-white/15 bg-black/40 pr-3 pl-9 text-sm text-slate-100 placeholder:text-slate-500 focus:border-[#49A4CC] focus:outline-none"
            />
          </label>
        </div>

        <div className="flex-1 overflow-y-auto p-3">
          {filteredOperators.length === 0 ? (
            <p className="py-8 text-center font-mono text-xs text-slate-400">
              No operators match "{searchQuery}".
            </p>
          ) : (
            <div className="space-y-3">
              <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                {visibleOperators.map((op) => {
                  const alreadyRecruited = recruitedIdSet.has(op.id);
                  const isSelected = selectedToAdd.has(op.id);
                  const rarityStyle = RARITY_COLORS[op.rarity];
                  return (
                    <button
                      key={op.id}
                      type="button"
                      disabled={alreadyRecruited}
                      onClick={() => toggleSelect(op.id)}
                      aria-pressed={isSelected}
                      className={`chamfer-sm flex cursor-pointer items-center gap-2.5 border p-2 text-left transition-all disabled:cursor-not-allowed disabled:opacity-45 ${
                        isSelected
                          ? 'border-[#49A4CC] bg-[#2B7A9E]/25 '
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
                          <span className="font-mono text-[10px] text-[#7CC4E4]">Recruited</span>
                        ) : isSelected ? (
                          <span className="font-mono text-[10px] font-bold text-[#7CC4E4]">
                            Selected
                          </span>
                        ) : null}
                      </div>
                    </button>
                  );
                })}
              </div>
              {visibleOperators.length < filteredOperators.length && (
                <div className="flex justify-center pt-1">
                  <TacticalButton
                    variant="secondary"
                    onClick={() => setVisibleCount((prev) => prev + MODAL_PAGE_SIZE)}
                  >
                    Load More ({filteredOperators.length - visibleOperators.length} remaining)
                  </TacticalButton>
                </div>
              )}
            </div>
          )}
        </div>

        <footer className="flex flex-wrap items-center justify-between gap-2 border-t border-white/10 bg-[#1B1D22] px-4 py-3">
          <span className="font-mono text-xs text-slate-300">
            {selectedToAdd.size} selected
          </span>
          <div className="flex items-center gap-2">
            <TacticalButton variant="secondary" onClick={onClose}>
              Cancel
            </TacticalButton>
            <TacticalButton
              variant="primary"
              disabled={selectedToAdd.size === 0}
              onClick={handleConfirm}
            >
              <Check className="h-4 w-4" />
              Add Selected
            </TacticalButton>
          </div>
        </footer>
      </div>
    </div>
  );
});
