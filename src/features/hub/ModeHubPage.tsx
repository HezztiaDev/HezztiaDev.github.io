import { Link } from 'react-router-dom';
import { ArrowRight, ExternalLink, Users } from 'lucide-react';
import { GAME_MODES } from '../../core/modes/registry';
import { RECOMMENDED_SITES } from '../../core/links/recommendedSites';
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
          {GAME_MODES.filter((mode) => mode.id !== 'reclamation-algorithm').map((mode) => {
            const isActive = mode.status === 'active';
            return (
              <ChamferCard
                key={mode.id}
                title={mode.name}
                accent={isActive ? 'cyan' : 'amber'}
                rightSlot={!isActive ? <StatusBadge label="PLANNED" tone="amber" /> : undefined}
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

      {/* Recommended Sites */}
      <div>
        <div className="mb-3 flex items-center justify-between">
          <h2 className="font-display text-lg font-extrabold uppercase tracking-wider text-white">
            RECOMMENDED SITES
          </h2>
          <Link
            to="/recommended-sites"
            className="font-mono text-xs font-bold uppercase tracking-wider text-[#7CC4E4] hover:underline"
          >
            View All →
          </Link>
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          {RECOMMENDED_SITES.map((site) => (
            <ChamferCard
              key={site.id}
              title={site.name}
              accent="cyan"
              rightSlot={<StatusBadge label={site.category} tone="amber" />}
            >
              <div className="flex h-full flex-col justify-between gap-4">
                <p className="text-sm text-slate-300">{site.description}</p>
                <div>
                  <a
                    href={site.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-block"
                  >
                    <TacticalButton variant="secondary">
                      Visit {site.name}
                      <ExternalLink className="h-4 w-4" />
                    </TacticalButton>
                  </a>
                </div>
              </div>
            </ChamferCard>
          ))}
        </div>
      </div>
    </div>
  );
}
