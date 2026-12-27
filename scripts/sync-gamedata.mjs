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

const COLLAB_FACTIONS = new Set(['rainbow', 'laios', 'mujica']);
const COLLAB_IDS = new Set([
  'char_1029_yato2',
  'char_1030_noirc2',
  'char_1048_orchd2',
  'char_1049_catap2',
  'char_4077_palico',
  'char_4019_ncdeer',
  'char_4067_lolxh',
]);

function classifyBannerPool(id, op, factionId, kernelIds, limitedIds, recruitIds) {
  const itemObtain = String(op.itemObtainApproach ?? '').toLowerCase();
  if (op.isNotObtainable) return 'welfare';
  if (COLLAB_IDS.has(id) || COLLAB_FACTIONS.has(factionId) || itemObtain.includes('collaboration')) {
    return 'collab';
  }
  if (op.rarity === 'TIER_1' || op.rarity === 'TIER_2' || op.rarity === 'TIER_3') {
    return 'starter';
  }
  if (limitedIds.has(id)) {
    return 'limited';
  }
  if (op.classicPotentialItemId || kernelIds.has(id)) {
    return 'kernel';
  }
  if (
    itemObtain.includes('event') ||
    itemObtain.includes('campaign') ||
    itemObtain.includes('credit') ||
    itemObtain.includes('integrated strategies') ||
    itemObtain.includes('reclamation') ||
    itemObtain.includes('anniversary') ||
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

function extractGachaPools(gachaTable) {
  const kernelIds = new Set();
  const limitedIds = new Set();
  const recruitIds = new Set();

  for (const pool of gachaTable.gachaPoolClient ?? []) {
    if (pool.limitParam?.limitedCharId) {
      limitedIds.add(pool.limitParam.limitedCharId);
    }

    const name = String(pool.gachaPoolName ?? '').toLowerCase();
    const rule = String(pool.gachaRuleType ?? '').toLowerCase();
    if (name.includes('kernel') || rule.includes('classic')) {
      for (const up of pool.dynMeta?.upCharInfo?.perCharList ?? []) {
        for (const id of up.charIdList ?? []) kernelIds.add(id);
      }
      if (pool.dynMeta?.main6RarityCharId) kernelIds.add(pool.dynMeta.main6RarityCharId);
      if (pool.dynMeta?.sub6RarityCharId) kernelIds.add(pool.dynMeta.sub6RarityCharId);
      for (const id of pool.dynMeta?.rare5CharList ?? []) kernelIds.add(id);
      for (const id of pool.dynMeta?.attainRare6CharList ?? []) kernelIds.add(id);
    }
  }

  for (const charId of gachaTable.classicPotentialItemMap ? Object.keys(gachaTable.classicPotentialItemMap) : []) {
    kernelIds.add(charId);
  }

  const recruitDetail = String(gachaTable.recruitDetail ?? '');
  const matches = recruitDetail.match(/char_[0-9]+_[a-zA-Z0-9_]+/g) ?? [];
  for (const id of matches) recruitIds.add(id);

  return { kernelIds, limitedIds, recruitIds };
}

async function fetchJson(filename) {
  const res = await fetch(`${BASE_URL}/${filename}`);
  if (!res.ok) {
    throw new Error(`Failed to fetch ${filename}: HTTP ${res.status}`);
  }
  return res.json();
}

export function normalizeOperators(characterTable, teamTable, gachaTable, uniequipTable = {}) {
  const { kernelIds, limitedIds, recruitIds } = extractGachaPools(gachaTable);
  const subProfDict = uniequipTable.subProfDict ?? {};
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
    const branchName =
      subProfDict[op.subProfessionId]?.subProfessionName || formatSubProfession(op.subProfessionId);

    operators.push({
      id,
      name: op.name,
      rarity,
      profession,
      branch: branchName,
      position: op.position === 'RANGED' ? 'RANGED' : 'MELEE',
      tags: Array.isArray(op.tagList) ? op.tagList : [],
      faction: {
        id: factionId,
        name: factionName,
      },
      bannerPool: classifyBannerPool(id, op, factionId, kernelIds, limitedIds, recruitIds),
      stats: extractMaxStats(op),
    });
  }

  operators.sort((a, b) => b.rarity - a.rarity || a.name.localeCompare(b.name));
  return operators;
}

function normalizeOperatorName(name) {
  return String(name).replace(/[\x27\u2019]/g, '').toLowerCase().trim();
}

export function extractRecruitableIds(gachaTable, operators) {
  const byName = new Map(operators.map((op) => [normalizeOperatorName(op.name), op.id]));
  const detail = String(gachaTable.recruitDetail ?? '').replace(/<@[^>]+>|<\/\>/g, '');
  const recruitableIds = [];

  for (const line of detail.split('\n')) {
    if (!line.includes(' / ') && !/^[A-Za-z0-9]/.test(line)) continue;
    if (
      line.startsWith('Recruit') ||
      line.startsWith('Rare') ||
      line.startsWith('When') ||
      line.startsWith('All ') ||
      line.startsWith('Operators')
    ) {
      continue;
    }
    const names = line
      .split(' / ')
      .map((part) => part.trim())
      .filter(Boolean);
    for (const name of names) {
      const id = byName.get(normalizeOperatorName(name));
      if (id) recruitableIds.push(id);
    }
  }

  return [...new Set(recruitableIds)];
}

async function main() {
  console.log('Fetching Arknights EN gamedata...');
  const [characterTable, teamTable, gachaTable, uniequipTable] = await Promise.all([
    fetchJson('character_table.json'),
    fetchJson('handbook_team_table.json'),
    fetchJson('gacha_table.json'),
    fetchJson('uniequip_table.json'),
  ]);

  const operators = normalizeOperators(characterTable, teamTable, gachaTable, uniequipTable);
  const outPath = resolve(process.cwd(), 'src/data/operators.json');
  writeFileSync(outPath, JSON.stringify(operators));
  console.log(`Synced ${operators.length} operators -> ${outPath}`);

  const recruitableIds = extractRecruitableIds(gachaTable, operators);
  const recruitPath = resolve(process.cwd(), 'src/data/recruitment.json');
  writeFileSync(recruitPath, JSON.stringify({ recruitableIds }, null, 2) + '\n');
  console.log(`Synced ${recruitableIds.length} recruitable operators -> ${recruitPath}`);
}

if (import.meta.url === `file://${process.argv[1]}`) {
  main().catch((err) => {
    console.error(err);
    process.exit(1);
  });
}
