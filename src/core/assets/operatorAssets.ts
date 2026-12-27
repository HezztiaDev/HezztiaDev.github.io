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

export const BRANCH_DISPLAY_NAMES: Record<string, string> = {
  // Caster
  Blastcaster: 'Blast Caster',
  Chain: 'Chain Caster',
  Corecaster: 'Core Caster',
  Funnel: 'Mech-Accord Caster',
  Mystic: 'Mystic Caster',
  Phalanx: 'Phalanx Caster',
  Primcaster: 'Primal Caster',
  Soulcaster: 'Shaper Caster',
  Splashcaster: 'Splash Caster',
  // Defender
  Artsprotector: 'Arts Protector',
  Duelist: 'Duelist',
  Fortress: 'Fortress',
  Guardian: 'Guardian',
  Primprotector: 'Primal Protector',
  Protector: 'Protector',
  Shotprotector: 'Sentry Protector',
  Unyield: 'Juggernaut',
  // Guard
  Artsfghter: 'Arts Fighter',
  Centurion: 'Centurion',
  Crusher: 'Crusher',
  Fearless: 'Dreadnought',
  Fighter: 'Fighter',
  Hammer: 'Earthshaker',
  Instructor: 'Instructor',
  Librator: 'Liberator',
  Lord: 'Lord',
  Mercenary: 'Mercenary',
  Musha: 'Soloblade',
  Primguard: 'Primal Guard',
  Reaper: 'Reaper',
  Sword: 'Swordmaster',
  // Medic
  Chainhealer: 'Chain Medic',
  Healer: 'Therapist',
  Incantationmedic: 'Incantation Medic',
  Physician: 'Medic',
  Ringhealer: 'Multi-target Medic',
  Wandermedic: 'Wandering Medic',
  Watchman: 'Watchman',
  // Sniper
  Aoesniper: 'Artilleryman',
  Bombarder: 'Flinger',
  Closerange: 'Heavyshooter',
  Fastshot: 'Marksman',
  Hunter: 'Hunter',
  Longrange: 'Deadeye',
  Loopshooter: 'Loopshooter',
  Reaperrange: 'Spreadshooter',
  Siegesniper: 'Besieger',
  Skybreaker: 'Skybreaker',
  // Specialist
  Alchemist: 'Alchemist',
  Dollkeeper: 'Dollkeeper',
  Executor: 'Executor',
  Geek: 'Geek',
  Hookmaster: 'Hookmaster',
  Merchant: 'Merchant',
  Pusher: 'Push Stroker',
  Skywalker: 'Skyranger',
  Stalker: 'Ambusher',
  Traper: 'Trapmaster',
  // Supporter
  Bard: 'Bard',
  Blessing: 'Abjurer',
  Craftsman: 'Artificer',
  Ritualist: 'Ritualist',
  Slower: 'Decel Binder',
  Summoner: 'Summoner',
  Supportiveranger: 'Supportive Ranger',
  Underminer: 'Hexer',
  // Vanguard
  Agent: 'Agent',
  Bearer: 'Standard Bearer',
  Charger: 'Charger',
  Counsellor: 'Strategist',
  Pioneer: 'Pioneer',
  Tactician: 'Tactician',
};

export function getBranchDisplayName(branch: string): string {
  return BRANCH_DISPLAY_NAMES[branch] ?? branch;
}

export function getOperatorFallbackUrl(): string {
  return `${import.meta.env.BASE_URL}assets/fallback/operator-silhouette.svg`;
}

export const RARITY_COLORS: Record<Rarity, { border: string; text: string; bg: string }> = {
  6: { border: 'border-orange-400/70', text: 'text-orange-300', bg: 'bg-orange-500/15' },
  5: { border: 'border-amber-400/70', text: 'text-amber-300', bg: 'bg-amber-500/15' },
  4: { border: 'border-purple-400/70', text: 'text-purple-300', bg: 'bg-purple-500/15' },
  3: { border: 'border-[#49A4CC]/70', text: 'text-[#7CC4E4]', bg: 'bg-[#2B7A9E]/25' },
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
