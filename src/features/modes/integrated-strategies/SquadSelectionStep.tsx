import { ArrowRight, Check, Dices } from 'lucide-react';
import type { ISSquad, ISTheme } from '../../../core/is/types';
import { ChamferCard } from '../../../components/ChamferCard';
import { TacticalButton } from '../../../components/TacticalButton';

interface SquadSelectionStepProps {
  activeTheme: ISTheme;
  activeSquad: ISSquad | null;
  rollingSquadId: string | null;
  flashingSquadId: string | null;
  disabledSquadIds: ReadonlySet<string>;
  hasDisabledSquadInTheme: boolean;
  onSelectSquad: (squadId: string) => void;
  onToggleSquadEnabled: (squadId: string) => void;
  onEnableAllSquads: () => void;
  onRandomizeSquad: () => void;
  onNextStep: () => void;
}

export function SquadSelectionStep({
  activeTheme,
  activeSquad,
  rollingSquadId,
  flashingSquadId,
  disabledSquadIds,
  hasDisabledSquadInTheme,
  onSelectSquad,
  onToggleSquadEnabled,
  onEnableAllSquads,
  onRandomizeSquad,
  onNextStep,
}: SquadSelectionStepProps) {
  return (
    <ChamferCard
      title="Tactical Squad"
      rightSlot={
        <div className="flex flex-wrap items-center gap-2">
          {hasDisabledSquadInTheme && (
            <TacticalButton variant="secondary" onClick={onEnableAllSquads}>
              <Check className="h-4 w-4" />
              Enable All
            </TacticalButton>
          )}
          <TacticalButton variant="secondary" onClick={onRandomizeSquad}>
            <Dices className="h-4 w-4" />
            Randomize Squad
          </TacticalButton>
          <TacticalButton
            variant="primary"
            disabled={!activeSquad}
            onClick={onNextStep}
          >
            Next: Opening Vouchers
            <ArrowRight className="h-4 w-4" />
          </TacticalButton>
        </div>
      }
    >
      <div className="space-y-4">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {activeTheme.squads.map((squad) => {
            const isSelected = squad.id === activeSquad?.id;
            const isVisuallySelected = squad.id === (rollingSquadId ?? activeSquad?.id);
            const isBlinking = squad.id === flashingSquadId;
            const isDisabled = disabledSquadIds.has(squad.id);
            return (
              <div
                key={squad.id}
                data-testid={isSelected ? 'active-is-squad' : `squad-option-${squad.id}`}
                className={`chamfer-sm flex flex-col justify-between border p-3 transition-all ${
                  isDisabled
                    ? 'border-dashed border-red-500/45 bg-[#160B0E]/80 opacity-60'
                    : isVisuallySelected
                      ? 'bg-[#1B222E] ring-1'
                      : 'border-white/10 bg-black/45 opacity-55 hover:bg-white/5 hover:opacity-85'
                } ${isBlinking ? 'animate-squad-blink' : ''}`}
                style={
                  !isDisabled && isVisuallySelected
                    ? {
                        borderColor: activeTheme.accentColor,
                        boxShadow: `0 0 22px ${activeTheme.accentColor}55`,
                      }
                    : undefined
                }
              >
                <button
                  type="button"
                  onClick={() => onSelectSquad(squad.id)}
                  className={`flex cursor-pointer items-start gap-3 text-left ${isDisabled ? 'grayscale' : ''}`}
                >
                  <img
                    src={`${import.meta.env.BASE_URL}${squad.iconPath}`}
                    alt={squad.name}
                    className="h-12 w-12 shrink-0 object-contain"
                  />
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <p
                        className={`font-mono text-xs font-bold ${
                          isDisabled ? 'text-slate-400 line-through' : 'text-slate-100'
                        }`}
                      >
                        {squad.name}
                      </p>
                      {isDisabled && (
                        <span className="border border-red-500/40 bg-red-500/15 px-1.5 py-0.5 font-mono text-[9px] font-bold uppercase text-red-300">
                          Excluded
                        </span>
                      )}
                    </div>
                    <p className="mt-1 text-xs text-slate-400">{squad.effectSummary}</p>
                  </div>
                </button>
                <div className="mt-2 flex items-center justify-between border-t border-white/10 pt-2">
                  <span
                    className={`font-mono text-[10px] ${
                      isDisabled ? 'text-slate-500' : 'text-[#7CC4E4]'
                    }`}
                  >
                    {squad.hopeBonus > 0
                      ? `+${squad.hopeBonus} Hope`
                      : squad.discountedProfessions.length > 0
                        ? `-${squad.discountAmount} Hope (${squad.discountedProfessions.join('/')})`
                        : 'Standard'}
                  </span>
                  <button
                    type="button"
                    onClick={() => onToggleSquadEnabled(squad.id)}
                    className={`cursor-pointer border px-2 py-0.5 font-mono text-[10px] font-semibold uppercase transition-colors ${
                      isDisabled
                        ? 'border-emerald-400/50 bg-emerald-500/15 text-emerald-300 hover:bg-emerald-500/25'
                        : 'border-white/15 bg-black/30 text-slate-300 hover:border-red-400/60 hover:text-red-300'
                    }`}
                  >
                    {isDisabled ? 'Enable' : 'Exclude'}
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/10 pt-3">
          <span className="font-mono text-xs text-slate-400">
            {activeSquad ? `Selected: ${activeSquad.name}` : 'Select a Tactical Squad or roll one randomly.'}
          </span>
        </div>
      </div>
    </ChamferCard>
  );
}
