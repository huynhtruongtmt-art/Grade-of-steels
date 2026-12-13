import { RotateCcw, SearchX } from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useLanguage } from '../../context/LanguageContext';
import type { SteelCategory, SteelGrade } from '../../types/steel';
import { getAvailableCycleModes, type CycleMode } from '../../utils/cycleChartBuilder';
import type { AppliedHeatingPlan } from '../../utils/heatingCalculator';
import { filterSteels } from '../../utils/steelSearch';
import { findSteelByHash, getSteelHashSlug } from '../../utils/urlHash';
import { CompareDock } from './CompareDock';
import { CompareModal } from './CompareModal';
import { ProcessSheetConfiguratorModal } from './ProcessSheetConfiguratorModal';
import { ProcessSheetPrintView } from './ProcessSheetPrintView';
import { SearchFilterBar } from './SearchFilterBar';
import { SteelDetailBento } from './SteelDetailBento';
import { SteelListSidebar } from './SteelListSidebar';

interface SteelDatabaseViewProps {
  steels: SteelGrade[];
  onActiveSteelChange?: (steelId: string | null) => void;
  onOpenHeatingCalc: (steelId: string) => void;
  appliedHeatingPlans: Record<string, AppliedHeatingPlan>;
  onSaveHeatingPlan: (plan: AppliedHeatingPlan) => void;
  previewSheetRequest: { steelId: string; nonce: number } | null;
}

export function SteelDatabaseView({
  steels,
  onActiveSteelChange,
  onOpenHeatingCalc,
  appliedHeatingPlans,
  onSaveHeatingPlan,
  previewSheetRequest,
}: SteelDatabaseViewProps) {
  const { t } = useLanguage();
  const [query, setQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<SteelCategory | 'all'>('all');
  const [selectedId, setSelectedId] = useState<string | null>(() => {
    if (typeof window !== 'undefined' && window.location.hash) {
      const matched = findSteelByHash(steels, window.location.hash);
      if (matched) return matched.id;
    }
    return steels[0]?.id ?? null;
  });
  const [compareIds, setCompareIds] = useState<string[]>([]);
  const [compareModalOpen, setCompareModalOpen] = useState(false);
  const [printPreviewOpen, setPrintPreviewOpen] = useState(false);
  const [startSheetInPreview, setStartSheetInPreview] = useState(false);
  const [selectedRegimesBySteel, setSelectedRegimesBySteel] = useState<Record<string, string>>({});
  const [cycleMode, setCycleMode] = useState<CycleMode>('quench_temper');
  const detailSectionRef = useRef<HTMLElement | null>(null);
  const isHashNavigatingRef = useRef(false);

  const filteredSteels = useMemo(
    () => filterSteels(steels, query, selectedCategory),
    [steels, query, selectedCategory]
  );

  // Synchronize selectedId only when filteredSteels changes:
  // - Empty results -> clear selection so the right panel renders Empty State
  // - Non-empty results -> preserve current selection if still in filteredSteels, otherwise select first
  useEffect(() => {
    if (filteredSteels.length === 0) {
      setSelectedId(null);
      return;
    }
    setSelectedId((current) =>
      current && filteredSteels.some((s) => s.id === current)
        ? current
        : filteredSteels[0].id
    );
  }, [filteredSteels]);

  const activeSteel = useMemo(
    () =>
      selectedId
        ? (filteredSteels.find((s) => s.id === selectedId) ?? null)
        : null,
    [filteredSteels, selectedId]
  );

  // Inform parent (for Tools Modal default steel) & align cycleMode with newly selected steel
  useEffect(() => {
    onActiveSteelChange?.(activeSteel?.id ?? null);
    if (activeSteel) {
      const modes = getAvailableCycleModes(activeSteel);
      setCycleMode(modes[0]);
    }
  }, [activeSteel, onActiveSteelChange]);

  const effectiveCycleMode: CycleMode = useMemo(() => {
    if (!activeSteel) return 'quench_temper';
    const modes = getAvailableCycleModes(activeSteel);
    return modes.includes(cycleMode) ? cycleMode : modes[0];
  }, [activeSteel, cycleMode]);

  const handleExportPdf = useCallback(() => {
    setStartSheetInPreview(false);
    setPrintPreviewOpen(true);
  }, []);

  const handleSelectedRegimeChange = useCallback((steelId: string, regimeId: string) => {
    setSelectedRegimesBySteel((prev) => ({ ...prev, [steelId]: regimeId }));
  }, []);

  // Handle "Apply & Preview A4" navigation request from Heating Calculator
  useEffect(() => {
    if (!previewSheetRequest) return;
    const { steelId } = previewSheetRequest;
    if (!steels.some((s) => s.id === steelId)) return;

    if (!filterSteels(steels, query, selectedCategory).some((s) => s.id === steelId)) {
      setQuery('');
      setSelectedCategory('all');
    }
    setSelectedId(steelId);
    setStartSheetInPreview(true);
    setPrintPreviewOpen(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [previewSheetRequest, steels]);

  // Sync activeSteel -> window.location.hash (supports deep linking + Back/Forward history)
  useEffect(() => {
    if (!activeSteel || typeof window === 'undefined') return;
    if (isHashNavigatingRef.current) {
      isHashNavigatingRef.current = false;
      return;
    }
    const desiredHash = `#${encodeURIComponent(getSteelHashSlug(activeSteel))}`;
    if (window.location.hash.toLowerCase() !== desiredHash.toLowerCase()) {
      const hadHash = Boolean(window.location.hash);
      if (hadHash) {
        window.history.pushState(null, '', desiredHash);
      } else {
        window.history.replaceState(null, '', desiredHash);
      }
    }
  }, [activeSteel]);

  // Listen to browser hashchange / Back & Forward navigation
  useEffect(() => {
    const handleHashChange = () => {
      const matched = findSteelByHash(steels, window.location.hash);
      const target = matched ?? steels[0] ?? null;
      if (!target) return;

      isHashNavigatingRef.current = true;
      // If current search/category hides the target hash steel, reset filters so it becomes visible
      if (!filterSteels(steels, query, selectedCategory).some((s) => s.id === target.id)) {
        setQuery('');
        setSelectedCategory('all');
      }
      setSelectedId(target.id);
    };

    window.addEventListener('hashchange', handleHashChange);
    window.addEventListener('popstate', handleHashChange);
    return () => {
      window.removeEventListener('hashchange', handleHashChange);
      window.removeEventListener('popstate', handleHashChange);
    };
  }, [steels, query, selectedCategory]);

  const comparedSteels = useMemo(
    () =>
      compareIds
        .map((id) => steels.find((s) => s.id === id))
        .filter((s): s is SteelGrade => Boolean(s)),
    [compareIds, steels]
  );

  const handleSelectSteel = useCallback((id: string) => {
    setSelectedId(id);
    if (typeof window !== 'undefined' && window.matchMedia('(max-width: 1023px)').matches) {
      window.requestAnimationFrame(() => {
        detailSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      });
    }
  }, []);

  const handleResetFilters = useCallback(() => {
    setQuery('');
    setSelectedCategory('all');
  }, []);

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
    <>
      <div className={`mx-auto max-w-[1440px] px-4 py-5 sm:px-6 print:hidden ${compareIds.length > 0 ? 'pb-24' : ''}`}>
        {/* Search & Category Pills */}
        <SearchFilterBar
          query={query}
          onQueryChange={setQuery}
          selectedCategory={selectedCategory}
          onCategoryChange={setSelectedCategory}
          allSteels={steels}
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
                onSelect={handleSelectSteel}
                compareIds={compareIds}
                onToggleCompare={handleToggleCompare}
              />
            </div>
          </aside>

          {/* Right Bento Grid Detail */}
          <main ref={detailSectionRef} className="scroll-mt-20 lg:col-span-8 xl:col-span-9">
            {activeSteel ? (
              <SteelDetailBento
                steel={activeSteel}
                cycleMode={effectiveCycleMode}
                onCycleModeChange={setCycleMode}
                isComparing={compareIds.includes(activeSteel.id)}
                compareLimitReached={compareIds.length >= 3}
                onToggleCompare={handleToggleCompare}
                onOpenHeatingCalc={onOpenHeatingCalc}
                onExportPdf={handleExportPdf}
              />
            ) : (
              <div className="bg-eng-grid flex min-h-[360px] flex-col items-center justify-center rounded-xl border border-dashed border-slate-300 bg-white/80 p-8 text-center dark:border-slate-800 dark:bg-slate-900/60">
                <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-xl border border-orange-500/30 bg-orange-500/10 text-orange-500">
                  <SearchX className="h-6 w-6" />
                </div>
                <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                  {t.search.noResultsTitle}
                </h3>
                <p className="mt-1.5 max-w-md text-xs leading-relaxed text-slate-500 sm:text-sm dark:text-slate-400">
                  {t.search.noResultsHint}
                </p>
                <button
                  type="button"
                  onClick={handleResetFilters}
                  className="mt-5 inline-flex items-center gap-2 rounded-lg bg-orange-500 px-4 py-2 text-xs font-semibold text-white shadow-sm transition-colors hover:bg-orange-600"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  <span>{t.search.resetFilters}</span>
                </button>
              </div>
            )}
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

        {/* 4-Input Configurator & Single-Regime A4 Process Sheet Preview Modal */}
        {activeSteel ? (
          <ProcessSheetConfiguratorModal
            steels={steels}
            initialSteel={activeSteel}
            appliedHeatingPlans={appliedHeatingPlans}
            onSaveHeatingPlan={onSaveHeatingPlan}
            onSelectSteel={handleSelectSteel}
            onSelectedRegimeChange={handleSelectedRegimeChange}
            startInPreview={startSheetInPreview}
            isOpen={printPreviewOpen}
            onClose={() => setPrintPreviewOpen(false)}
          />
        ) : null}
      </div>

      {/* Dedicated A4 Portrait Print Layout (rendered only during Print / Save as PDF) */}
      {activeSteel ? (
        <ProcessSheetPrintView
          steel={activeSteel}
          selectedRegime={
            activeSteel.regimes.find(
              (r) =>
                r.id ===
                (selectedRegimesBySteel[activeSteel.id] ??
                  appliedHeatingPlans[activeSteel.id]?.regimeId)
            ) ?? activeSteel.regimes[0]
          }
          appliedHeatingPlan={appliedHeatingPlans[activeSteel.id] ?? null}
        />
      ) : null}
    </>
  );
}
