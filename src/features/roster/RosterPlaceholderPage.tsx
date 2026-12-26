import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { ChamferCard } from '../../components/ChamferCard';
import { StatusBadge } from '../../components/StatusBadge';
import { TacticalButton } from '../../components/TacticalButton';

export function RosterPlaceholderPage() {
  return (
    <ChamferCard
      title="Operator Database & Personal Roster"
      subtitle="Spec 0002 — ArknightsGamedata + ArknightsAssets2"
      rightSlot={<StatusBadge label="NEXT UP" tone="amber" />}
    >
      <p className="mb-4 text-sm text-slate-300">
        The operator catalog browser, stats/faction/banner filters, and personal roster manager will
        be mounted here in Spec 0002.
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
