import type { Operator, Profession, Rarity } from '../operators/types';

export type ISThemeId = 'is2' | 'is3' | 'is4' | 'is5' | 'is6' | 'is7';

export type HopeCostMap = Record<Rarity, number>;

export interface ISSquad {
  id: string;
  name: string;
  iconPath: string;
  effectSummary: string;
  hopeBonus: number;
  discountedProfessions: Profession[];
  discountAmount: number;
}

export interface VoucherCombo {
  id: string;
  name: string;
  professions: [Profession, Profession, Profession];
}

export interface ISTheme {
  id: ISThemeId;
  name: string;
  shortName: string;
  accentColor: string;
  baseStartingHope: number;
  hopeCosts: HopeCostMap;
  squads: ISSquad[];
  openingVoucherSets: VoucherCombo[];
}

export interface OpeningPickSlot {
  profession: Profession;
  operator: Operator | null;
  hopeCost: number;
}
