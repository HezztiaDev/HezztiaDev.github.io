import recruitmentData from '../../data/recruitment.json';
import { ALL_OPERATORS, PROFESSIONS } from '../operators/catalog';
import type { Operator } from '../operators/types';

export type RecruitmentTagCategory = 'Qualification' | 'Position' | 'Class' | 'Affix';

export interface RecruitableOperator {
  operator: Operator;
  recruitmentTags: string[];
  recruitmentTagSet: ReadonlySet<string>;
}

export interface RecruitmentComboResult {
  tags: string[];
  matchingOperators: Operator[];
  guaranteedRarity: number;
  timerAdvice: string;
  containsOneStar: boolean;
}

export interface OneStarOperatorGuide {
  operator: Operator;
  tags: string[];
  guaranteedCombos: RecruitmentComboResult[];
  nonRobotCombos: RecruitmentComboResult[];
}

export const QUALIFICATION_TAGS = [
  'Top Operator',
  'Senior Operator',
  'Starter',
  'Robot',
] as const;

export const POSITION_TAGS = ['Melee', 'Ranged'] as const;
export const CLASS_TAGS = [...PROFESSIONS] as const;
export const MAX_SELECTED_TAGS = 5;

const RECRUITABLE_ID_SET = new Set<string>(recruitmentData.recruitableIds);

export function getOperatorRecruitmentTags(op: Operator): string[] {
  const tags = new Set<string>();
  tags.add(op.position === 'MELEE' ? 'Melee' : 'Ranged');
  tags.add(op.profession);

  if (op.rarity === 6) tags.add('Top Operator');
  if (op.rarity === 5) tags.add('Senior Operator');
  if (op.rarity === 2) tags.add('Starter');
  if (op.rarity === 1) tags.add('Robot');

  for (const tag of op.tags) {
    const trimmed = tag.trim();
    if (trimmed) tags.add(trimmed);
  }

  return Array.from(tags);
}

export const RECRUITMENT_POOL: RecruitableOperator[] = ALL_OPERATORS.filter((op) =>
  RECRUITABLE_ID_SET.has(op.id),
)
  .map((operator) => {
    const recruitmentTags = getOperatorRecruitmentTags(operator);
    return {
      operator,
      recruitmentTags,
      recruitmentTagSet: new Set(recruitmentTags),
    };
  })
  .sort((a, b) => b.operator.rarity - a.operator.rarity || a.operator.name.localeCompare(b.operator.name));

const NON_AFFIX_TAGS = new Set<string>([
  ...QUALIFICATION_TAGS,
  ...POSITION_TAGS,
  ...CLASS_TAGS,
]);

export const AFFIX_TAGS: string[] = Array.from(
  new Set(
    RECRUITMENT_POOL.flatMap((entry) =>
      entry.recruitmentTags.filter((tag) => !NON_AFFIX_TAGS.has(tag)),
    ),
  ),
).sort((a, b) => a.localeCompare(b));

export const ALL_RECRUITMENT_TAGS: string[] = [
  ...QUALIFICATION_TAGS,
  ...POSITION_TAGS,
  ...CLASS_TAGS,
  ...AFFIX_TAGS,
];

export const TAG_GROUPS: { category: RecruitmentTagCategory; tags: string[] }[] = [
  { category: 'Qualification', tags: [...QUALIFICATION_TAGS] },
  { category: 'Position', tags: [...POSITION_TAGS] },
  { category: 'Class', tags: [...CLASS_TAGS] },
  { category: 'Affix', tags: AFFIX_TAGS },
];

const RARITY_PRIORITY: Record<number, number> = {
  6: 6,
  5: 5,
  4: 4,
  1: 3, // Robot (1★) is rare and prioritized above standard 3★/2★
  3: 2,
  2: 1,
};

export function evaluateTagCombination(
  comboTags: string[],
  pool: RecruitableOperator[] = RECRUITMENT_POOL,
): RecruitmentComboResult | null {
  if (comboTags.length === 0) return null;

  const hasTopOperator = comboTags.includes('Top Operator');
  const hasSeniorOperator = comboTags.includes('Senior Operator');
  const hasRobotTag = comboTags.includes('Robot');

  const matchingOperators = pool
    .filter(({ operator, recruitmentTagSet }) => {
      if (operator.rarity === 6 && !hasTopOperator) return false;
      return comboTags.every((tag) => recruitmentTagSet.has(tag));
    })
    .map((entry) => entry.operator)
    .sort((a, b) => b.rarity - a.rarity || a.name.localeCompare(b.name));

  if (matchingOperators.length === 0) return null;

  const containsOneStar = matchingOperators.some((op) => op.rarity === 1);
  let guaranteedRarity: number;
  let timerAdvice: string;

  if (hasTopOperator) {
    guaranteedRarity = 6;
    timerAdvice = '9:00';
  } else if (hasSeniorOperator) {
    guaranteedRarity = 5;
    timerAdvice = '9:00';
  } else if (hasRobotTag || matchingOperators.every((op) => op.rarity === 1)) {
    guaranteedRarity = 1;
    timerAdvice = '3:50';
  } else {
    const nineHourPool = matchingOperators.filter((op) => op.rarity >= 3);
    if (nineHourPool.length > 0) {
      guaranteedRarity = Math.min(...nineHourPool.map((op) => op.rarity));
      timerAdvice = '9:00';
    } else {
      guaranteedRarity = Math.min(...matchingOperators.map((op) => op.rarity));
      timerAdvice = guaranteedRarity === 1 ? '3:50' : '1:00–3:50';
    }
  }

  return {
    tags: comboTags,
    matchingOperators,
    guaranteedRarity,
    timerAdvice,
    containsOneStar,
  };
}

function generateSubsets(items: string[], maxSize: number): string[][] {
  const results: string[][] = [];
  const limit = Math.min(maxSize, items.length);

  function backtrack(start: number, targetSize: number, current: string[]) {
    if (current.length === targetSize) {
      results.push([...current]);
      return;
    }
    for (let i = start; i < items.length; i++) {
      current.push(items[i]);
      backtrack(i + 1, targetSize, current);
      current.pop();
    }
  }

  for (let size = 1; size <= limit; size++) {
    backtrack(0, size, []);
  }
  return results;
}

export function compareComboResults(a: RecruitmentComboResult, b: RecruitmentComboResult): number {
  const prioDiff = (RARITY_PRIORITY[b.guaranteedRarity] ?? 0) - (RARITY_PRIORITY[a.guaranteedRarity] ?? 0);
  if (prioDiff !== 0) return prioDiff;

  const poolDiff = a.matchingOperators.length - b.matchingOperators.length;
  if (poolDiff !== 0) return poolDiff;

  const tagDiff = a.tags.length - b.tags.length;
  if (tagDiff !== 0) return tagDiff;

  return a.tags.join(' + ').localeCompare(b.tags.join(' + '));
}

export function analyzeSelectedTags(
  selectedTags: string[],
  pool: RecruitableOperator[] = RECRUITMENT_POOL,
): RecruitmentComboResult[] {
  const uniqueTags = Array.from(new Set(selectedTags)).slice(0, MAX_SELECTED_TAGS);
  const subsets = generateSubsets(uniqueTags, 3);
  const results: RecruitmentComboResult[] = [];

  for (const subset of subsets) {
    const evaluated = evaluateTagCombination(subset, pool);
    if (evaluated) results.push(evaluated);
  }

  return results.sort(compareComboResults);
}

function isStrictSupersetOfAny(combo: string[], existingCombos: string[][]): boolean {
  return existingCombos.some(
    (existing) =>
      existing.length < combo.length && existing.every((tag) => combo.includes(tag)),
  );
}

let cachedFourStarCombos: RecruitmentComboResult[] | null = null;

/**
 * Returns all minimal 1-, 2-, and 3-tag combinations (excluding Top/Senior Operator)
 * that guarantee 4★ or 5★ at 9:00 recruitment.
 */
export function getGuaranteedFourStarCombos(
  pool: RecruitableOperator[] = RECRUITMENT_POOL,
): RecruitmentComboResult[] {
  if (pool === RECRUITMENT_POOL && cachedFourStarCombos) {
    return cachedFourStarCombos;
  }

  const standardTags = ALL_RECRUITMENT_TAGS.filter(
    (tag) => tag !== 'Top Operator' && tag !== 'Senior Operator',
  );

  const singleCombos: RecruitmentComboResult[] = [];
  const twoCombos: RecruitmentComboResult[] = [];
  const threeCombos: RecruitmentComboResult[] = [];

  for (const t1 of standardTags) {
    const res = evaluateTagCombination([t1], pool);
    if (res && res.guaranteedRarity >= 4) {
      singleCombos.push(res);
    }
  }

  const singleTagLists = singleCombos.map((c) => c.tags);
  const viablePairs: Array<[number, number]> = [];
  for (let i = 0; i < standardTags.length; i++) {
    for (let j = i + 1; j < standardTags.length; j++) {
      const combo = [standardTags[i], standardTags[j]];
      const res = evaluateTagCombination(combo, pool);
      if (res) {
        viablePairs.push([i, j]);
        if (res.guaranteedRarity >= 4) {
          if (!isStrictSupersetOfAny(combo, singleTagLists) || res.guaranteedRarity === 5) {
            twoCombos.push(res);
          }
        }
      }
    }
  }

  const lowerTagLists = [...singleTagLists, ...twoCombos.map((c) => c.tags)];
  for (const [i, j] of viablePairs) {
    for (let k = j + 1; k < standardTags.length; k++) {
      const combo = [standardTags[i], standardTags[j], standardTags[k]];
      const res = evaluateTagCombination(combo, pool);
      if (res && res.guaranteedRarity >= 4) {
        if (!isStrictSupersetOfAny(combo, lowerTagLists)) {
          threeCombos.push(res);
        }
      }
    }
  }

  const sorted = [...singleCombos, ...twoCombos, ...threeCombos].sort(compareComboResults);
  if (pool === RECRUITMENT_POOL) {
    cachedFourStarCombos = sorted;
  }
  return sorted;
}

let cachedOneStarGuides: OneStarOperatorGuide[] | null = null;

/**
 * Returns every recruitable 1★ Robot operator along with guaranteed Robot combos
 * and non-Robot tag combos where the 1★ operator is in the pool (at 3:50).
 */
export function getOneStarRobotGuides(
  pool: RecruitableOperator[] = RECRUITMENT_POOL,
): OneStarOperatorGuide[] {
  if (pool === RECRUITMENT_POOL && cachedOneStarGuides) {
    return cachedOneStarGuides;
  }

  const robots = pool.filter((entry) => entry.operator.rarity === 1);

  const guides = robots.map(({ operator, recruitmentTags }) => {
    const subsets = generateSubsets(recruitmentTags, 3);
    const guaranteedCombos: RecruitmentComboResult[] = [];
    const nonRobotCombos: RecruitmentComboResult[] = [];

    for (const subset of subsets) {
      const res = evaluateTagCombination(subset, pool);
      if (!res) continue;

      if (res.guaranteedRarity === 1) {
        guaranteedCombos.push(res);
      } else if (!subset.includes('Robot')) {
        // Only keep reasonably narrow non-Robot combos (<= 8 operators) so they are actionable
        if (res.matchingOperators.length <= 8) {
          nonRobotCombos.push(res);
        }
      }
    }

    guaranteedCombos.sort(
      (a, b) =>
        a.matchingOperators.length - b.matchingOperators.length ||
        a.tags.length - b.tags.length,
    );
    nonRobotCombos.sort(
      (a, b) =>
        a.matchingOperators.length - b.matchingOperators.length ||
        a.tags.length - b.tags.length,
    );

    return {
      operator,
      tags: recruitmentTags,
      guaranteedCombos,
      nonRobotCombos,
    };
  });

  if (pool === RECRUITMENT_POOL) {
    cachedOneStarGuides = guides;
  }
  return guides;
}
