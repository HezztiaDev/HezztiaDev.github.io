import type { Profession, Rarity } from '../operators/types';

const ARKNIGHTS_ASSETS2_EN_BASE =
  'https://raw.githubusercontent.com/ArknightsAssets/ArknightsAssets2/en/assets/dyn/arts/charavatars';
const ACESHIP_AVATAR_BASE =
  'https://raw.githubusercontent.com/Aceship/Arknight-Images/main/avatars';
const ACESHIP_SUBCLASS_BASE =
  'https://raw.githubusercontent.com/Aceship/Arknight-Images/main/ui/subclass';

export function getOperatorAvatarUrl(operatorId: string): string {
  return `${ARKNIGHTS_ASSETS2_EN_BASE}/${encodeURIComponent(operatorId)}.png`;
}

export function getOperatorAceshipAvatarUrl(operatorId: string): string {
  return `${ACESHIP_AVATAR_BASE}/${encodeURIComponent(operatorId)}.png`;
}

export function getBranchIconUrl(branch: string): string {
  return `${ACESHIP_SUBCLASS_BASE}/sub_${encodeURIComponent(branch.toLowerCase())}_icon.png`;
}

export function getOperatorFallbackUrl(): string {
  return `${import.meta.env.BASE_URL}assets/fallback/operator-silhouette.svg`;
}

export const RARITY_COLORS: Record<Rarity, { border: string; text: string; bg: string }> = {
  6: { border: 'border-orange-400/70', text: 'text-orange-300', bg: 'bg-orange-500/15' },
  5: { border: 'border-amber-400/70', text: 'text-amber-300', bg: 'bg-amber-500/15' },
  4: { border: 'border-purple-400/70', text: 'text-purple-300', bg: 'bg-purple-500/15' },
  3: { border: 'border-cyan-400/70', text: 'text-cyan-300', bg: 'bg-cyan-500/15' },
  2: { border: 'border-emerald-400/60', text: 'text-emerald-300', bg: 'bg-emerald-500/10' },
  1: { border: 'border-slate-400/50', text: 'text-slate-300', bg: 'bg-slate-500/10' },
};

export const PROFESSION_SHORT: Record<Profession, string> = {
  Vanguard: 'VAN',
  Guard: 'GRD',
  Defender: 'DEF',
  Sniper: 'SNP',
  Caster: 'CST',
  Medic: 'MED',
  Supporter: 'SUP',
  Specialist: 'SPC',
};
