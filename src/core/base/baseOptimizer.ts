import type { Operator } from '../operators/types';
import {
  ALL_COMBO_RULES,
  getIndividualEfficiencyBonus,
  getOperatorUnlockPhase,
  isPhaseUnlocked,
  scoreRoomTeam,
} from './roomScorer';
import type {
  BaseLayoutConfig,
  BaseLayoutPreset,
  BaseRoomAssignment,
  BaseRoomType,
  DualShiftResult,
  FactoryProduct,
  PromotionMode,
  ShiftPlan,
} from './types';

export const PRESET_ROOM_COUNTS: Record<
  BaseLayoutPreset,
  { trading: number; manufacture: number; power: number }
> = {
  '2-4-3': { trading: 2, manufacture: 4, power: 3 },
  '2-5-2': { trading: 2, manufacture: 5, power: 2 },
  '1-5-3': { trading: 1, manufacture: 5, power: 3 },
};

export function getDefaultFactoryProducts(preset: BaseLayoutPreset): FactoryProduct[] {
  const count = PRESET_ROOM_COUNTS[preset].manufacture;
  if (preset === '2-4-3') {
    return ['GOLD', 'GOLD', 'EXP', 'EXP'];
  }
  return Array.from({ length: count }, (_, idx) => (idx < 2 ? 'GOLD' : 'EXP'));
}

export const DEFAULT_BASE_LAYOUT_CONFIG: BaseLayoutConfig = {
  preset: '2-4-3',
  factoryProducts: getDefaultFactoryProducts('2-4-3'),
  includeRightSideRooms: true,
  promotionMode: 'strict-roster',
};

function selectBestTeamForRoom(
  availableIds: Set<string>,
  roomType: BaseRoomType,
  capacity: number,
  productionType: FactoryProduct | undefined,
  promotionMode: PromotionMode,
  e2Set: ReadonlySet<string>,
  globalBonus = 0,
): { operatorIds: string[]; score: ReturnType<typeof scoreRoomTeam> } {
  const scoredIndividuals: Array<{ id: string; bonus: number }> = [];

  for (const opId of availableIds) {
    const phase = getOperatorUnlockPhase(opId, promotionMode, e2Set);
    const bonus = getIndividualEfficiencyBonus(opId, roomType, productionType, phase);
    if (bonus > 0) {
      scoredIndividuals.push({ id: opId, bonus });
    }
  }

  scoredIndividuals.sort((a, b) => b.bonus - a.bonus || a.id.localeCompare(b.id));

  const candidateSet = new Set<string>(scoredIndividuals.slice(0, 12).map((item) => item.id));

  for (const combo of ALL_COMBO_RULES) {
    if (combo.roomType !== roomType) continue;
    if (combo.productionType !== 'ANY' && productionType && combo.productionType !== productionType) {
      continue;
    }
    for (const reqId of combo.requiredOperators) {
      if (!availableIds.has(reqId)) continue;
      const phase = getOperatorUnlockPhase(reqId, promotionMode, e2Set);
      if (isPhaseUnlocked(combo.requiredUnlockPhase, phase)) {
        candidateSet.add(reqId);
      }
    }
  }

  const candidates = Array.from(candidateSet);
  if (candidates.length === 0) {
    return {
      operatorIds: [],
      score: scoreRoomTeam([], roomType, productionType, promotionMode, e2Set, globalBonus),
    };
  }

  const targetSize = Math.min(capacity, candidates.length);
  let bestTeam: string[] = candidates.slice(0, targetSize);
  let bestScore = scoreRoomTeam(bestTeam, roomType, productionType, promotionMode, e2Set, globalBonus);

  if (capacity <= 3 && candidates.length > targetSize) {
    // Exhaustive search over the top ~15 candidates (at most C(15,3) = 455 checks)
    const pool = candidates.slice(0, 15);
    if (targetSize === 1) {
      for (const a of pool) {
        const sc = scoreRoomTeam([a], roomType, productionType, promotionMode, e2Set, globalBonus);
        if (sc.efficiencyBonus > bestScore.efficiencyBonus) {
          bestTeam = [a];
          bestScore = sc;
        }
      }
    } else if (targetSize === 2) {
      for (let i = 0; i < pool.length; i++) {
        for (let j = i + 1; j < pool.length; j++) {
          const team = [pool[i], pool[j]];
          const sc = scoreRoomTeam(team, roomType, productionType, promotionMode, e2Set, globalBonus);
          if (sc.efficiencyBonus > bestScore.efficiencyBonus) {
            bestTeam = team;
            bestScore = sc;
          }
        }
      }
    } else if (targetSize === 3) {
      for (let i = 0; i < pool.length; i++) {
        for (let j = i + 1; j < pool.length; j++) {
          for (let k = j + 1; k < pool.length; k++) {
            const team = [pool[i], pool[j], pool[k]];
            const sc = scoreRoomTeam(team, roomType, productionType, promotionMode, e2Set, globalBonus);
            if (sc.efficiencyBonus > bestScore.efficiencyBonus) {
              bestTeam = team;
              bestScore = sc;
            }
          }
        }
      }
    }
  } else if (capacity === 5) {
    // For Control Center (5 slots), test each applicable combo + top fillers
    for (const combo of ALL_COMBO_RULES) {
      if (combo.roomType !== roomType) continue;
      const unlockedMembers = combo.requiredOperators.filter((reqId) => {
        if (!availableIds.has(reqId)) return false;
        const phase = getOperatorUnlockPhase(reqId, promotionMode, e2Set);
        return isPhaseUnlocked(combo.requiredUnlockPhase, phase);
      });
      const needed = combo.minMatchCount ?? combo.requiredOperators.length;
      if (unlockedMembers.length < needed) continue;

      const team = unlockedMembers.slice(0, capacity);
      for (const item of scoredIndividuals) {
        if (team.length >= capacity) break;
        if (!team.includes(item.id)) team.push(item.id);
      }
      const sc = scoreRoomTeam(team, roomType, productionType, promotionMode, e2Set, globalBonus);
      if (sc.efficiencyBonus > bestScore.efficiencyBonus) {
        bestTeam = team;
        bestScore = sc;
      }
    }
  }

  return { operatorIds: bestTeam, score: bestScore };
}

function optimizeSingleShift(
  shiftName: 'Shift A' | 'Shift B',
  availableIds: Set<string>,
  config: BaseLayoutConfig,
  e2Set: ReadonlySet<string>,
): ShiftPlan {
  const rooms: BaseRoomAssignment[] = [];
  const assignedOperatorIds: string[] = [];

  const claimOperators = (ids: string[]) => {
    for (const id of ids) {
      availableIds.delete(id);
      assignedOperatorIds.push(id);
    }
  };

  const assignRoom = (
    roomId: string,
    roomName: string,
    roomType: BaseRoomType,
    capacity: number,
    productionType: FactoryProduct | undefined,
    globalBonus = 0,
  ) => {
    const pick = selectBestTeamForRoom(
      availableIds,
      roomType,
      capacity,
      productionType,
      config.promotionMode,
      e2Set,
      globalBonus,
    );
    claimOperators(pick.operatorIds);
    rooms.push({
      roomId,
      roomName,
      roomType,
      ...(productionType ? { productionType } : {}),
      capacity,
      operatorIds: pick.operatorIds,
      efficiencyBonus: pick.score.efficiencyBonus,
      appliedCombos: pick.score.appliedCombos,
      synergySummary: pick.score.synergySummary,
      dailyOutput: pick.score.dailyOutput,
    });
    return pick.score;
  };

  // 1. Control Center (5 slots)
  const controlScore = assignRoom('control-center', 'Control Center', 'CONTROL', 5, undefined);
  const globalTradingBonus = controlScore.globalTradingBonus;
  const globalFactoryBonus = controlScore.globalFactoryBonus;
  const counts = PRESET_ROOM_COUNTS[config.preset];

  // 2. Trading Posts (3 slots each)
  for (let i = 0; i < counts.trading; i++) {
    assignRoom(`trading-${i + 1}`, `Trading Post ${i + 1}`, 'TRADING', 3, undefined, globalTradingBonus);
  }

  // 3. Factories (3 slots each)
  const fallbackProducts = getDefaultFactoryProducts(config.preset);
  for (let i = 0; i < counts.manufacture; i++) {
    const product = config.factoryProducts[i] ?? fallbackProducts[i] ?? 'EXP';
    assignRoom(`factory-${i + 1}`, `Factory ${i + 1}`, 'MANUFACTURE', 3, product, globalFactoryBonus);
  }

  // 4. Power Plants (1 slot each)
  for (let i = 0; i < counts.power; i++) {
    assignRoom(`power-${i + 1}`, `Power Plant ${i + 1}`, 'POWER', 1, undefined);
  }

  // 5. Right-Side Rooms (optional)
  if (config.includeRightSideRooms) {
    assignRoom('office-hr', 'Office (HR)', 'HIRE', 1, undefined);
    assignRoom('reception-room', 'Reception Room', 'MEETING', 2, undefined);
    for (let i = 0; i < 4; i++) {
      assignRoom(`dormitory-${i + 1}`, `Dormitory ${i + 1}`, 'DORMITORY', 5, undefined);
    }
  }

  const tradingRooms = rooms.filter((r) => r.roomType === 'TRADING');
  const factoryRooms = rooms.filter((r) => r.roomType === 'MANUFACTURE');

  const lmdPerDay = rooms.reduce((sum, r) => sum + r.dailyOutput.lmd, 0);
  const expPerDay = rooms.reduce((sum, r) => sum + r.dailyOutput.exp, 0);
  const goldPerDay = rooms.reduce((sum, r) => sum + r.dailyOutput.gold, 0);

  const avgTradingBonus =
    tradingRooms.length > 0
      ? Math.round(tradingRooms.reduce((sum, r) => sum + r.efficiencyBonus, 0) / tradingRooms.length)
      : 0;
  const avgFactoryBonus =
    factoryRooms.length > 0
      ? Math.round(factoryRooms.reduce((sum, r) => sum + r.efficiencyBonus, 0) / factoryRooms.length)
      : 0;

  return {
    shiftName,
    rooms,
    assignedOperatorIds,
    totals: {
      lmdPerDay,
      expPerDay,
      goldPerDay,
      avgTradingBonus,
      avgFactoryBonus,
    },
  };
}

export function optimizeDualShiftBase(
  config: BaseLayoutConfig,
  allOperators: Operator[],
  ownedSet: ReadonlySet<string>,
  e2Set: ReadonlySet<string>,
): DualShiftResult {
  const start = typeof performance !== 'undefined' ? performance.now() : Date.now();

  const eligibleIds = new Set<string>();
  for (const op of allOperators) {
    if (config.promotionMode === 'catalog-preview' || ownedSet.has(op.id)) {
      eligibleIds.add(op.id);
    }
  }
  const eligibleOperatorCount = eligibleIds.size;

  const shiftA = optimizeSingleShift('Shift A', eligibleIds, config, e2Set);
  const shiftB = optimizeSingleShift('Shift B', eligibleIds, config, e2Set);

  const end = typeof performance !== 'undefined' ? performance.now() : Date.now();

  return {
    shiftA,
    shiftB,
    dailyTotals: {
      lmdPerDay: shiftA.totals.lmdPerDay + shiftB.totals.lmdPerDay,
      expPerDay: shiftA.totals.expPerDay + shiftB.totals.expPerDay,
      goldPerDay: shiftA.totals.goldPerDay + shiftB.totals.goldPerDay,
    },
    eligibleOperatorCount,
    computeTimeMs: Number((end - start).toFixed(2)),
  };
}
