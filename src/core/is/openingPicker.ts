import type { Operator, Profession } from '../operators/types';
import { calculateOperatorHopeCost } from './hopeCalculator';
import type { HopeCostMap, ISSquad, OpeningPickSlot } from './types';

export interface OpeningTrioResult {
  slots: [OpeningPickSlot, OpeningPickSlot, OpeningPickSlot];
  totalHopeSpent: number;
  remainingHope: number;
  warnings: string[];
}

export function generateOpeningTrio(
  pool: Operator[],
  vouchers: [Profession, Profession, Profession],
  startingHope: number,
  squad: ISSquad | null,
  hopeCosts: HopeCostMap,
  lockedSlots?: Array<Operator | null>,
  rng: () => number = Math.random,
): OpeningTrioResult {
  const warnings: string[] = [];
  const usedIds = new Set<string>();
  let budgetLeft = startingHope;

  const resultSlots: OpeningPickSlot[] = vouchers.map((profession, idx) => {
    const lockedOp = lockedSlots?.[idx] ?? null;
    if (lockedOp && lockedOp.profession === profession) {
      const cost = calculateOperatorHopeCost(lockedOp, squad, hopeCosts);
      usedIds.add(lockedOp.id);
      budgetLeft -= cost;
      return { profession, operator: lockedOp, hopeCost: cost };
    }
    return { profession, operator: null, hopeCost: 0 };
  });

  if (budgetLeft < 0) {
    warnings.push('Locked operators exceed the available starting Hope budget.');
  }

  const reserveMinimumForRemaining = (startIdx: number, extraUsedId?: string): number => {
    const tempUsed = new Set(usedIds);
    if (extraUsedId) tempUsed.add(extraUsedId);
    let totalMin = 0;

    for (let j = startIdx; j < resultSlots.length; j++) {
      if (resultSlots[j].operator !== null) continue;
      const prof = resultSlots[j].profession;
      let cheapestOp: Operator | null = null;
      let cheapestCost = Infinity;

      for (const op of pool) {
        if (op.profession !== prof || tempUsed.has(op.id)) continue;
        const cost = calculateOperatorHopeCost(op, squad, hopeCosts);
        if (cost < cheapestCost) {
          cheapestCost = cost;
          cheapestOp = op;
        }
      }

      if (cheapestOp) {
        tempUsed.add(cheapestOp.id);
        totalMin += cheapestCost;
      }
    }

    return totalMin;
  };

  for (let idx = 0; idx < resultSlots.length; idx++) {
    if (resultSlots[idx].operator !== null) continue;

    const targetProfession = resultSlots[idx].profession;
    const candidates = pool.filter((op) => {
      if (op.profession !== targetProfession || usedIds.has(op.id)) return false;
      const cost = calculateOperatorHopeCost(op, squad, hopeCosts);
      if (cost > budgetLeft) return false;
      const reservedForLater = reserveMinimumForRemaining(idx + 1, op.id);
      return cost <= budgetLeft - reservedForLater;
    });

    if (candidates.length === 0) {
      const fallbackReserved = reserveMinimumForRemaining(idx + 1);
      const maxAffordable = Math.max(0, budgetLeft - fallbackReserved);
      warnings.push(`No affordable ${targetProfession} operator within ${maxAffordable} Hope.`);
      continue;
    }

    const chosen = candidates[Math.floor(rng() * candidates.length)];
    const cost = calculateOperatorHopeCost(chosen, squad, hopeCosts);
    usedIds.add(chosen.id);
    budgetLeft -= cost;
    resultSlots[idx] = {
      profession: targetProfession,
      operator: chosen,
      hopeCost: cost,
    };
  }

  const totalHopeSpent = resultSlots.reduce((sum, s) => sum + s.hopeCost, 0);

  return {
    slots: resultSlots as [OpeningPickSlot, OpeningPickSlot, OpeningPickSlot],
    totalHopeSpent,
    remainingHope: Math.max(0, startingHope - totalHopeSpent),
    warnings,
  };
}

export type MidRunAction = 'recruit' | 'upgrade';

export interface MidRunPickResult {
  operator: Operator;
  hopeCost: number;
  action: MidRunAction;
}

export interface MidRunPickOptions {
  excludeIds?: ReadonlySet<string>;
  upgradableOperators?: Operator[];
  upgradeChance?: number;
}

type RarityBucket = 'low' | '4' | '5' | '6';

function getRarityBucket(rarity: number): RarityBucket {
  if (rarity <= 3) return 'low';
  if (rarity === 4) return '4';
  if (rarity === 5) return '5';
  return '6';
}

/**
 * Computes rarity bucket weights scaled by available Hope.
 * Every +1 Hope increases the weight of higher-rarity tiers.
 */
export function getRarityWeightsForHope(maxHope: number): Record<RarityBucket, number> {
  const h = Math.max(0, maxHope);
  if (h >= 6) {
    const sixWeight = 30 + ((Math.min(12, h) - 6) / 6) * 40;
    const rest = 100 - sixWeight;
    return {
      low: rest * 0.1,
      '4': rest * 0.4,
      '5': rest * 0.5,
      '6': sixWeight,
    };
  }

  const fourStarWeight = 15 + h * 6;
  return {
    low: fourStarWeight * 0.25,
    '4': fourStarWeight,
    '5': 10 + h * 12,
    '6': 5 + h * 4,
  };
}

function pickByWeightedRarity(
  candidates: Operator[],
  maxHope: number,
  rng: () => number,
): Operator {
  const buckets: Record<RarityBucket, Operator[]> = {
    low: [],
    '4': [],
    '5': [],
    '6': [],
  };

  for (const op of candidates) {
    buckets[getRarityBucket(op.rarity)].push(op);
  }

  const weights = getRarityWeightsForHope(maxHope);
  const activeBuckets = (['low', '4', '5', '6'] as RarityBucket[]).filter(
    (b) => buckets[b].length > 0,
  );

  const totalWeight = activeBuckets.reduce((sum, b) => sum + weights[b], 0);
  let roll = rng() * totalWeight;

  for (const bucket of activeBuckets) {
    roll -= weights[bucket];
    if (roll <= 0) {
      const list = buckets[bucket];
      return list[Math.floor(rng() * list.length)];
    }
  }

  const fallbackList = buckets[activeBuckets[activeBuckets.length - 1]];
  return fallbackList[Math.floor(rng() * fallbackList.length)];
}

export function pickMidRunOperator(
  pool: Operator[],
  profession: Profession,
  maxHope: number,
  squad: ISSquad | null,
  hopeCosts: HopeCostMap,
  rng: () => number = Math.random,
  options?: MidRunPickOptions,
): MidRunPickResult | null {
  const excludeIds = options?.excludeIds;
  const upgradable =
    maxHope > 0
      ? (options?.upgradableOperators ?? []).filter((op) => op.profession === profession)
      : [];
  const upgradeChance = options?.upgradeChance ?? 0.8;

  const recruitCandidates = pool.filter(
    (op) =>
      op.profession === profession &&
      !excludeIds?.has(op.id) &&
      calculateOperatorHopeCost(op, squad, hopeCosts) <= maxHope,
  );

  if (upgradable.length > 0 && (recruitCandidates.length === 0 || rng() < upgradeChance)) {
    const chosen = upgradable[Math.floor(rng() * upgradable.length)];
    return {
      operator: chosen,
      hopeCost: 0,
      action: 'upgrade',
    };
  }

  if (recruitCandidates.length === 0) return null;
  const chosen = pickByWeightedRarity(recruitCandidates, maxHope, rng);
  return {
    operator: chosen,
    hopeCost: calculateOperatorHopeCost(chosen, squad, hopeCosts),
    action: 'recruit',
  };
}
