import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';

const BUILDING_DATA_URL =
  'https://raw.githubusercontent.com/ArknightsAssets/ArknightsGamedata/master/en/gamedata/excel/building_data.json';

const PHASE_MAP = {
  PHASE_0: 'E0',
  PHASE_1: 'E1',
  PHASE_2: 'E2',
};

function cleanDescription(raw) {
  if (!raw) return '';
  return String(raw)
    .replace(/<\/?[@$][^>]*>/g, '')
    .replace(/<\/>/g, '')
    .replace(/\n+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function getLocalPathArg() {
  const idx = process.argv.indexOf('--local');
  if (idx !== -1 && process.argv[idx + 1]) {
    return resolve(process.argv[idx + 1]);
  }
  return null;
}

async function loadBuildingData() {
  const localPath = getLocalPathArg();
  if (localPath) {
    console.log(`Reading building_data.json from ${localPath}...`);
    return JSON.parse(readFileSync(localPath, 'utf-8'));
  }
  console.log(`Fetching building_data.json from ${BUILDING_DATA_URL}...`);
  const res = await fetch(BUILDING_DATA_URL);
  if (!res.ok) {
    throw new Error(`Failed to fetch building_data.json: ${res.status} ${res.statusText}`);
  }
  return res.json();
}

async function main() {
  const operatorsPath = resolve('src/data/operators.json');
  const operators = JSON.parse(readFileSync(operatorsPath, 'utf-8'));
  const validIds = new Set(operators.map((op) => op.id));

  const buildingData = await loadBuildingData();
  const chars = buildingData.chars ?? {};
  const buffs = buildingData.buffs ?? {};

  const result = [];

  for (const op of operators) {
    if (!validIds.has(op.id)) continue;
    const charEntry = chars[op.id];
    if (!charEntry || !Array.isArray(charEntry.buffChar)) continue;

    const skills = [];
    charEntry.buffChar.forEach((slot, slotIndex) => {
      if (!slot || !Array.isArray(slot.buffData)) return;
      for (const entry of slot.buffData) {
        const buff = buffs[entry.buffId];
        if (!buff) continue;
        const unlockPhase = PHASE_MAP[entry.cond?.phase] ?? 'E0';
        skills.push({
          slotIndex,
          buffId: entry.buffId,
          buffName: buff.buffName ?? entry.buffId,
          roomType: buff.roomType ?? 'WORKSHOP',
          unlockPhase,
          description: cleanDescription(buff.description),
        });
      }
    });

    if (skills.length > 0) {
      result.push({
        operatorId: op.id,
        skills,
      });
    }
  }

  result.sort((a, b) => a.operatorId.localeCompare(b.operatorId));

  const outPath = resolve('src/data/base-skills.json');
  writeFileSync(outPath, `${JSON.stringify(result, null, 2)}\n`, 'utf-8');
  console.log(`Synced base skills for ${result.length} operators -> ${outPath}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
