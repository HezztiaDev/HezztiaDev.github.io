import { useMemo, useState } from 'react';
import { Bot, Clock, Filter, RotateCcw, Search, Sparkles, Tag } from 'lucide-react';
import { useCompanion } from '../../../app/CompanionContext';
import { ChamferCard } from '../../../components/ChamferCard';
import { OperatorPortrait } from '../../../components/OperatorPortrait';
import { StatusBadge } from '../../../components/StatusBadge';
import { TacticalButton } from '../../../components/TacticalButton';
import {
  analyzeSelectedTags,
  getGuaranteedFourStarCombos,
  getOneStarRobotGuides,
  MAX_SELECTED_TAGS,
  RECRUITMENT_POOL,
  TAG_GROUPS,
} from '../../../core/recruitment/recruitmentEngine';
import { ComboResultCard } from './ComboResultCard';

type RecruitmentTab = 'calculator' | 'four-star' | 'one-star';

export function RecruitmentSelectorPage() {
  const { ownedSet } = useCompanion();
  const [activeTab, setActiveTab] = useState<RecruitmentTab>('calculator');
  const [selectedTags, setSelectedTags] = useState<string[]>([]);
  const [rareOnly, setRareOnly] = useState(false);
  const [fourStarSearch, setFourStarSearch] = useState('');

  const comboResults = useMemo(() => analyzeSelectedTags(selectedTags), [selectedTags]);
  const visibleComboResults = useMemo(() => {
    if (!rareOnly) return comboResults;
    return comboResults.filter((c) => c.guaranteedRarity >= 4 || c.guaranteedRarity === 1);
  }, [comboResults, rareOnly]);

  const allFourStarCombos = useMemo(() => getGuaranteedFourStarCombos(), []);
  const filteredFourStarCombos = useMemo(() => {
    const q = fourStarSearch.trim().toLowerCase();
    if (!q) return allFourStarCombos;
    return allFourStarCombos.filter(
      (combo) =>
        combo.tags.some((t) => t.toLowerCase().includes(q)) ||
        combo.matchingOperators.some((op) => op.name.toLowerCase().includes(q)),
    );
  }, [allFourStarCombos, fourStarSearch]);

  const singleFourStarCombos = useMemo(
    () => filteredFourStarCombos.filter((c) => c.tags.length === 1),
    [filteredFourStarCombos],
  );
  const multiFourStarCombos = useMemo(
    () => filteredFourStarCombos.filter((c) => c.tags.length > 1),
    [filteredFourStarCombos],
  );

  const oneStarGuides = useMemo(() => getOneStarRobotGuides(), []);

  const isMaxReached = selectedTags.length >= MAX_SELECTED_TAGS;

  function toggleTag(tag: string) {
    setSelectedTags((prev) => {
      if (prev.includes(tag)) {
        return prev.filter((t) => t !== tag);
      }
      if (prev.length >= MAX_SELECTED_TAGS) {
        return prev;
      }
      return [...prev, tag];
    });
  }

  return (
    <div className="space-y-6">
      {/* Header & Mode Navigation Tabs */}
      <ChamferCard
        title="Recruitment Selector"
        subtitle={`Public Recruitment Tag Calculator (${RECRUITMENT_POOL.length} Recruitable Operators)`}
        rightSlot={
          <div className="flex flex-wrap items-center gap-2">
            <TacticalButton
              variant={activeTab === 'calculator' ? 'primary' : 'secondary'}
              onClick={() => setActiveTab('calculator')}
            >
              <Tag className="h-3.5 w-3.5" />
              Tag Calculator
            </TacticalButton>
            <TacticalButton
              variant={activeTab === 'four-star' ? 'primary' : 'secondary'}
              onClick={() => setActiveTab('four-star')}
            >
              <Sparkles className="h-3.5 w-3.5" />
              4★+ Combos
            </TacticalButton>
            <TacticalButton
              variant={activeTab === 'one-star' ? 'primary' : 'secondary'}
              onClick={() => setActiveTab('one-star')}
            >
              <Bot className="h-3.5 w-3.5" />
              1★ Robots
            </TacticalButton>
          </div>
        }
      >
        <p className="text-xs text-slate-300">
          Select up to <span className="font-bold text-white">{MAX_SELECTED_TAGS}</span> recruitment tags
          from your in-game HR screen, or browse guaranteed{' '}
          <span className="font-bold text-purple-300">4★+</span> and{' '}
          <span className="font-bold text-cyan-300">1★ Robot</span> tag combinations.
        </p>
      </ChamferCard>

      {/* TAB 1: Tag Calculator */}
      {activeTab === 'calculator' && (
        <div className="space-y-6">
          <ChamferCard
            title="Select Recruitment Tags"
            subtitle={`Selected: ${selectedTags.length} / ${MAX_SELECTED_TAGS} tags`}
            rightSlot={
              <div className="flex items-center gap-2">
                <StatusBadge
                  label={`${selectedTags.length} / ${MAX_SELECTED_TAGS}`}
                  tone={isMaxReached ? 'amber' : 'cyan'}
                />
                <TacticalButton
                  variant="secondary"
                  disabled={selectedTags.length === 0}
                  onClick={() => setSelectedTags([])}
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Clear
                </TacticalButton>
              </div>
            }
          >
            <div className="space-y-4">
              {TAG_GROUPS.map((group) => (
                <div key={group.category} className="space-y-2">
                  <p className="font-mono text-[10px] font-bold uppercase tracking-widest text-slate-400">
                    {group.category}
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {group.tags.map((tag) => {
                      const isSelected = selectedTags.includes(tag);
                      const isDisabled = isMaxReached && !isSelected;

                      return (
                        <button
                          key={tag}
                          type="button"
                          disabled={isDisabled}
                          aria-pressed={isSelected}
                          onClick={() => toggleTag(tag)}
                          className={`min-h-[38px] cursor-pointer border px-3 py-1.5 font-display text-xs font-bold uppercase tracking-wider transition-colors disabled:cursor-not-allowed disabled:opacity-35 ${
                            isSelected
                              ? 'border-[#38BDF8] bg-[#0098DC] text-white shadow-sm'
                              : 'border-white/15 bg-[#22252B] text-slate-200 hover:border-white/35 hover:bg-[#2C3038]'
                          }`}
                        >
                          {tag}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          </ChamferCard>

          <ChamferCard
            title="Matching Combinations & Operators"
            subtitle={
              selectedTags.length === 0
                ? 'Select at least 1 tag above to compute matching operators'
                : `Showing ${visibleComboResults.length} valid tag combinations`
            }
            rightSlot={
              <TacticalButton
                variant={rareOnly ? 'primary' : 'secondary'}
                onClick={() => setRareOnly((prev) => !prev)}
              >
                <Filter className="h-3.5 w-3.5" />
                {rareOnly ? '4★+ & 1★ Only' : 'All Combos'}
              </TacticalButton>
            }
          >
            {selectedTags.length === 0 ? (
              <div className="border border-dashed border-white/15 bg-[#161920]/60 p-8 text-center">
                <p className="font-mono text-xs uppercase tracking-wider text-slate-400">
                  No tags selected. Pick up to {MAX_SELECTED_TAGS} tags to see guaranteed outcomes.
                </p>
              </div>
            ) : visibleComboResults.length === 0 ? (
              <div className="border border-dashed border-white/15 bg-[#161920]/60 p-8 text-center">
                <p className="font-mono text-xs uppercase tracking-wider text-slate-400">
                  No matching combinations found for the current filter.
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {visibleComboResults.map((combo) => (
                  <ComboResultCard
                    key={combo.tags.join('+')}
                    combo={combo}
                    ownedSet={ownedSet}
                  />
                ))}
              </div>
            )}
          </ChamferCard>
        </div>
      )}

      {/* TAB 2: Guaranteed 4★+ Tags & Combinations */}
      {activeTab === 'four-star' && (
        <div className="space-y-6">
          <ChamferCard
            title="Guaranteed 4★+ Tags & Combinations"
            subtitle="Set recruitment timer to 9:00 so 1★ and 2★ operators are excluded"
            accent="cyan"
            rightSlot={
              <div className="relative w-full sm:w-64">
                <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                <input
                  type="search"
                  value={fourStarSearch}
                  onChange={(e) => setFourStarSearch(e.target.value)}
                  placeholder="Filter tag or operator..."
                  aria-label="Filter 4-star combinations"
                  className="w-full border border-white/15 bg-[#14161B] py-2 pr-3 pl-8 text-xs text-white placeholder:text-slate-500 focus:border-[#0098DC] focus:outline-none"
                />
              </div>
            }
          >
            <div className="space-y-6">
              <div>
                <h3 className="mb-3 font-display text-sm font-extrabold uppercase tracking-wider text-cyan-300">
                  Single Tags (Guaranteed 4★+ at 9:00) — {singleFourStarCombos.length}
                </h3>
                {singleFourStarCombos.length === 0 ? (
                  <p className="text-xs text-slate-400">No single tags match your filter.</p>
                ) : (
                  <div className="space-y-3">
                    {singleFourStarCombos.map((combo) => (
                      <ComboResultCard
                        key={combo.tags.join('+')}
                        combo={combo}
                        ownedSet={ownedSet}
                      />
                    ))}
                  </div>
                )}
              </div>

              <div>
                <h3 className="mb-3 font-display text-sm font-extrabold uppercase tracking-wider text-amber-300">
                  Tag Combinations (Guaranteed 4★+ / 5★ at 9:00) — {multiFourStarCombos.length}
                </h3>
                {multiFourStarCombos.length === 0 ? (
                  <p className="text-xs text-slate-400">No tag combinations match your filter.</p>
                ) : (
                  <div className="space-y-3">
                    {multiFourStarCombos.map((combo) => (
                      <ComboResultCard
                        key={combo.tags.join('+')}
                        combo={combo}
                        ownedSet={ownedSet}
                      />
                    ))}
                  </div>
                )}
              </div>
            </div>
          </ChamferCard>
        </div>
      )}

      {/* TAB 3: 1★ Robot Guide */}
      {activeTab === 'one-star' && (
        <div className="space-y-6">
          <ChamferCard
            title="1★ Robot Recruitment Guide"
            subtitle="All 8 recruitable 1★ Robots and their exact tag combinations"
            accent="cyan"
            rightSlot={<StatusBadge label="TIMER: 3:50" tone="cyan" />}
          >
            <div className="mb-5 border border-[#22D3EE]/30 bg-[#22D3EE]/10 p-3 text-xs text-cyan-100">
              <div className="flex items-start gap-2">
                <Clock className="mt-0.5 h-4 w-4 shrink-0 text-[#22D3EE]" />
                <p>
                  <strong className="uppercase">Important Timer Rule:</strong> Always set the
                  recruitment timer to <strong>3:50</strong> (3 hours 50 minutes) when aiming for
                  1★ Robots. Setting 7:40–9:00 excludes 1★ operators completely, while 3:50
                  minimizes tag drops and keeps 1★ in the pool.
                </p>
              </div>
            </div>

            <div className="grid gap-4 md:grid-cols-2">
              {oneStarGuides.map(({ operator, tags, guaranteedCombos, nonRobotCombos }) => {
                const isOwned = ownedSet.has(operator.id);
                return (
                  <div
                    key={operator.id}
                    className="flex flex-col gap-3 border border-white/15 border-l-4 border-l-[#22D3EE] bg-[#181B22]/95 p-4"
                  >
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <div className="h-12 w-12 shrink-0 overflow-hidden border border-white/15 bg-[#111318]">
                          <OperatorPortrait operatorId={operator.id} operatorName={operator.name} />
                        </div>
                        <div>
                          <h3 className="font-display text-base font-extrabold text-white">
                            {operator.name}
                          </h3>
                          <p className="font-mono text-[11px] text-cyan-300">
                            1★ {operator.profession} · {operator.branch}
                          </p>
                        </div>
                      </div>
                      <StatusBadge
                        label={isOwned ? 'OWNED' : 'MISSING'}
                        tone={isOwned ? 'cyan' : 'slate'}
                      />
                    </div>

                    <div className="flex flex-wrap gap-1.5">
                      {tags.map((t) => (
                        <span
                          key={t}
                          className="border border-white/15 bg-[#22252B] px-2 py-0.5 font-mono text-[10px] font-bold uppercase text-slate-200"
                        >
                          {t}
                        </span>
                      ))}
                    </div>

                    <div className="space-y-1.5">
                      <p className="font-mono text-[10px] font-bold uppercase tracking-wider text-cyan-300">
                        Guaranteed 1★ Combos (with Robot tag @ 3:50)
                      </p>
                      <div className="flex flex-wrap gap-1.5">
                        {guaranteedCombos.slice(0, 6).map((c) => (
                          <span
                            key={c.tags.join('+')}
                            className="border border-[#22D3EE]/35 bg-[#22D3EE]/10 px-2 py-1 font-mono text-[10px] text-cyan-100"
                          >
                            {c.tags.join(' + ')} ({c.matchingOperators.length})
                          </span>
                        ))}
                      </div>
                    </div>

                    {nonRobotCombos.length > 0 && (
                      <div className="space-y-1.5">
                        <p className="font-mono text-[10px] font-bold uppercase tracking-wider text-slate-400">
                          Non-Robot Combos (3:50 chance)
                        </p>
                        <div className="flex flex-wrap gap-1.5">
                          {nonRobotCombos.slice(0, 4).map((c) => (
                            <span
                              key={c.tags.join('+')}
                              className="border border-white/10 bg-[#22252B] px-2 py-1 font-mono text-[10px] text-slate-300"
                            >
                              {c.tags.join(' + ')} ({c.matchingOperators.length} ops)
                            </span>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </ChamferCard>
        </div>
      )}
    </div>
  );
}
