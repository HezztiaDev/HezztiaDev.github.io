import { Link } from 'react-router-dom';
import { ArrowRight, Users } from 'lucide-react';
import { GAME_MODES } from '../../core/modes/registry';
import { ChamferCard } from '../../components/ChamferCard';
import { StatusBadge } from '../../components/StatusBadge';
import { TacticalButton } from '../../components/TacticalButton';
import { useCompanion } from '../../app/CompanionContext';

export function ModeHubPage() {
  const { ownedOperators, e2Set } = useCompanion();
  const ownedE2Count = ownedOperators.filter((op) => op.rarity >= 4 && e2Set.has(op.id)).length;

  return (
    <div className="space-y-6">
      {/* Lobby Command Overview */}
      <ChamferCard
        title="PRTS Tactical Hub"
        rightSlot={
          <Link to="/roster">
            <TacticalButton variant="primary">
              <Users className="h-4 w-4" />
              Open Operator Roster
            </TacticalButton>
          </Link>
        }
      >
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="border border-white/10 border-l-[3px] border-l-[#3B9AD0] bg-[#23262E] p-4 text-[#ECEEF2]">
            <p className="font-mono text-[10px] font-bold uppercase tracking-wider text-slate-400">
              Owned Operators
            </p>
            <p className="mt-1 font-display text-3xl font-extrabold leading-none">
              {ownedOperators.length}
            </p>
          </div>
          <div className="border border-white/10 border-l-[3px] border-l-[#CF9634] bg-[#23262E] p-4 text-[#ECEEF2]">
            <p className="font-mono text-[10px] font-bold uppercase tracking-wider text-slate-400">
              E2 Promoted (4★+)
            </p>
            <p className="mt-1 font-display text-3xl font-extrabold leading-none">
              {ownedE2Count}
            </p>
          </div>
        </div>
      </ChamferCard>

      {/* Modules */}
      <div>
        <div className="mb-3 flex items-center justify-between">
          <h2 className="font-display text-lg font-extrabold uppercase tracking-wider text-white">
            MODULES
          </h2>
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          {GAME_MODES.map((mode) => {
            const isActive = mode.status === 'active';
            return (
              <ChamferCard
                key={mode.id}
                title={mode.name}
                accent={isActive ? 'cyan' : 'amber'}
                rightSlot={
                  <StatusBadge
                    label={isActive ? 'ACTIVE' : 'PLANNED'}
                    tone={isActive ? 'cyan' : 'amber'}
                  />
                }
              >
                <div className="flex h-full flex-col justify-between gap-4">
                  <p className="text-sm text-slate-300">{mode.description}</p>
                  <div>
                    {isActive ? (
                      <Link to={mode.route}>
                        <TacticalButton variant="primary">
                          Enter Module
                          <ArrowRight className="h-4 w-4" />
                        </TacticalButton>
                      </Link>
                    ) : (
                      <TacticalButton variant="secondary" disabled>
                        Scheduled for Future Release
                      </TacticalButton>
                    )}
                  </div>
                </div>
              </ChamferCard>
            );
          })}
        </div>
      </div>
    </div>
  );
}
