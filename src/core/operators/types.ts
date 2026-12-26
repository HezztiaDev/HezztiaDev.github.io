export type Profession =
  | 'Vanguard'
  | 'Guard'
  | 'Defender'
  | 'Sniper'
  | 'Caster'
  | 'Medic'
  | 'Supporter'
  | 'Specialist';

export type Rarity = 1 | 2 | 3 | 4 | 5 | 6;

export type Position = 'MELEE' | 'RANGED';

export type BannerPool =
  | 'standard'
  | 'kernel'
  | 'limited'
  | 'welfare'
  | 'starter'
  | 'collab';

export interface OperatorStats {
  maxHp: number;
  atk: number;
  def: number;
  res: number;
  cost: number;
  blockCnt: number;
  attackTime: number;
}

export interface OperatorFaction {
  id: string;
  name: string;
}

export interface Operator {
  id: string;
  name: string;
  rarity: Rarity;
  profession: Profession;
  branch: string;
  position: Position;
  tags: string[];
  faction: OperatorFaction;
  bannerPool: BannerPool;
  stats: OperatorStats;
}
