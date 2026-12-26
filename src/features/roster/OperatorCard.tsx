import { Ban, Check, Info } from 'lucide-react';
import type { Operator } from '../../core/operators/types';
import { RARITY_COLORS } from '../../core/assets/operatorAssets';
import { BranchIcon } from '../../components/BranchIcon';
import { OperatorPortrait } from '../../components/OperatorPortrait';
import { ProfessionIcon } from '../../components/ProfessionIcon';

interface OperatorCardProps {
  operator: Operator;
  isOwned: boolean;
  isE2: boolean;
  isDisabled: boolean;
  onToggleOwned: (id: string) => void;
  onToggleE2: (id: string) => void;
  onInspect: (operator: Operator) => void;
}

const RARITY_BAR: Record<Operator['rarity'], string> = {
  6: 'bg-[#FF7A00]',
  5: 'bg-[#FFB800]',
  4: 'bg-[#B57BFF]',
  3: 'bg-[#00B5E2]',
  2: 'bg-emerald-400',
  1: 'bg-slate-400',
};

export function OperatorCard({
  operator,
  isOwned,
  isE2,
  isDisabled,
  onToggleOwned,
  onToggleE2,
  onInspect,
}: OperatorCardProps) {
  const rarityStyle = RARITY_COLORS[operator.rarity];
  const canE2 = operator.rarity >= 4;

  return (
    <div
      className={`group relative flex flex-col overflow-hidden border shadow-md transition-all ${
        isOwned ? 'border-white/15 bg-[#202329] text-slate-100' : 'border-white/10 bg-[#17191E] text-slate-400'
      }`}
    >
      <button
        type="button"
        onClick={() => onToggleOwned(operator.id)}
        aria-pressed={isOwned}
        aria-label={`Toggle ${operator.name} owned`}
        className="relative aspect-square w-full cursor-pointer overflow-hidden bg-[#141518] text-left"
      >
        <OperatorPortrait
          operatorId={operator.id}
          operatorName={operator.name}
          className={isOwned ? '' : 'grayscale opacity-45'}
        />

        <span
          title={`${operator.rarity}★ ${operator.profession} · ${operator.branch}`}
          className={`absolute top-1.5 left-1.5 inline-flex items-center gap-1.5 border bg-black/75 px-2 py-1 font-mono text-xs font-bold shadow ${rarityStyle.border} ${rarityStyle.text}`}
        >
          <span>{operator.rarity}★</span>
          <ProfessionIcon profession={operator.profession} className="h-4 w-4" />
          <BranchIcon branch={operator.branch} profession={operator.profession} className="h-4 w-4" />
        </span>

        {isOwned ? (
          <span
            title="Owned in your roster (click to mark Not Owned)"
            className="absolute right-1.5 bottom-1.5 inline-flex items-center gap-1 bg-[#0098DC] px-1.5 py-0.5 font-mono text-[9px] font-bold text-white shadow"
          >
            <Check className="h-3 w-3" />
            OWNED
          </span>
        ) : (
          <span
            title="Not Owned (click to mark Owned)"
            className="absolute right-1.5 bottom-1.5 bg-black/80 px-1.5 py-0.5 font-mono text-[9px] font-semibold text-slate-300"
          >
            UNOWNED
          </span>
        )}

        {isDisabled && (
          <span
            title="Excluded from RNG"
            className="absolute bottom-1.5 left-1.5 flex h-6 w-6 items-center justify-center bg-[#C2410C] text-white shadow"
          >
            <Ban className="h-3.5 w-3.5" />
          </span>
        )}
      </button>

      {/* Rarity accent strip */}
      <div className={`h-1 w-full ${RARITY_BAR[operator.rarity]}`} />

      <div className="flex items-center justify-between gap-1 px-2 py-1.5">
        <div className="min-w-0">
          <p className="truncate font-display text-sm font-bold leading-tight">{operator.name}</p>
          <p className="truncate text-[10px] text-slate-400">{operator.branch}</p>
        </div>
        <div className="flex shrink-0 items-center gap-1">
          {canE2 && (
            <button
              type="button"
              aria-pressed={isE2}
              aria-label={`Toggle ${operator.name} E2`}
              onClick={() => onToggleE2(operator.id)}
              className={`h-7 cursor-pointer border px-1.5 font-mono text-[10px] font-bold transition-colors ${
                isE2
                  ? 'border-purple-500 bg-purple-600 text-white'
                  : 'border-white/15 bg-black/30 text-slate-300 hover:border-white/35'
              }`}
            >
              E2
            </button>
          )}
          <button
            type="button"
            aria-label={`Inspect ${operator.name}`}
            onClick={() => onInspect(operator)}
            className="flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center border border-white/15 bg-black/30 text-slate-300 hover:border-[#0098DC] hover:text-[#0098DC]"
          >
            <Info className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}
