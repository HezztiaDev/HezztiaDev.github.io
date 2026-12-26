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
    for (const tag of op.tags) set.add(tag);
  }
  return Array.from(set).sort((a, b) => a.localeCompare(b));
}

export const UNIQUE_FACTIONS: string[] = getUniqueFactions();
export const UNIQUE_TAGS: string[] = getUniqueTags();
