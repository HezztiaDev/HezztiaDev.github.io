export type BaseRoomType =
  | 'CONTROL'
  | 'POWER'
  | 'MANUFACTURE'
  | 'TRADING'
  | 'DORMITORY'
  | 'HIRE'
  | 'MEETING'
  | 'WORKSHOP';

export type UnlockPhase = 'E0' | 'E1' | 'E2';

export type FactoryProduct = 'GOLD' | 'EXP' | 'ORIGINIUM';

export type BaseLayoutPreset = '2-4-3' | '2-5-2' | '1-5-3';

export type PromotionMode = 'strict-roster' | 'assume-all-e2' | 'catalog-preview';

export interface BaseLayoutConfig {
  preset: BaseLayoutPreset;
  factoryProducts: FactoryProduct[];
  includeRightSideRooms: boolean;
  promotionMode: PromotionMode;
}

export interface BaseOperatorSkill {
  slotIndex: number;
  buffId: string;
  buffName: string;
  roomType: BaseRoomType;
  unlockPhase: UnlockPhase;
  description: string;
}

export interface OperatorBaseSkillEntry {
  operatorId: string;
  skills: BaseOperatorSkill[];
}

export interface IndividualBaseSkillRule {
  operatorId: string;
  roomType: BaseRoomType;
  productionType: FactoryProduct | 'ANY';
  requiredUnlockPhase: UnlockPhase;
  efficiencyBonus: number;
  note: string;
}

export interface BaseSynergyRule {
  id: string;
  name: string;
  roomType: BaseRoomType;
  productionType: FactoryProduct | 'ANY';
  requiredOperators: string[];
  minMatchCount?: number;
  requiredUnlockPhase: UnlockPhase;
  efficiencyBonus: number;
  globalFactoryBonus?: number;
  globalTradingBonus?: number;
  synergyReason: string;
}

export interface BaseSynergiesCatalog {
  individualSkills: IndividualBaseSkillRule[];
  combos: BaseSynergyRule[];
}

export interface AppliedComboInfo {
  id: string;
  name: string;
  bonus: number;
  reason: string;
}

export interface RoomDailyOutput {
  lmd: number;
  exp: number;
  gold: number;
}

export interface BaseRoomAssignment {
  roomId: string;
  roomName: string;
  roomType: BaseRoomType;
  productionType?: FactoryProduct;
  capacity: number;
  operatorIds: string[];
  efficiencyBonus: number;
  appliedCombos: AppliedComboInfo[];
  synergySummary: string;
  dailyOutput: RoomDailyOutput;
}

export interface ShiftTotals {
  lmdPerDay: number;
  expPerDay: number;
  goldPerDay: number;
  avgTradingBonus: number;
  avgFactoryBonus: number;
}

export interface ShiftPlan {
  shiftName: 'Shift A' | 'Shift B';
  rooms: BaseRoomAssignment[];
  assignedOperatorIds: string[];
  totals: ShiftTotals;
}

export interface DualShiftResult {
  shiftA: ShiftPlan;
  shiftB: ShiftPlan;
  dailyTotals: {
    lmdPerDay: number;
    expPerDay: number;
    goldPerDay: number;
  };
  eligibleOperatorCount: number;
  computeTimeMs: number;
}
