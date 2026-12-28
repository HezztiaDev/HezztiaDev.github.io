import sitesData from '../../data/recommended-sites.json';

export interface RecommendedSite {
  id: string;
  name: string;
  url: string;
  category: string;
  description: string;
  tags: string[];
}

export const RECOMMENDED_SITES: RecommendedSite[] = sitesData as RecommendedSite[];

export function getUniqueSiteCategories(
  sites: RecommendedSite[] = RECOMMENDED_SITES,
): string[] {
  const set = new Set<string>();
  for (const site of sites) {
    if (site.category) set.add(site.category);
  }
  return Array.from(set).sort((a, b) => a.localeCompare(b));
}
