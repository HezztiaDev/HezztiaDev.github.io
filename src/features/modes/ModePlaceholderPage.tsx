import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { getModeById } from '../../core/modes/registry';
import { ChamferCard } from '../../components/ChamferCard';
import { StatusBadge } from '../../components/StatusBadge';
import { TacticalButton } from '../../components/TacticalButton';

export function ModePlaceholderPage({ modeId }: { modeId: string }) {
  const mode = getModeById(modeId);

  return (
    <ChamferCard
      title={mode?.name ?? 'Tactical Module'}
      subtitle={mode?.category ?? 'PRTS Module'}
      rightSlot={<StatusBadge label="SPEC READY" tone="amber" />}
    >
      <p className="mb-4 text-sm text-slate-300">
        {mode?.description ?? 'Module registered in PRTS Core Shell.'}
      </p>
      <p className="mb-5 font-mono text-xs text-slate-400">
        This module slot is wired to the core router and ready for its feature implementation.
      </p>
      <Link to="/">
        <TacticalButton variant="secondary">
          <ArrowLeft className="h-4 w-4" />
          Back to Mode Hub
        </TacticalButton>
      </Link>
    </ChamferCard>
  );
}
