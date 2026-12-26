import { useEffect, useState } from 'react';
import { getBranchIconUrl } from '../core/assets/operatorAssets';
import type { Profession } from '../core/operators/types';
import { ProfessionIcon } from './ProfessionIcon';

interface BranchIconProps {
  branch: string;
  profession: Profession;
  className?: string;
}

/** Displays a subclass/branch icon from Aceship with automatic fallback to the parent ProfessionIcon. */
export function BranchIcon({ branch, profession, className = 'h-4 w-4' }: BranchIconProps) {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [branch]);

  if (failed) {
    return <ProfessionIcon profession={profession} className={className} />;
  }

  return (
    <img
      src={getBranchIconUrl(branch)}
      alt=""
      aria-hidden="true"
      onError={() => setFailed(true)}
      className={`inline-block shrink-0 object-contain ${className}`}
    />
  );
}
