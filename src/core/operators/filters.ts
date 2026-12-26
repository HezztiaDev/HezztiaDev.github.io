import { getBranchDisplayName } from '../assets/operatorAssets';
import type { BannerPool, Operator, Position, Profession, Rarity } from './types';

export type OwnershipFilter = 'all' | 'owned' | 'not-owned' | 'rng-enabled' | 'rng-disabled';
export type E2Filter = 'all' | 'e2' | 'not-e2';

export interface OperatorFilterCriteria {
  search: string;
  professions: Profession[];
  branches: string[];
  rarities: Rarity[];
  bannerPools: BannerPool[];
  factions: string[];
  position: Position | 'ALL';
  tags: string[];
  ownership: OwnershipFilter;
  e2Status: E2Filter;
}

export const DEFAULT_OPERATOR_FILTERS: OperatorFilterCriteria = {
  search: '',
  professions: [],
  branches: [],
  rarities: [],
  bannerPools: [],
  factions: [],
  position: 'ALL',
  tags: [],
  ownership: 'all',
  e2Status: 'all',
};

export function filterOperators(
  operators: Operator[],
  criteria: OperatorFilterCriteria,
  ownedSet: ReadonlySet<string>,
  disabledSet: ReadonlySet<string>,
  e2Set: ReadonlySet<string> = new Set(),
): Operator[] {
  const query = criteria.search.trim().toLowerCase();

  return operators.filter((op) => {
    if (
      query &&
      !op.name.toLowerCase().includes(query) &&
      !op.branch.toLowerCase().includes(query) &&
      !getBranchDisplayName(op.branch).toLowerCase().includes(query)
    ) {
      return false;
    }
    if (criteria.professions.length > 0 && !criteria.professions.includes(op.profession)) {
      return false;
    }
    if (criteria.branches.length > 0 && !criteria.branches.includes(op.branch)) {
      return false;
    }
    if (criteria.rarities.length > 0 && !criteria.rarities.includes(op.rarity)) {
      return false;
    }
    if (criteria.bannerPools.length > 0 && !criteria.bannerPools.includes(op.bannerPool)) {
      return false;
    }
    if (criteria.factions.length > 0 && !criteria.factions.includes(op.faction.name)) {
      return false;
    }
    if (criteria.position !== 'ALL' && op.position !== criteria.position) {
      return false;
    }
    if (criteria.tags.length > 0 && !criteria.tags.some((t) => op.tags.includes(t))) {
      return false;
    }

    if (criteria.e2Status === 'e2' && (op.rarity < 4 || !e2Set.has(op.id))) {
      return false;
    }
    if (criteria.e2Status === 'not-e2' && (op.rarity < 4 || e2Set.has(op.id))) {
      return false;
    }

    const isOwned = ownedSet.has(op.id);
    const isDisabled = disabledSet.has(op.id);

    switch (criteria.ownership) {
      case 'owned':
        return isOwned;
      case 'not-owned':
        return !isOwned;
      case 'rng-enabled':
        return isOwned && !isDisabled;
      case 'rng-disabled':
        return isDisabled;
      default:
        return true;
    }
  });
}
