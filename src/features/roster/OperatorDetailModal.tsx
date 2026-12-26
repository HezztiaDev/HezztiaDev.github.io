import { Ban, Check, X } from 'lucide-react';
import type { Operator } from '../../core/operators/types';
import { RARITY_COLORS } from '../../core/assets/operatorAssets';
import { OperatorPortrait } from '../../components/OperatorPortrait';
import { StatusBadge } from '../../components/StatusBadge';
import { TacticalButton } from '../../components/TacticalButton';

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
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
    >
      <div className="chamfer-card w-full max-w-lg border border-white/15 bg-[#12161E] shadow-2xl">
        <div className="flex items-center justify-between border-b border-white/10 px-5 py-3">
          <div className="flex items-center gap-2">
            <span className={`font-mono text-xs font-bold ${rarityStyle.text}`}>
              {operator.rarity}★
            </span>
            <h3 id="operator-detail-title" className="font-mono text-base font-bold text-slate-100">
              {operator.name}
            </h3>
          </div>
          <button
            type="button"
            aria-label="Close operator details"
            onClick={onClose}
            className="flex h-9 w-9 cursor-pointer items-center justify-center border border-white/10 text-slate-400 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-4 p-5">
          <div className="flex gap-4">
            <div className={`h-24 w-24 shrink-0 overflow-hidden border-2 ${rarityStyle.border}`}>
              <OperatorPortrait operatorId={operator.id} operatorName={operator.name} />
            </div>
            <div className="space-y-1.5 text-xs">
              <div className="flex flex-wrap gap-1.5">
                <StatusBadge label={operator.profession} tone="cyan" />
                <StatusBadge label={operator.branch} tone="slate" />
                <StatusBadge label={operator.position} tone="slate" />
                <StatusBadge label={operator.bannerPool} tone="amber" />
              </div>
              <p className="text-slate-300">
                <span className="font-mono text-slate-500">Faction:</span> {operator.faction.name}
              </p>
              <p className="text-slate-300">
                <span className="font-mono text-slate-500">Tags:</span>{' '}
                {operator.tags.length > 0 ? operator.tags.join(', ') : 'None'}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-4 gap-2 border border-white/10 bg-black/35 p-3 text-center font-mono">
            <div>
              <p className="text-[10px] text-slate-500">MAX HP</p>
              <p className="text-sm font-bold text-slate-100">{operator.stats.maxHp}</p>
            </div>
            <div>
              <p className="text-[10px] text-slate-500">ATK</p>
              <p className="text-sm font-bold text-cyan-300">{operator.stats.atk}</p>
            </div>
            <div>
              <p className="text-[10px] text-slate-500">DEF</p>
              <p className="text-sm font-bold text-slate-100">{operator.stats.def}</p>
            </div>
            <div>
              <p className="text-[10px] text-slate-500">RES</p>
              <p className="text-sm font-bold text-slate-100">{operator.stats.res}</p>
            </div>
            <div>
              <p className="text-[10px] text-slate-500">DP COST</p>
              <p className="text-sm font-bold text-amber-300">{operator.stats.cost}</p>
            </div>
            <div>
              <p className="text-[10px] text-slate-500">BLOCK</p>
              <p className="text-sm font-bold text-slate-100">{operator.stats.blockCnt}</p>
            </div>
            <div className="col-span-2">
              <p className="text-[10px] text-slate-500">ATK INTERVAL</p>
              <p className="text-sm font-bold text-slate-100">{operator.stats.attackTime}s</p>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <TacticalButton
              variant={isOwned ? 'primary' : 'secondary'}
              className="flex-1"
              onClick={() => onToggleOwned(operator.id)}
            >
              <Check className="h-4 w-4" />
              {isOwned ? 'Owned in Roster' : 'Mark as Owned'}
            </TacticalButton>
            {operator.rarity >= 4 && (
              <TacticalButton
                variant={isE2 ? 'primary' : 'secondary'}
                className="flex-1"
                onClick={() => onToggleE2(operator.id)}
              >
                {isE2 ? 'Promoted: E2' : 'Not E2'}
              </TacticalButton>
            )}
            <TacticalButton
              variant={isDisabled ? 'danger' : 'secondary'}
              className="flex-1"
              onClick={() => onToggleDisabled(operator.id)}
            >
              <Ban className="h-4 w-4" />
              {isDisabled ? 'Excluded from RNG' : 'Enabled in RNG'}
            </TacticalButton>
          </div>
        </div>
      </div>
    </div>
  );
}
