import { Clock, Check } from 'lucide-react';
import type { RecruitmentComboResult } from '../../../core/recruitment/recruitmentEngine';
import { OperatorPortrait } from '../../../components/OperatorPortrait';
import { StatusBadge } from '../../../components/StatusBadge';

interface ComboResultCardProps {
  combo: RecruitmentComboResult;
  ownedSet: ReadonlySet<string>;
  hideTimer?: boolean;
}

const RARITY_CARD_BORDER: Record<number, string> = {
  6: 'border-l-[#FF7A00]',
  5: 'border-l-[#F59E0B]',
  4: 'border-l-[#A855F7]',
  1: 'border-l-[#49A4CC]',
  3: 'border-l-[#2B7A9E]',
  2: 'border-l-slate-500',
};

const RARITY_CHIP_STYLE: Record<number, string> = {
  6: 'border-[#FF7A00]/60 bg-[#FF7A00]/15 text-[#FFB36B]',
  5: 'border-[#F59E0B]/60 bg-[#F59E0B]/15 text-[#FCD34D]',
  4: 'border-[#A855F7]/60 bg-[#A855F7]/15 text-[#D8B4FE]',
  3: 'border-[#2B7A9E]/50 bg-[#2B7A9E]/10 text-[#BEE3F5]',
  2: 'border-slate-500/50 bg-slate-700/25 text-slate-300',
  1: 'border-[#49A4CC]/60 bg-[#49A4CC]/15 text-[#BEE3F5]',
};

function getGuaranteedLabel(combo: RecruitmentComboResult): {
  label: string;
  tone: 'amber' | 'cyan' | 'crimson' | 'slate';
} {
  if (combo.guaranteedRarity === 6) return { label: '6★ TOP OP', tone: 'crimson' };
  if (combo.guaranteedRarity === 5) return { label: '5★', tone: 'amber' };
  if (combo.guaranteedRarity === 4) return { label: '4★+', tone: 'cyan' };
  if (combo.guaranteedRarity === 1) return { label: '1★ ROBOT', tone: 'cyan' };
  return { label: `${combo.guaranteedRarity}★+`, tone: 'slate' };
}

export function ComboResultCard({ combo, ownedSet, hideTimer = false }: ComboResultCardProps) {
  const badge = getGuaranteedLabel(combo);
  const borderClass = RARITY_CARD_BORDER[combo.guaranteedRarity] ?? 'border-l-slate-500';

  return (
    <div
      className={`border border-white/10 border-l-4 ${borderClass} bg-[#1D1F24]/95 p-3 sm:p-4`}
    >
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5">
          {combo.tags.map((tag) => (
            <span
              key={tag}
              className="border border-white/20 bg-[#242832] px-2.5 py-1 font-display text-xs font-bold uppercase tracking-wide text-white"
            >
              {tag}
            </span>
          ))}
        </div>

        <div className="flex items-center gap-2">
          {!hideTimer && (
            <span className="inline-flex items-center gap-1 border border-white/10 bg-[#22252B] px-2 py-0.5 font-mono text-[10px] font-bold text-slate-300">
              <Clock className="h-3 w-3 text-[#2B7A9E]" />
              {combo.timerAdvice}
            </span>
          )}
          <StatusBadge label={badge.label} tone={badge.tone} />
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        {combo.matchingOperators.map((op) => {
          const isOwned = ownedSet.has(op.id);
          const chipStyle = RARITY_CHIP_STYLE[op.rarity] ?? RARITY_CHIP_STYLE[3];

          return (
            <div
              key={op.id}
              className={`flex items-center gap-2 border px-2 py-1.5 ${chipStyle}`}
            >
              <div className="h-8 w-8 shrink-0 overflow-hidden border border-white/15 bg-[#111318]">
                <OperatorPortrait operatorId={op.id} operatorName={op.name} />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <span className="truncate font-display text-xs font-bold text-white">
                    {op.name}
                  </span>
                  {isOwned && (
                    <span
                      title="Owned in Roster"
                      className="inline-flex h-4 w-4 shrink-0 items-center justify-center bg-emerald-500/20 text-emerald-300"
                    >
                      <Check className="h-3 w-3" />
                    </span>
                  )}
                </div>
                <p className="font-mono text-[10px] leading-none opacity-90">
                  {op.rarity}★ {op.profession}
                </p>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
