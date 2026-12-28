import { useMemo, useState } from 'react';
import { ExternalLink, Globe } from 'lucide-react';
import { ChamferCard } from '../../components/ChamferCard';
import { StatusBadge } from '../../components/StatusBadge';
import { TacticalButton } from '../../components/TacticalButton';
import {
  getUniqueSiteCategories,
  RECOMMENDED_SITES,
} from '../../core/links/recommendedSites';

export function RecommendedSitesPage() {
  const [selectedCategory, setSelectedCategory] = useState<string>('ALL');
  const categories = useMemo(() => getUniqueSiteCategories(), []);

  const filteredSites = useMemo(() => {
    if (selectedCategory === 'ALL') return RECOMMENDED_SITES;
    return RECOMMENDED_SITES.filter((site) => site.category === selectedCategory);
  }, [selectedCategory]);

  return (
    <div className="space-y-6">
      <ChamferCard
        title="Recommended Sites"
        rightSlot={
          <div className="flex items-center gap-2">
            <Globe className="h-4 w-4 text-[#7CC4E4]" />
            <StatusBadge label={`${RECOMMENDED_SITES.length} Sites`} tone="cyan" />
          </div>
        }
      >
        <div className="space-y-4">
          <p className="text-sm text-slate-300">
            Curated external Arknights tools, minigames, and community resources.
          </p>

          {categories.length > 1 && (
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
      </ChamferCard>

      <div className="grid gap-4 md:grid-cols-2">
        {filteredSites.map((site) => (
          <ChamferCard
            key={site.id}
            title={site.name}
            accent="cyan"
            rightSlot={<StatusBadge label={site.category} tone="amber" />}
          >
            <div className="flex h-full flex-col justify-between gap-4">
              <div className="space-y-2.5">
                <p className="text-sm text-slate-300">{site.description}</p>
                {site.tags.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {site.tags.map((tag) => (
                      <StatusBadge key={tag} label={tag} tone="slate" />
                    ))}
                  </div>
                )}
              </div>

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
