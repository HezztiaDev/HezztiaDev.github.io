import { Ban, Check, ChevronsUp, X } from 'lucide-react';
import type { Operator } from '../../core/operators/types';
import { getBranchDisplayName, RARITY_COLORS } from '../../core/assets/operatorAssets';
import { BranchIcon } from '../../components/BranchIcon';
import { OperatorPortrait } from '../../components/OperatorPortrait';
import { ProfessionIcon } from '../../components/ProfessionIcon';
import { StatusBadge } from '../../components/StatusBadge';

interface OperatorDetailModalProps {
  operator: Operator | null;
  isOwned: boolean;
  isE2: boolean;
  isDisabled: boolean;
  onToggleOwned: (id: string) => void;
  onToggleE2: (id: string) => void;
  onToggleDisabled: (id: string) => void;
  onClose: () => void;
}

const RARITY_ACCENT_BAR: Record<Operator['rarity'], string> = {
  6: 'bg-[#FF7A00]',
  5: 'bg-[#FFB800]',
  4: 'bg-[#B57BFF]',
  3: 'bg-[#00B5E2]',
  2: 'bg-emerald-400',
  1: 'bg-slate-400',
};

export function OperatorDetailModal({
  operator,
  isOwned,
  isE2,
  isDisabled,
  onToggleOwned,
  onToggleE2,
  onToggleDisabled,
  onClose,
}: OperatorDetailModalProps) {
  if (!operator) return null;

  const rarityStyle = RARITY_COLORS[operator.rarity];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="operator-detail-title"
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="chamfer-card w-full max-w-xl overflow-hidden border border-white/15 bg-[#1A1C21] shadow-2xl"
      >
        <div className={`h-1.5 w-full ${RARITY_ACCENT_BAR[operator.rarity]}`} />

        <header className="flex items-center justify-between border-b border-white/10 bg-[#171B24] px-5 py-3.5">
          <div className="flex min-w-0 items-center gap-2.5">
            <span
              className={`shrink-0 border px-2 py-0.5 font-mono text-xs font-bold ${rarityStyle.border} ${rarityStyle.bg} ${rarityStyle.text}`}
            >
              {operator.rarity}★
            </span>
            <h3
              id="operator-detail-title"
              className="truncate font-display text-xl font-extrabold uppercase tracking-wide text-white"
            >
              {operator.name}
            </h3>
          </div>
          <button
            type="button"
            aria-label="Close operator details"
            onClick={onClose}
            className="flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center border border-white/15 bg-black/30 text-slate-400 transition-colors hover:border-[#49A4CC]/60 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </header>

        <div className="space-y-4 p-5">
          {/* Portrait + Class / Archetype / Metadata */}
          <div className="flex flex-col gap-4 sm:flex-row">
            <div className="relative h-28 w-28 shrink-0 overflow-hidden border border-white/20 bg-[#0A0C10]">
              <OperatorPortrait operatorId={operator.id} operatorName={operator.name} />
              <div className={`absolute inset-x-0 bottom-0 h-1 ${RARITY_ACCENT_BAR[operator.rarity]}`} />
            </div>

            <div className="min-w-0 flex-1 space-y-2.5">
              {/* Class & Archetype */}
              <div className="grid grid-cols-2 gap-2">
                <div className="flex items-center gap-2 border border-white/10 bg-black/35 px-2.5 py-2">
                  <ProfessionIcon profession={operator.profession} className="h-6 w-6 shrink-0" />
                  <div className="min-w-0">
                    <p className="font-mono text-[9px] uppercase tracking-wider text-slate-500">
                      Class
                    </p>
                    <p className="truncate font-mono text-xs font-bold text-slate-100">
                      {operator.profession}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2 border border-white/10 bg-black/35 px-2.5 py-2">
                  <BranchIcon
                    branch={operator.branch}
                    profession={operator.profession}
                    className="h-6 w-6 shrink-0"
                  />
                  <div className="min-w-0">
                    <p className="font-mono text-[9px] uppercase tracking-wider text-slate-500">
                      Archetype
                    </p>
                    <p className="truncate font-mono text-xs font-bold text-slate-100">
                      {getBranchDisplayName(operator.branch)}
                    </p>
                  </div>
                </div>
              </div>

              {/* Position, Banner, Faction & Tags */}
              <div className="flex flex-wrap items-center gap-1.5">
                <StatusBadge label={operator.position} tone="cyan" />
                <StatusBadge label={operator.bannerPool} tone="amber" />
                <StatusBadge label={operator.faction.name} tone="slate" />
              </div>

              {operator.tags.length > 0 && (
                <div className="flex flex-wrap items-center gap-1">
                  {operator.tags.map((tag) => (
                    <span
                      key={tag}
                      className="border border-white/10 bg-white/5 px-1.5 py-0.5 font-mono text-[10px] text-slate-300"
                    >
                      {tag}
                    </span>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Combat Stats */}
          <div className="grid grid-cols-4 gap-2">
            {[
              { label: 'MAX HP', value: operator.stats.maxHp, color: 'text-slate-100' },
              { label: 'ATK', value: operator.stats.atk, color: 'text-[#7CC4E4]' },
              { label: 'DEF', value: operator.stats.def, color: 'text-slate-100' },
              { label: 'RES', value: operator.stats.res, color: 'text-slate-100' },
              { label: 'DP COST', value: operator.stats.cost, color: 'text-amber-300' },
              { label: 'BLOCK', value: operator.stats.blockCnt, color: 'text-slate-100' },
              {
                label: 'ATK INTERVAL',
                value: `${operator.stats.attackTime}s`,
                color: 'text-slate-100',
                span: 'col-span-2',
              },
            ].map((stat) => (
              <div
                key={stat.label}
                className={`border border-white/10 bg-black/35 px-3 py-2 text-center font-mono ${stat.span ?? ''}`}
              >
                <p className="text-[9px] tracking-wider text-slate-500">{stat.label}</p>
                <p className={`mt-0.5 text-sm font-bold ${stat.color}`}>{stat.value}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Bottom Action Bar */}
        <footer
          className={`grid gap-2 border-t border-white/10 bg-[#0D1016] px-5 py-3.5 ${
            operator.rarity >= 4 ? 'sm:grid-cols-3' : 'sm:grid-cols-2'
          }`}
        >
          <button
            type="button"
            onClick={() => onToggleOwned(operator.id)}
            className={`flex min-h-[40px] cursor-pointer items-center justify-center gap-2 border px-3 py-2 font-mono text-xs font-bold uppercase tracking-wider transition-all ${
              isOwned
                ? 'border-[#2B7A9E] bg-[#2B7A9E]/20 text-[#BEE3F5] hover:bg-[#2B7A9E]/30'
                : 'border-white/15 bg-[#1A1E27] text-slate-300 hover:border-white/35 hover:text-white'
            }`}
          >
            <Check className="h-3.5 w-3.5 shrink-0" />
            <span>{isOwned ? 'Owned in Roster' : 'Mark as Owned'}</span>
          </button>

          {operator.rarity >= 4 && (
            <button
              type="button"
              onClick={() => onToggleE2(operator.id)}
              className={`flex min-h-[40px] cursor-pointer items-center justify-center gap-2 border px-3 py-2 font-mono text-xs font-bold uppercase tracking-wider transition-all ${
                isE2
                  ? 'border-purple-400 bg-purple-500/20 text-purple-200 hover:bg-purple-500/30'
                  : 'border-white/15 bg-[#1A1E27] text-slate-300 hover:border-white/35 hover:text-white'
              }`}
            >
              <ChevronsUp className="h-4 w-4 shrink-0" />
              <span>{isE2 ? 'Promoted: E2' : 'Not E2'}</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => onToggleDisabled(operator.id)}
            className={`flex min-h-[40px] cursor-pointer items-center justify-center gap-2 border px-3 py-2 font-mono text-xs font-bold uppercase tracking-wider transition-all ${
              isDisabled
                ? 'border-rose-500/80 bg-rose-500/20 text-rose-200 hover:bg-rose-500/30'
                : 'border-white/15 bg-[#1A1E27] text-slate-300 hover:border-white/35 hover:text-white'
            }`}
          >
            <Ban className="h-3.5 w-3.5 shrink-0" />
            <span>{isDisabled ? 'Excluded from RNG' : 'Enabled in RNG'}</span>
          </button>
        </footer>
      </div>
    </div>
  );
}
