import operatorsData from '../../data/operators.json';
import type { Operator, Profession } from './types';

export const ALL_OPERATORS: Operator[] = operatorsData as Operator[];

export const PROFESSIONS: Profession[] = [
  'Vanguard',
  'Guard',
  'Defender',
  'Sniper',
  'Caster',
  'Medic',
  'Supporter',
  'Specialist',
];

export function getUniqueFactions(operators: Operator[] = ALL_OPERATORS): string[] {
  const set = new Set<string>();
  for (const op of operators) {
    if (op.faction?.name) set.add(op.faction.name);
  }
  return Array.from(set).sort((a, b) => a.localeCompare(b));
}

export function getUniqueTags(operators: Operator[] = ALL_OPERATORS): string[] {
  const set = new Set<string>();
  for (const op of operators) {
    for (const tag of op.tags) {
      const trimmed = tag.trim();
      if (trimmed) set.add(trimmed);
    }
  }
  return Array.from(set).sort((a, b) => a.localeCompare(b));
}

export function getBranchesByProfession(
  operators: Operator[] = ALL_OPERATORS,
): Record<Profession, string[]> {
  const map = {} as Record<Profession, Set<string>>;
  for (const prof of PROFESSIONS) map[prof] = new Set<string>();
  for (const op of operators) {
    map[op.profession]?.add(op.branch);
  }
  const result = {} as Record<Profession, string[]>;
  for (const prof of PROFESSIONS) {
    result[prof] = Array.from(map[prof]).sort((a, b) => a.localeCompare(b));
  }
  return result;
}

export const UNIQUE_FACTIONS: string[] = getUniqueFactions();
export const UNIQUE_TAGS: string[] = getUniqueTags();
export const BRANCHES_BY_PROFESSION: Record<Profession, string[]> = getBranchesByProfession();
