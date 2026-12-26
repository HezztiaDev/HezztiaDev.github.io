import type { Operator } from '../operators/types';
import type { HopeCostMap, ISSquad } from './types';

export function calculateOperatorHopeCost(
  operator: Operator,
  squad: ISSquad | null,
  hopeCosts: HopeCostMap,
): number {
  const baseCost = hopeCosts[operator.rarity] ?? 0;
  if (!squad || baseCost === 0) return baseCost;

  if (squad.discountedProfessions.includes(operator.profession)) {
    return Math.max(0, baseCost - squad.discountAmount);
  }

  return baseCost;
}

export function getStartingHope(baseStartingHope: number, squad: ISSquad | null): number {
  return baseStartingHope + (squad?.hopeBonus ?? 0);
}
