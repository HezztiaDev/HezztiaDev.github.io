import { Link } from 'react-router-dom';
import { ArrowRight, Users } from 'lucide-react';
import { GAME_MODES } from '../../core/modes/registry';
import { ChamferCard } from '../../components/ChamferCard';
import { StatusBadge } from '../../components/StatusBadge';
import { TacticalButton } from '../../components/TacticalButton';
import { useCompanion } from '../../app/CompanionContext';

export function ModeHubPage() {
  const { state } = useCompanion();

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
          <div className="border border-white/10 border-l-4 border-l-[#0098DC] bg-[#22252B] p-4 text-white">
            <p className="font-mono text-[10px] font-bold uppercase tracking-wider text-slate-400">
              Owned Operators
            </p>
            <p className="mt-1 font-display text-3xl font-extrabold leading-none">
              {state.roster.ownedIds.length}
            </p>
          </div>
          <div className="border border-white/10 border-l-4 border-l-[#FF6B00] bg-[#22252B] p-4 text-white">
            <p className="font-mono text-[10px] font-bold uppercase tracking-wider text-slate-400">
              E2 Promoted (4★+)
            </p>
            <p className="mt-1 font-display text-3xl font-extrabold leading-none">
              {state.roster.e2Ids.length}
            </p>
          </div>
        </div>
      </ChamferCard>

      {/* Operation Terminals */}
      <div>
        <div className="mb-3 flex items-center justify-between">
          <h2 className="font-display text-lg font-extrabold uppercase tracking-wider text-white">
            Terminal // Operations
          </h2>
          <span className="font-mono text-xs text-slate-400">{GAME_MODES.length} Modules</span>
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          {GAME_MODES.map((mode) => {
            const isActive = mode.status === 'active';
            return (
              <ChamferCard
                key={mode.id}
                title={mode.name}
                subtitle={mode.category}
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
