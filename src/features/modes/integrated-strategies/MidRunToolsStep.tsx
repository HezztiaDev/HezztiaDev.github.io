import { ArrowLeft, ArrowUpCircle, Check, Dices, RotateCcw, Search, X } from 'lucide-react';
import { PROFESSIONS } from '../../../core/operators/catalog';
import { RARITY_COLORS } from '../../../core/assets/operatorAssets';
import type { Operator, Profession, Rarity } from '../../../core/operators/types';
import type { MidRunPickResult } from '../../../core/is/openingPicker';
import type { ISSquad, ISTheme } from '../../../core/is/types';
import { ChamferCard } from '../../../components/ChamferCard';
import { OperatorPortrait } from '../../../components/OperatorPortrait';
import { ProfessionIcon } from '../../../components/ProfessionIcon';
import { StatusBadge } from '../../../components/StatusBadge';
import { TacticalButton } from '../../../components/TacticalButton';

export interface RecruitedEntry {
  operatorId: string;
  upgraded: boolean;
}

interface MidRunToolsStepProps {
  activeTheme: ISTheme;
  activeSquad: ISSquad | null;
  operatorsById: ReadonlyMap<string, Operator>;
  midRunProfession: Profession;
  midRunRarity: Rarity | null;
  midRunHope: number;
  allowNonE2: boolean;
  allowNotObtained: boolean;
  midRunRarityPercentages: { low: number; '4': number; '5': number; '6': number };
  midRunPick: MidRunPickResult | null;
  midRunWarning: string | null;
  decisionRoll: { value: number; max: number; rollId: number } | null;
  recruitedEntries: RecruitedEntry[];
  recruitedIdSet: ReadonlySet<string>;
  onBackToOpening: () => void;
  onChangeProfession: (prof: Profession) => void;
  onChangeRarity: (rarity: Rarity | null) => void;
  onChangeHope: (hope: number) => void;
  onToggleAllowNonE2: (allow: boolean) => void;
  onToggleAllowNotObtained: (allow: boolean) => void;
  onMidRunPick: () => void;
  onRecruitOperator: (operatorId: string) => void;
  onUnrecruitOperator: (operatorId: string) => void;
  onSetUpgraded: (operatorId: string, upgraded: boolean) => void;
  onMarkNoE2AndReroll: (operatorId: string) => void;
  onMarkNotObtainedAndReroll: (operatorId: string) => void;
  onRollDecision: (max: number) => void;
  onOpenRecruitModal: () => void;
  onClearRun: () => void;
}

export function MidRunToolsStep({
  activeTheme,
  activeSquad,
  operatorsById,
  midRunProfession,
  midRunRarity,
  midRunHope,
  allowNonE2,
  allowNotObtained,
  midRunRarityPercentages,
  midRunPick,
  midRunWarning,
  decisionRoll,
  recruitedEntries,
  recruitedIdSet,
  onBackToOpening,
  onChangeProfession,
  onChangeRarity,
  onChangeHope,
  onToggleAllowNonE2,
  onToggleAllowNotObtained,
  onMidRunPick,
  onRecruitOperator,
  onUnrecruitOperator,
  onSetUpgraded,
  onMarkNoE2AndReroll,
  onMarkNotObtainedAndReroll,
  onRollDecision,
  onOpenRecruitModal,
  onClearRun,
}: MidRunToolsStepProps) {
  return (
    <>
      {activeSquad && (
        <div className="flex flex-wrap items-center justify-between gap-2 border border-white/10 bg-[#1A1C21]/85 px-4 py-2.5">
          <div className="flex items-center gap-2.5">
            <img
              src={`${import.meta.env.BASE_URL}${activeSquad.iconPath}`}
              alt={activeSquad.name}
              className="h-8 w-8 shrink-0 object-contain"
            />
            <div>
              <p className="font-mono text-xs font-bold text-slate-100">{activeSquad.name}</p>
              <p className="text-[11px] text-slate-400">{activeSquad.effectSummary}</p>
            </div>
          </div>
          <TacticalButton variant="secondary" onClick={onBackToOpening}>
            <ArrowLeft className="h-4 w-4" />
            Opening Vouchers
          </TacticalButton>
        </div>
      )}

      {/* Voucher Picker */}
      <ChamferCard title="Voucher Picker">
        <div className="space-y-4">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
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
                      onClick={() => onChangeProfession(p)}
                      className={`chamfer-sm flex min-h-[44px] min-w-[44px] cursor-pointer items-center justify-center border px-2.5 py-1.5 transition-all ${
                        selected
                          ? 'border-[#49A4CC] bg-[#2B7A9E]/30 '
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
              <span className="block font-mono text-xs text-slate-400">Rarity Lock (Optional)</span>
              <div className="flex flex-wrap gap-1.5" role="group" aria-label="Mid-run voucher rarity">
                {([1, 2, 3, 4, 5, 6] as Rarity[]).map((r) => {
                  const selected = midRunRarity === r;
                  const rarityStyle = RARITY_COLORS[r];
                  return (
                    <button
                      key={r}
                      type="button"
                      aria-label={`${r}★`}
                      aria-pressed={selected}
                      onClick={() => onChangeRarity(selected ? null : r)}
                      className={`min-h-[44px] min-w-[44px] cursor-pointer border px-2.5 py-1.5 font-mono text-xs font-bold transition-all ${
                        selected
                          ? `${rarityStyle.border} ${rarityStyle.bg} ${rarityStyle.text}`
                          : 'border-white/15 bg-black/40 text-slate-300 hover:border-white/35 hover:bg-white/5'
                      }`}
                    >
                      {r}★
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {midRunRarity === null && (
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
                      onClick={() => onChangeHope(h)}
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
          )}

          <div className="flex flex-wrap items-center gap-4">
            <TacticalButton variant="secondary" onClick={onMidRunPick}>
              <Dices className="h-4 w-4" />
              Pick Operator
            </TacticalButton>

            <div className="flex flex-wrap gap-4 text-xs text-slate-300">
              <label className="inline-flex cursor-pointer items-center gap-2 font-mono">
                <input
                  type="checkbox"
                  checked={allowNonE2}
                  onChange={(e) => onToggleAllowNonE2(e.target.checked)}
                  className="h-4 w-4 accent-[#3B9AD0]"
                />
                Allow Non-E2
              </label>
              <label className="inline-flex cursor-pointer items-center gap-2 font-mono">
                <input
                  type="checkbox"
                  checked={allowNotObtained}
                  onChange={(e) => onToggleAllowNotObtained(e.target.checked)}
                  className="h-4 w-4 accent-[#3B9AD0]"
                />
                Allow Not Obtained
              </label>
            </div>
          </div>

          {/* Fixed-size Rarity Probability Bar (for new recruit rolls) */}
          {midRunRarity === null && (
            <div className="space-y-1.5 border-t border-white/10 pt-3">
              <div
                data-testid="rarity-probability-bar"
                className="flex h-3 w-full overflow-hidden border border-white/15 bg-black/50"
              >
                <div
                  style={{ width: `${midRunRarityPercentages.low}%` }}
                  className="h-full bg-[#49A4CC] transition-all duration-300"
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
                  <span className="inline-block h-2 w-2 bg-[#49A4CC]" />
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
          )}
        </div>

        {midRunWarning && (
          <p className="mt-3 font-mono text-xs text-amber-300">{midRunWarning}</p>
        )}

        {midRunPick && (
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border border-[#49A4CC]/45 bg-black/40 p-3">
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
                <p className="font-mono text-xs text-[#7CC4E4]">
                  {midRunPick.operator.rarity}★ {midRunPick.operator.profession}
                  {midRunPick.action === 'recruit' ? ` · Cost: ${midRunPick.hopeCost} Hope` : ' · Promotion'}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {midRunPick.action === 'recruit' ? (
                <button
                  type="button"
                  onClick={() => onRecruitOperator(midRunPick.operator.id)}
                  disabled={recruitedIdSet.has(midRunPick.operator.id)}
                  className="inline-flex min-h-[36px] cursor-pointer items-center gap-1 border border-[#49A4CC]/60 bg-[#2B7A9E]/25 px-2.5 py-1 font-mono text-[11px] font-bold text-[#BEE3F5] hover:bg-[#2B7A9E]/35 disabled:cursor-default disabled:opacity-50"
                >
                  <Check className="h-3.5 w-3.5" />
                  {recruitedIdSet.has(midRunPick.operator.id) ? 'Confirmed' : 'Confirm Choice'}
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => onSetUpgraded(midRunPick.operator.id, true)}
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
                  onClick={() => onMarkNoE2AndReroll(midRunPick.operator.id)}
                  className="inline-flex min-h-[36px] cursor-pointer items-center gap-1 border border-amber-400/50 bg-amber-500/10 px-2.5 py-1 font-mono text-[11px] font-bold text-amber-300 hover:bg-amber-500/20"
                >
                  NO E2
                </button>
              )}

              <button
                type="button"
                onClick={() => onMarkNotObtainedAndReroll(midRunPick.operator.id)}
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
                onClick={() => onRollDecision(max)}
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
                  className="animate-dice-tumble flex h-16 w-16 items-center justify-center border-2 bg-[#1A1C21] shadow-lg"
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
              onClick={onOpenRecruitModal}
            >
              <Search className="h-4 w-4" />
            </TacticalButton>
            <TacticalButton variant="danger" onClick={onClearRun}>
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
              const op = operatorsById.get(entry.operatorId);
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
                    onClick={() => onUnrecruitOperator(op.id)}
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
                          onClick={() => onSetUpgraded(op.id, !entry.upgraded)}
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
  );
}
