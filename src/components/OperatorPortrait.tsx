import { useEffect, useState } from 'react';
import {
  getOperatorAceshipAvatarUrl,
  getOperatorAvatarUrl,
  getOperatorFallbackUrl,
} from '../core/assets/operatorAssets';

interface OperatorPortraitProps {
  operatorId: string;
  operatorName: string;
  className?: string;
}

export function OperatorPortrait({ operatorId, operatorName, className = '' }: OperatorPortraitProps) {
  const [fallbackStage, setFallbackStage] = useState<0 | 1 | 2>(0);

  useEffect(() => {
    setFallbackStage(0);
  }, [operatorId]);

  const src =
    fallbackStage === 0
      ? getOperatorAvatarUrl(operatorId)
      : fallbackStage === 1
        ? getOperatorAceshipAvatarUrl(operatorId)
        : getOperatorFallbackUrl();

  return (
    <img
      src={src}
      alt={operatorName}
      loading="lazy"
      decoding="async"
      onError={() => {
        setFallbackStage((prev) => (prev < 2 ? ((prev + 1) as 0 | 1 | 2) : prev));
      }}
      className={`h-full w-full object-cover ${className}`}
    />
  );
}
