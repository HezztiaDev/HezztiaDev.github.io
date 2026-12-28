import baseSkillsData from '../../data/base-skills.json';
import baseSynergiesData from '../../data/base-synergies.json';
import type {
  AppliedComboInfo,
  BaseOperatorSkill,
  BaseRoomType,
  BaseSynergiesCatalog,
  BaseSynergyRule,
  FactoryProduct,
  IndividualBaseSkillRule,
  OperatorBaseSkillEntry,
  PromotionMode,
  RoomDailyOutput,
  UnlockPhase,
} from './types';

const PHASE_RANK: Record<UnlockPhase, number> = {
  E0: 0,
  E1: 1,
  E2: 2,
};

const BASE_SKILLS_LIST = baseSkillsData as OperatorBaseSkillEntry[];
const SYNERGIES_CATALOG = baseSynergiesData as BaseSynergiesCatalog;

const SKILLS_BY_OPERATOR = new Map<string, BaseOperatorSkill[]>(
  BASE_SKILLS_LIST.map((entry) => [entry.operatorId, entry.skills]),
);

const INDIVIDUAL_RULES_BY_OP = new Map<string, IndividualBaseSkillRule[]>();
for (const rule of SYNERGIES_CATALOG.individualSkills) {
  const existing = INDIVIDUAL_RULES_BY_OP.get(rule.operatorId) ?? [];
  existing.push(rule);
  INDIVIDUAL_RULES_BY_OP.set(rule.operatorId, existing);
}

export const ALL_COMBO_RULES: BaseSynergyRule[] = SYNERGIES_CATALOG.combos;

export function isPhaseUnlocked(required: UnlockPhase, current: UnlockPhase): boolean {
  return PHASE_RANK[current] >= PHASE_RANK[required];
}

export function getOperatorUnlockPhase(
  operatorId: string,
  promotionMode: PromotionMode,
  e2Set: ReadonlySet<string>,
): UnlockPhase {
  if (promotionMode === 'assume-all-e2' || promotionMode === 'catalog-preview') {
    return 'E2';
  }
  return e2Set.has(operatorId) ? 'E2' : 'E1';
}

export function getOperatorSkillsForRoom(
  operatorId: string,
  roomType: BaseRoomType,
  opPhase: UnlockPhase,
): BaseOperatorSkill[] {
  const all = SKILLS_BY_OPERATOR.get(operatorId) ?? [];
  const bySlot = new Map<number, BaseOperatorSkill>();
  for (const skill of all) {
    if (skill.roomType !== roomType) continue;
    if (!isPhaseUnlocked(skill.unlockPhase, opPhase)) continue;
    const prev = bySlot.get(skill.slotIndex);
    if (!prev || PHASE_RANK[skill.unlockPhase] >= PHASE_RANK[prev.unlockPhase]) {
      bySlot.set(skill.slotIndex, skill);
    }
  }
  return Array.from(bySlot.values());
}

function matchesProductText(description: string, product?: FactoryProduct): boolean {
  if (!product) return true;
  const lower = description.toLowerCase();
  const mentionsGold = lower.includes('pure gold');
  const mentionsExp = lower.includes('battle record');
  const mentionsOriginium = lower.includes('originium');

  if (!mentionsGold && !mentionsExp && !mentionsOriginium) {
    return true;
  }
  if (product === 'GOLD') return mentionsGold;
  if (product === 'EXP') return mentionsExp;
  if (product === 'ORIGINIUM') return mentionsOriginium;
  return true;
}

function extractFallbackPercent(description: string): number {
  const match = description.match(/\+(\d+)%/);
  if (!match) return 10;
  const val = Number(match[1]);
  return Number.isFinite(val) ? Math.min(val, 45) : 10;
}

export function getIndividualEfficiencyBonus(
  operatorId: string,
  roomType: BaseRoomType,
  productionType: FactoryProduct | undefined,
  opPhase: UnlockPhase,
): number {
  const curatedRules = INDIVIDUAL_RULES_BY_OP.get(operatorId) ?? [];
  let bestCurated = 0;

  for (const rule of curatedRules) {
    if (rule.roomType !== roomType) continue;
    if (rule.productionType !== 'ANY' && productionType && rule.productionType !== productionType) {
      continue;
    }
    if (!isPhaseUnlocked(rule.requiredUnlockPhase, opPhase)) continue;
    if (rule.efficiencyBonus > bestCurated) {
      bestCurated = rule.efficiencyBonus;
    }
  }

  if (bestCurated > 0) return bestCurated;

  const unlockedSkills = getOperatorSkillsForRoom(operatorId, roomType, opPhase);
  if (unlockedSkills.length === 0) return 0;

  let bestFallback = 0;
  for (const skill of unlockedSkills) {
    if (roomType === 'MANUFACTURE' && !matchesProductText(skill.description, productionType)) {
      continue;
    }
    const pct = extractFallbackPercent(skill.description);
    if (pct > bestFallback) bestFallback = pct;
  }

  return bestFallback;
}

export function estimateRoomDailyOutput(
  roomType: BaseRoomType,
  productionType: FactoryProduct | undefined,
  efficiencyBonus: number,
  operatorCount: number,
): RoomDailyOutput {
  if (operatorCount === 0) {
    return { lmd: 0, exp: 0, gold: 0 };
  }
  const multiplier = Math.max(0.1, 1 + efficiencyBonus / 100);

  if (roomType === 'TRADING') {
    // 12-hour shift baseline at +0%: ~13,200 LMD
    return {
      lmd: Math.round(13200 * multiplier),
      exp: 0,
      gold: 0,
    };
  }

  if (roomType === 'MANUFACTURE') {
    if (productionType === 'GOLD') {
      // 12-hour shift baseline at +0%: ~10 Pure Gold bars
      return {
        lmd: 0,
        exp: 0,
        gold: Math.round(10 * multiplier),
      };
    }
    if (productionType === 'EXP') {
      // 12-hour shift baseline at +0%: ~12,000 EXP
      return {
        lmd: 0,
        exp: Math.round(12000 * multiplier),
        gold: 0,
      };
    }
  }

  return { lmd: 0, exp: 0, gold: 0 };
}

export interface RoomScoreResult {
  efficiencyBonus: number;
  appliedCombos: AppliedComboInfo[];
  globalFactoryBonus: number;
  globalTradingBonus: number;
  synergySummary: string;
  dailyOutput: RoomDailyOutput;
}

export function scoreRoomTeam(
  operatorIds: string[],
  roomType: BaseRoomType,
  productionType: FactoryProduct | undefined,
  promotionMode: PromotionMode,
  e2Set: ReadonlySet<string>,
  globalBonus = 0,
): RoomScoreResult {
  let individualSum = 0;
  for (const opId of operatorIds) {
    const phase = getOperatorUnlockPhase(opId, promotionMode, e2Set);
    individualSum += getIndividualEfficiencyBonus(opId, roomType, productionType, phase);
  }

  const appliedCombos: AppliedComboInfo[] = [];
  let comboBonus = 0;
  let globalFactoryBonus = 0;
  let globalTradingBonus = 0;

  for (const combo of ALL_COMBO_RULES) {
    if (combo.roomType !== roomType) continue;
    if (combo.productionType !== 'ANY' && productionType && combo.productionType !== productionType) {
      continue;
    }

    const matchedCount = combo.requiredOperators.filter((reqId) => {
      if (!operatorIds.includes(reqId)) return false;
      const opPhase = getOperatorUnlockPhase(reqId, promotionMode, e2Set);
      return isPhaseUnlocked(combo.requiredUnlockPhase, opPhase);
    }).length;

    const needed = combo.minMatchCount ?? combo.requiredOperators.length;
    if (matchedCount >= needed) {
      comboBonus += combo.efficiencyBonus;
      globalFactoryBonus += combo.globalFactoryBonus ?? 0;
      globalTradingBonus += combo.globalTradingBonus ?? 0;
      appliedCombos.push({
        id: combo.id,
        name: combo.name,
        bonus: combo.efficiencyBonus,
        reason: combo.synergyReason,
      });
    }
  }

  const efficiencyBonus = individualSum + comboBonus + (operatorIds.length > 0 ? globalBonus : 0);
  const dailyOutput = estimateRoomDailyOutput(
    roomType,
    productionType,
    efficiencyBonus,
    operatorIds.length,
  );

  const synergySummary =
    appliedCombos.length > 0
      ? appliedCombos.map((c) => `${c.name}: ${c.reason}`).join(' | ')
      : operatorIds.length > 0
        ? `Individual skill total (+${individualSum}%)${globalBonus > 0 ? ` + Control Center (+${globalBonus}%)` : ''}`
        : 'No eligible operators remaining';

  return {
    efficiencyBonus,
    appliedCombos,
    globalFactoryBonus,
    globalTradingBonus,
    synergySummary,
    dailyOutput,
  };
}
