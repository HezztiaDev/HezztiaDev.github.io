import { useMemo, useState } from 'react';
import { ExternalLink } from 'lucide-react';
import { ChamferCard } from '../../components/ChamferCard';
import { StatusBadge } from '../../components/StatusBadge';
import { TacticalButton } from '../../components/TacticalButton';
import {
  getUniqueSiteCategories,
  RECOMMENDED_SITES,
} from '../../core/links/recommendedSites';

// Re-enable category filter buttons once multiple sites share categories
const SHOW_CATEGORY_FILTERS = false;

export function RecommendedSitesPage() {
  const [selectedCategory, setSelectedCategory] = useState<string>('ALL');
  const categories = useMemo(() => getUniqueSiteCategories(), []);

  const filteredSites = useMemo(() => {
    if (!SHOW_CATEGORY_FILTERS || selectedCategory === 'ALL') return RECOMMENDED_SITES;
    return RECOMMENDED_SITES.filter((site) => site.category === selectedCategory);
  }, [selectedCategory]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-display text-lg font-extrabold uppercase tracking-wider text-white">
          RECOMMENDED SITES
        </h2>

        {SHOW_CATEGORY_FILTERS && categories.length > 1 && (
          <div className="flex flex-wrap gap-2">
            <TacticalButton
              variant={selectedCategory === 'ALL' ? 'primary' : 'secondary'}
              onClick={() => setSelectedCategory('ALL')}
            >
              All
            </TacticalButton>
            {categories.map((cat) => (
              <TacticalButton
                key={cat}
                variant={selectedCategory === cat ? 'primary' : 'secondary'}
                onClick={() => setSelectedCategory(cat)}
              >
                {cat}
              </TacticalButton>
            ))}
          </div>
        )}
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        {filteredSites.map((site) => (
          <ChamferCard
            key={site.id}
            title={site.name}
            accent="cyan"
            rightSlot={
              site.tags.length > 0 ? (
                <div className="flex flex-wrap items-center gap-1.5">
                  {site.tags.map((tag) => (
                    <StatusBadge key={tag} label={tag} tone="amber" />
                  ))}
                </div>
              ) : undefined
            }
          >
            <div className="flex h-full flex-col justify-between gap-4">
              <p className="text-sm text-slate-300">{site.description}</p>

              <div>
                <a
                  href={site.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-block"
                >
                  <TacticalButton variant="primary">
                    Visit {site.name}
                    <ExternalLink className="h-3.5 w-3.5" />
                  </TacticalButton>
                </a>
              </div>
            </div>
          </ChamferCard>
        ))}
      </div>
    </div>
  );
}
