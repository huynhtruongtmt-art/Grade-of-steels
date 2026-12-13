import { useEffect, useMemo, useState } from 'react';
import rawSteels from '../../data/steels.json';
import type { SteelCategory, SteelGrade } from '../../types/steel';
import { filterSteels } from '../../utils/steelSearch';
import { CompareDock } from './CompareDock';
import { CompareModal } from './CompareModal';
import { SearchFilterBar } from './SearchFilterBar';
import { SteelDetailBento } from './SteelDetailBento';
import { SteelListSidebar } from './SteelListSidebar';

const ALL_STEELS = rawSteels as SteelGrade[];

export function SteelDatabaseView() {
  const [query, setQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<SteelCategory | 'all'>('all');
  const [selectedId, setSelectedId] = useState<string>(ALL_STEELS[0]?.id ?? '');
  const [compareIds, setCompareIds] = useState<string[]>([]);
  const [compareModalOpen, setCompareModalOpen] = useState(false);

  const filteredSteels = useMemo(
    () => filterSteels(ALL_STEELS, query, selectedCategory),
    [query, selectedCategory]
  );

  // Keep active selection aligned with visible filtered results (and jump to top match on search)
  useEffect(() => {
    if (filteredSteels.length === 0) return;
    if (query.trim().length > 0) {
      setSelectedId(filteredSteels[0].id);
    } else if (!filteredSteels.some((s) => s.id === selectedId)) {
      setSelectedId(filteredSteels[0].id);
    }
  }, [filteredSteels, query, selectedId]);

  const activeSteel = useMemo(
    () =>
      filteredSteels.find((s) => s.id === selectedId) ??
      ALL_STEELS.find((s) => s.id === selectedId) ??
      ALL_STEELS[0],
    [filteredSteels, selectedId]
  );

  const comparedSteels = useMemo(
    () =>
      compareIds
        .map((id) => ALL_STEELS.find((s) => s.id === id))
        .filter((s): s is SteelGrade => Boolean(s)),
    [compareIds]
  );

  const handleToggleCompare = (id: string) => {
    setCompareIds((prev) => {
      if (prev.includes(id)) {
        const next = prev.filter((item) => item !== id);
        if (next.length < 2) setCompareModalOpen(false);
        return next;
      }
      if (prev.length >= 3) return prev;
      return [...prev, id];
    });
  };

  const handleRemoveCompare = (id: string) => {
    setCompareIds((prev) => {
      const next = prev.filter((item) => item !== id);
      if (next.length < 2) setCompareModalOpen(false);
      return next;
    });
  };

  const handleClearCompare = () => {
    setCompareIds([]);
    setCompareModalOpen(false);
  };

  return (
    <div className={`mx-auto max-w-[1440px] px-4 py-5 sm:px-6 ${compareIds.length > 0 ? 'pb-24' : ''}`}>
      {/* Search & Category Pills */}
      <SearchFilterBar
        query={query}
        onQueryChange={setQuery}
        selectedCategory={selectedCategory}
        onCategoryChange={setSelectedCategory}
        allSteels={ALL_STEELS}
        filteredCount={filteredSteels.length}
      />

      {/* Master-Detail Split */}
      <div className="mt-5 grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Left List — bounded scroll on mobile & smooth sticky viewport scroll on desktop for 50+ grades */}
        <aside className="lg:col-span-4 xl:col-span-3">
          <div className="max-h-[340px] overflow-y-auto overscroll-contain rounded-xl border border-slate-200/70 bg-slate-100/50 p-2 lg:sticky lg:top-20 lg:max-h-[calc(100vh-6.5rem)] lg:border-0 lg:bg-transparent lg:p-0 lg:pr-1.5 dark:border-slate-800/70 dark:bg-slate-900/40 lg:dark:bg-transparent">
            <SteelListSidebar
              steels={filteredSteels}
              selectedId={activeSteel?.id ?? ''}
              onSelect={setSelectedId}
              compareIds={compareIds}
              onToggleCompare={handleToggleCompare}
            />
          </div>
        </aside>

        {/* Right Bento Grid Detail */}
        <main className="lg:col-span-8 xl:col-span-9">
          {activeSteel ? (
            <SteelDetailBento
              steel={activeSteel}
              isComparing={compareIds.includes(activeSteel.id)}
              compareLimitReached={compareIds.length >= 3}
              onToggleCompare={handleToggleCompare}
            />
          ) : null}
        </main>
      </div>

      {/* Floating Quick Compare Dock */}
      <CompareDock
        steels={comparedSteels}
        onRemove={handleRemoveCompare}
        onClear={handleClearCompare}
        onOpenModal={() => setCompareModalOpen(true)}
      />

      {/* Side-by-side Compare Modal */}
      <CompareModal
        steels={comparedSteels}
        isOpen={compareModalOpen}
        onClose={() => setCompareModalOpen(false)}
        onRemove={handleRemoveCompare}
      />
    </div>
  );
}
