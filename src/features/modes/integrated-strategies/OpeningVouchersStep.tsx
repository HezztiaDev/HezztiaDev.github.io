import { ArrowLeft, ArrowRight, Check, Dices, Lock, RefreshCw, Unlock, X } from 'lucide-react';
import { ALL_OPERATORS, PROFESSIONS } from '../../../core/operators/catalog';
import { RARITY_COLORS } from '../../../core/assets/operatorAssets';
import type { Profession } from '../../../core/operators/types';
import type { OpeningTrioResult } from '../../../core/is/openingPicker';
import type { ISSquad, ISTheme } from '../../../core/is/types';
import { ChamferCard } from '../../../components/ChamferCard';
import { OperatorPortrait } from '../../../components/OperatorPortrait';
import { ProfessionIcon } from '../../../components/ProfessionIcon';
import { StatusBadge } from '../../../components/StatusBadge';
import { TacticalButton } from '../../../components/TacticalButton';

export type ISPoolSource = 'active-roster' | 'full-roster' | 'only-e2' | 'full-catalog';

interface OpeningVouchersStepProps {
  activeTheme: ISTheme;
  activeSquad: ISSquad | null;
  startingHope: number;
  poolSource: ISPoolSource;
  poolSize: number;
  onlyE2Count: number;
  activeRosterCount: number;
  ownedCount: number;
  vouchers: [Profession, Profession, Profession];
  matchingPresetId: string;
  trioResult: OpeningTrioResult | null;
  lockedIndices: ReadonlySet<number>;
  isOpeningConfirmed: boolean;
  onChangePoolSource: (source: ISPoolSource) => void;
  onSelectPreset: (professions: [Profession, Profession, Profession]) => void;
  onSelectVoucherProfession: (index: number, profession: Profession) => void;
  onRollOpening: (preserveLocks: boolean) => void;
  onConfirmOpeningTrio: () => void;
  onToggleLock: (index: number) => void;
  onNoE2AndReroll: (index: number, operatorId: string) => void;
  onNotObtainedAndReroll: (index: number, operatorId: string) => void;
  onBackToSquad: () => void;
  onSkipToMidRun: () => void;
}

export function OpeningVouchersStep({
  activeTheme,
  activeSquad,
  startingHope,
  poolSource,
  poolSize,
  onlyE2Count,
  activeRosterCount,
  ownedCount,
  vouchers,
  matchingPresetId,
  trioResult,
  lockedIndices,
  isOpeningConfirmed,
  onChangePoolSource,
  onSelectPreset,
  onSelectVoucherProfession,
  onRollOpening,
  onConfirmOpeningTrio,
  onToggleLock,
  onNoE2AndReroll,
  onNotObtainedAndReroll,
  onBackToSquad,
  onSkipToMidRun,
}: OpeningVouchersStepProps) {
  return (
    <ChamferCard
      title="Opening Recruitment Decision"
      accent="amber"
      rightSlot={
        <div className="flex flex-wrap items-center gap-2">
          {activeSquad && <StatusBadge label={activeSquad.name} tone="cyan" />}
          <TacticalButton variant="secondary" onClick={onBackToSquad}>
            <ArrowLeft className="h-4 w-4" />
            Change Squad
          </TacticalButton>
        </div>
      }
    >
      <div className="space-y-4">
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="space-y-1 text-xs">
            <span className="font-mono text-slate-400">Operator Pool</span>
            <select
              aria-label="IS Operator Pool"
              value={poolSource}
              onChange={(e) => onChangePoolSource(e.target.value as ISPoolSource)}
              className="min-h-[44px] w-full border border-white/15 bg-black/40 px-3 text-sm text-slate-100"
            >
              <option value="full-catalog">Full Catalog ({ALL_OPERATORS.length})</option>
              <option value="only-e2">Only E2 ({onlyE2Count})</option>
              <option value="active-roster">My Active Roster ({activeRosterCount})</option>
              <option value="full-roster">My Full Roster ({ownedCount})</option>
            </select>
          </label>

          <label className="space-y-1 text-xs">
            <span className="font-mono text-slate-400">Voucher Preset</span>
            <select
              aria-label="Voucher Preset"
              value={matchingPresetId}
              onChange={(e) => {
                const found = activeTheme.openingVoucherSets.find((v) => v.id === e.target.value);
                if (found) onSelectPreset(found.professions);
              }}
              className="min-h-[44px] w-full border border-white/15 bg-black/40 px-3 text-sm text-slate-100"
            >
              {activeTheme.openingVoucherSets.map((preset) => (
                <option key={preset.id} value={preset.id}>
                  {preset.name}
                </option>
              ))}
              <option value="custom" disabled>
                Custom Vouchers
              </option>
            </select>
          </label>
        </div>

        <div className="grid gap-3 md:grid-cols-3">
          {vouchers.map((prof, idx) => (
            <div key={idx} className="space-y-1.5 border border-white/10 bg-black/25 p-2.5">
              <span className="block font-mono text-[10px] font-bold uppercase tracking-wider text-slate-400">
                Voucher {idx + 1}
              </span>
              <div
                className="flex flex-wrap gap-1.5"
                role="group"
                aria-label={`Voucher ${idx + 1} class`}
              >
                {PROFESSIONS.map((p) => {
                  const selected = prof === p;
                  return (
                    <button
                      key={p}
                      type="button"
                      aria-label={p}
                      aria-pressed={selected}
                      title={p}
                      onClick={() => onSelectVoucherProfession(idx, p)}
                      className={`chamfer-sm flex min-h-[38px] min-w-[38px] cursor-pointer items-center justify-center border px-2 py-1 transition-all ${
                        selected
                          ? 'border-cyan-400 bg-cyan-500/20 ring-1 ring-cyan-400/50'
                          : 'border-white/15 bg-black/40 hover:border-white/35 hover:bg-white/5'
                      }`}
                    >
                      <ProfessionIcon profession={p} className="h-5 w-5" />
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>

        <div className="flex flex-wrap gap-2">
          <TacticalButton
            variant="primary"
            disabled={poolSize === 0}
            onClick={() => onRollOpening(false)}
          >
            <Dices className="h-4 w-4" />
            Roll
          </TacticalButton>
          {trioResult && (
            <>
              <TacticalButton
                variant="secondary"
                disabled={poolSize === 0}
                onClick={() => onRollOpening(true)}
              >
                <RefreshCw className="h-4 w-4" />
                Re-roll Unlocked
              </TacticalButton>
              <TacticalButton variant="primary" onClick={onConfirmOpeningTrio}>
                <Check className="h-4 w-4" />
                {isOpeningConfirmed ? 'Continue to Mid-Run' : 'Confirm Choice'}
              </TacticalButton>
            </>
          )}
          <TacticalButton variant="secondary" onClick={onSkipToMidRun}>
            Skip to Mid-Run
            <ArrowRight className="h-4 w-4" />
          </TacticalButton>
        </div>

        {trioResult && (
          <div className="space-y-3 border-t border-white/10 pt-4">
            <div className="flex flex-wrap items-center gap-3 font-mono text-xs">
              <StatusBadge label={`HOPE: ${trioResult.totalHopeSpent} / ${startingHope}`} tone="amber" />
            </div>

            {trioResult.warnings.length > 0 && (
              <div role="alert" className="border border-amber-400/40 bg-amber-500/10 p-2.5 text-xs text-amber-200">
                {trioResult.warnings.map((w) => (
                  <p key={w}>{w}</p>
                ))}
              </div>
            )}

            <div className="grid gap-3 sm:grid-cols-3">
              {trioResult.slots.map((slot, idx) => {
                const op = slot.operator;
                const isLocked = lockedIndices.has(idx);
                if (!op) {
                  return (
                    <div
                      key={idx}
                      className="flex min-h-[140px] items-center justify-center border border-dashed border-white/15 bg-black/30 p-4 font-mono text-xs text-slate-500"
                    >
                      No {slot.profession} in budget
                    </div>
                  );
                }
                const rarityStyle = RARITY_COLORS[op.rarity];
                return (
                  <div
                    key={`${op.id}-${idx}`}
                    className={`chamfer-sm flex items-center gap-3 border bg-black/40 p-2.5 ${
                      isLocked ? 'border-cyan-400 ring-1 ring-cyan-400/40' : rarityStyle.border
                    }`}
                  >
                    <div className="h-16 w-16 shrink-0 overflow-hidden bg-black/50">
                      <OperatorPortrait operatorId={op.id} operatorName={op.name} />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-mono text-xs font-bold text-slate-100">
                        {op.name}
                      </p>
                      <p className="flex items-center gap-1 font-mono text-[10px] text-slate-400">
                        <span>{op.rarity}★</span>
                        <ProfessionIcon profession={op.profession} className="h-3 w-3" />
                        <span>· {slot.hopeCost} Hope</span>
                      </p>
                      <div className="mt-1.5 flex flex-wrap gap-1.5">
                        <button
                          type="button"
                          onClick={() => onToggleLock(idx)}
                          className="inline-flex cursor-pointer items-center gap-1 border border-white/15 px-2 py-1 font-mono text-[10px] text-slate-300 hover:border-cyan-400"
                        >
                          {isLocked ? (
                            <>
                              <Lock className="h-3 w-3 text-cyan-300" /> Locked
                            </>
                          ) : (
                            <>
                              <Unlock className="h-3 w-3" /> Lock
                            </>
                          )}
                        </button>
                        {op.rarity >= 4 && (
                          <button
                            type="button"
                            onClick={() => onNoE2AndReroll(idx, op.id)}
                            className="inline-flex cursor-pointer items-center gap-1 border border-amber-400/50 bg-amber-500/10 px-2 py-1 font-mono text-[10px] font-bold text-amber-300 hover:bg-amber-500/20"
                          >
                            NO E2
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => onNotObtainedAndReroll(idx, op.id)}
                          className="inline-flex cursor-pointer items-center gap-1 border border-rose-500/60 bg-rose-500/15 px-2 py-1 font-mono text-[10px] font-bold text-rose-300 hover:bg-rose-500/25"
                        >
                          <X className="h-3 w-3" />
                          NOT OBTAINED
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </ChamferCard>
  );
}
