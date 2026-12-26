import { writeFileSync } from 'node:fs';
import { resolve } from 'node:path';

const BASE_URL =
  'https://raw.githubusercontent.com/ArknightsAssets/ArknightsGamedata/master/en/gamedata/excel';

const PROFESSION_MAP = {
  PIONEER: 'Vanguard',
  WARRIOR: 'Guard',
  TANK: 'Defender',
  SNIPER: 'Sniper',
  CASTER: 'Caster',
  MEDIC: 'Medic',
  SUPPORT: 'Supporter',
  SPECIAL: 'Specialist',
};

const RARITY_MAP = {
  TIER_1: 1,
  TIER_2: 2,
  TIER_3: 3,
  TIER_4: 4,
  TIER_5: 5,
  TIER_6: 6,
};

function formatSubProfession(subId) {
  if (!subId) return 'Unknown';
  return subId
    .split(/[_-]/)
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1).toLowerCase())
    .join(' ');
}

function classifyBannerPool(id, op, kernelIds, recruitIds) {
  const itemObtain = String(op.itemObtainApproach ?? '').toLowerCase();
  if (op.isNotObtainable) return 'welfare';
  if (op.rarity === 'TIER_1' || op.rarity === 'TIER_2' || op.rarity === 'TIER_3') {
    return 'starter';
  }
  if (id.includes('char_1012_') || itemObtain.includes('collaboration')) {
    return 'collab';
  }
  if (itemObtain.includes('limited') || op.potentialItemId?.includes('limited')) {
    return 'limited';
  }
  if (kernelIds.has(id)) {
    return 'kernel';
  }
  if (
    itemObtain.includes('event') ||
    itemObtain.includes('campaign') ||
    itemObtain.includes('credit') ||
    itemObtain.includes('integrated strategies') ||
    itemObtain.includes('reclamation') ||
    (!itemObtain.includes('headhunting') && !recruitIds.has(id))
  ) {
    return 'welfare';
  }
  return 'standard';
}

function extractMaxStats(op) {
  const phases = op.phases ?? [];
  const lastPhase = phases[phases.length - 1];
  const frames = lastPhase?.attributesKeyFrames ?? [];
  const maxFrame = frames[frames.length - 1]?.data ?? {};

  return {
    maxHp: Math.round(Number(maxFrame.maxHp ?? 0)),
    atk: Math.round(Number(maxFrame.atk ?? 0)),
    def: Math.round(Number(maxFrame.def ?? 0)),
    res: Math.round(Number(maxFrame.magicResistance ?? 0)),
    cost: Math.round(Number(maxFrame.cost ?? 0)),
    blockCnt: Math.round(Number(maxFrame.blockCnt ?? 0)),
    attackTime: Number(Number(maxFrame.baseAttackTime ?? 1).toFixed(2)),
  };
}

function extractKernelAndRecruitIds(gachaTable) {
  const kernelIds = new Set();
  const recruitIds = new Set();

  for (const pool of gachaTable.gachaPoolClient ?? []) {
    const name = String(pool.gachaPoolName ?? '').toLowerCase();
    const rule = String(pool.gachaRuleType ?? '').toLowerCase();
    if (name.includes('kernel') || rule.includes('classic')) {
      for (const up of pool.dynMeta?.upCharInfo?.perCharList ?? []) {
        for (const id of up.charIdList ?? []) kernelIds.add(id);
      }
    }
  }

  for (const charId of gachaTable.classicPotentialItemMap ? Object.keys(gachaTable.classicPotentialItemMap) : []) {
    kernelIds.add(charId);
  }

  const recruitDetail = String(gachaTable.recruitDetail ?? '');
  const matches = recruitDetail.match(/char_[0-9]+_[a-zA-Z0-9_]+/g) ?? [];
  for (const id of matches) recruitIds.add(id);

  return { kernelIds, recruitIds };
}

async function fetchJson(filename) {
  const res = await fetch(`${BASE_URL}/${filename}`);
  if (!res.ok) {
    throw new Error(`Failed to fetch ${filename}: HTTP ${res.status}`);
  }
  return res.json();
}

export function normalizeOperators(characterTable, teamTable, gachaTable) {
  const { kernelIds, recruitIds } = extractKernelAndRecruitIds(gachaTable);
  const operators = [];

  for (const [id, op] of Object.entries(characterTable)) {
    if (!id.startsWith('char_')) continue;
    const profession = PROFESSION_MAP[op.profession];
    const rarity = RARITY_MAP[op.rarity];
    if (!profession || !rarity) continue;
    if (op.isNotObtainable && !id.includes('amiya')) continue;

    const factionId = op.teamId || op.groupId || op.nationId || 'rhodes';
    const factionInfo = teamTable[factionId];
    const factionName = factionInfo?.powerName || factionInfo?.powerCode || formatSubProfession(factionId);

    operators.push({
      id,
      name: op.name,
      rarity,
      profession,
      branch: formatSubProfession(op.subProfessionId),
      position: op.position === 'RANGED' ? 'RANGED' : 'MELEE',
      tags: Array.isArray(op.tagList) ? op.tagList : [],
      faction: {
        id: factionId,
        name: factionName,
      },
      bannerPool: classifyBannerPool(id, op, kernelIds, recruitIds),
      stats: extractMaxStats(op),
    });
  }

  operators.sort((a, b) => b.rarity - a.rarity || a.name.localeCompare(b.name));
  return operators;
}

async function main() {
  console.log('Fetching Arknights EN gamedata...');
  const [characterTable, teamTable, gachaTable] = await Promise.all([
    fetchJson('character_table.json'),
    fetchJson('handbook_team_table.json'),
    fetchJson('gacha_table.json'),
  ]);

  const operators = normalizeOperators(characterTable, teamTable, gachaTable);
  const outPath = resolve(process.cwd(), 'src/data/operators.json');
  writeFileSync(outPath, JSON.stringify(operators));
  console.log(`Synced ${operators.length} operators -> ${outPath}`);
}

if (import.meta.url === `file://${process.argv[1]}`) {
  main().catch((err) => {
    console.error(err);
    process.exit(1);
  });
}
