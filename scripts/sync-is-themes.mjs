import { writeFileSync } from 'node:fs';
import { resolve } from 'node:path';

const URL =
  'https://raw.githubusercontent.com/ArknightsAssets/ArknightsGamedata/master/en/gamedata/excel/roguelike_topic_table.json';

const ALL_PROFESSIONS = [
  'Vanguard',
  'Guard',
  'Defender',
  'Sniper',
  'Caster',
  'Medic',
  'Supporter',
  'Specialist',
];

const THEME_META = [
  { topicId: 'rogue_1', id: 'is2', shortName: 'IS#2 Phantom', accentColor: '#ea580c' },
  { topicId: 'rogue_2', id: 'is3', shortName: 'IS#3 Mizuki', accentColor: '#0284c7' },
  { topicId: 'rogue_3', id: 'is4', shortName: 'IS#4 Sami', accentColor: '#67e8f9' },
  { topicId: 'rogue_4', id: 'is5', shortName: 'IS#5 Sarkaz', accentColor: '#dc2626' },
  { topicId: 'rogue_5', id: 'is6', shortName: 'IS#6 Sui', accentColor: '#f472b6' },
  { topicId: 'rogue_6', id: 'is7', shortName: 'IS#7 Bolívar', accentColor: '#a855f7' },
];

const VOUCHER_PRESETS = [
  {
    id: 'first-move-advantage',
    name: 'First Move Advantage (VAN / SNP / SPC)',
    professions: ['Vanguard', 'Sniper', 'Specialist'],
  },
  {
    id: 'steady-win',
    name: 'Steady Win (DEF / CST / SNP)',
    professions: ['Defender', 'Caster', 'Sniper'],
  },
  {
    id: 'overcoming-weakness',
    name: 'Overcoming Your Weakness (GRD / SUP / MED)',
    professions: ['Guard', 'Supporter', 'Medic'],
  },
  {
    id: 'flexible-deployment',
    name: 'Flexible Deployment (VAN / SUP / SPC)',
    professions: ['Vanguard', 'Supporter', 'Specialist'],
  },
  {
    id: 'indestructible',
    name: 'Indestructible (DEF / CST / MED)',
    professions: ['Defender', 'Caster', 'Medic'],
  },
];

function pickIconPath(metaId, item, discountedProfessions) {
  if (item?.iconId) {
    return `assets/is/${metaId}/${item.iconId}.png`;
  }
  const lower = String(item?.name ?? '').toLowerCase();
  if (lower.includes('assault') || discountedProfessions.includes('Vanguard')) {
    return 'assets/is/squad-vanguard.svg';
  }
  if (lower.includes('fortification') || lower.includes('support') || discountedProfessions.includes('Defender')) {
    return 'assets/is/squad-support.svg';
  }
  if (lower.includes('ranged') || lower.includes('high ground') || discountedProfessions.includes('Sniper')) {
    return 'assets/is/squad-sniper.svg';
  }
  if (lower.includes('destruction') || discountedProfessions.includes('Caster')) {
    return 'assets/is/squad-arts.svg';
  }
  return 'assets/is/squad-leader.svg';
}

function parseSquadEffects(usage) {
  const text = String(usage ?? '');
  let hopeBonus = 0;
  const hopeAfterMatch = text.match(/Starting Hope\s*\+(\d+)/i);
  const hopeBeforeMatch = text.match(/\+(\d+)\s*Hope/i);
  if (hopeAfterMatch) {
    hopeBonus = Number(hopeAfterMatch[1]);
  } else if (hopeBeforeMatch) {
    hopeBonus = Number(hopeBeforeMatch[1]);
  }

  let discountAmount = 0;
  let discountedProfessions = [];

  const allOpsDiscount = text.match(/All Operators cost -(\d+) Hope/i);
  if (allOpsDiscount) {
    discountAmount = Number(allOpsDiscount[1]);
    discountedProfessions = [...ALL_PROFESSIONS];
  } else {
    const classCostMatch = text.match(/cost (\d+) less Hope to recruit/i);
    if (classCostMatch) {
      discountAmount = Number(classCostMatch[1]);
      for (const prof of ALL_PROFESSIONS) {
        if (text.includes(prof)) {
          discountedProfessions.push(prof);
        }
      }
    }
  }

  return { hopeBonus, discountedProfessions, discountAmount };
}

async function main() {
  console.log('Fetching roguelike_topic_table.json...');
  const res = await fetch(URL);
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const data = await res.json();

  const themes = THEME_META.map((meta) => {
    const topic = data.topics?.[meta.topicId];
    const detail = data.details?.[meta.topicId];
    const seenNames = new Set();
    const squads = [];

    for (const [itemId, item] of Object.entries(detail?.items ?? {})) {
      if (item.type !== 'BAND') continue;
      if (seenNames.has(item.name)) continue;
      seenNames.add(item.name);

      const { hopeBonus, discountedProfessions, discountAmount } = parseSquadEffects(item.usage);
      squads.push({
        id: `${meta.id}_${itemId}`,
        name: item.name,
        iconPath: pickIconPath(meta.id, item, discountedProfessions),
        effectSummary: item.usage,
        hopeBonus,
        discountedProfessions,
        discountAmount,
      });
    }

    return {
      id: meta.id,
      name: topic?.name ?? meta.shortName,
      shortName: meta.shortName,
      accentColor: meta.accentColor,
      baseStartingHope: 6,
      hopeCosts: { '1': 0, '2': 0, '3': 0, '4': 2, '5': 3, '6': 6 },
      squads,
      openingVoucherSets: VOUCHER_PRESETS,
    };
  });

  const outPath = resolve(process.cwd(), 'src/data/is-themes.json');
  writeFileSync(outPath, JSON.stringify(themes, null, 2));
  for (const t of themes) {
    console.log(`${t.shortName} (${t.name}): ${t.squads.length} squads`);
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
