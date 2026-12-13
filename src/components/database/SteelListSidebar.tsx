import { Check, GitCompareArrows, Layers } from 'lucide-react';
import { useEffect, useRef } from 'react';
import { useLanguage } from '../../context/LanguageContext';
import type { SteelGrade } from '../../types/steel';
import { getCarbonSummary } from '../../utils/steelSearch';

interface SteelListSidebarProps {
  steels: SteelGrade[];
  selectedId: string;
  onSelect: (id: string) => void;
  compareIds: string[];
  onToggleCompare: (id: string) => void;
}

export function SteelListSidebar({
  steels,
  selectedId,
  onSelect,
  compareIds,
  onToggleCompare,
}: SteelListSidebarProps) {
  const { lang, t, localize } = useLanguage();
  const activeCardRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    activeCardRef.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }, [selectedId]);

  if (steels.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-300 bg-white/70 p-8 text-center dark:border-slate-800 dark:bg-slate-900/40">
        <Layers className="mb-2 h-8 w-8 text-slate-400 dark:text-slate-600" />
        <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
          {t.search.noResultsTitle}
        </p>
        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
          {t.search.noResultsHint}
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-2">
      {steels.map((steel) => {
        const isSelected = steel.id === selectedId;
        const isComparing = compareIds.includes(steel.id);
        const compareDisabled = !isComparing && compareIds.length >= 3;

        return (
          <div
            key={steel.id}
            ref={isSelected ? activeCardRef : null}
            role="button"
            tabIndex={0}
            onClick={() => onSelect(steel.id)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                onSelect(steel.id);
              }
            }}
            className={`group relative cursor-pointer rounded-xl border p-3 transition-all ${
              isSelected
                ? 'border-orange-500/80 bg-orange-500/[0.06] shadow-[0_0_0_1px_rgba(249,115,22,0.2)] dark:border-orange-500/70 dark:bg-orange-500/[0.08]'
                : 'border-slate-200/90 bg-white hover:border-slate-300 hover:bg-slate-50/70 dark:border-slate-800/90 dark:bg-slate-900/60 dark:hover:border-slate-700 dark:hover:bg-slate-900'
            }`}
          >
            {/* Active left bar */}
            {isSelected && (
              <span className="absolute top-3 bottom-3 left-0 w-1 rounded-r bg-orange-500" />
            )}

            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <div className="flex items-baseline gap-2">
                  <span className="font-mono text-base font-bold tracking-tight text-slate-950 dark:text-white">
                    {steel.primaryName}
                  </span>
                  <span className="truncate font-mono text-xs text-slate-500 dark:text-slate-400">
                    {steel.standards.aisi}
                  </span>
                </div>
                <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                  {t.categories[steel.category]}
                </p>
              </div>

              {/* Compare toggle button */}
              <button
                type="button"
                disabled={compareDisabled}
                title={compareDisabled ? t.list.compareLimitTooltip : t.list.compareAdd}
                onClick={(e) => {
                  e.stopPropagation();
                  onToggleCompare(steel.id);
                }}
                className={`inline-flex shrink-0 items-center gap-1 rounded-md border px-2 py-1 text-[11px] font-medium transition-colors ${
                  isComparing
                    ? 'border-orange-500/50 bg-orange-500/15 text-orange-600 dark:text-orange-400'
                    : compareDisabled
                      ? 'cursor-not-allowed border-slate-200 bg-slate-100 text-slate-400 opacity-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-600'
                      : 'border-slate-200 bg-slate-50 text-slate-600 hover:border-orange-500/40 hover:text-orange-600 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-400 dark:hover:border-orange-500/40 dark:hover:text-orange-400'
                }`}
              >
                {isComparing ? (
                  <Check className="h-3 w-3" />
                ) : (
                  <GitCompareArrows className="h-3 w-3" />
                )}
                <span>{isComparing ? t.list.compareAdded : t.list.compareAdd}</span>
              </button>
            </div>

            {/* Bottom telemetry strip */}
            <div className="mt-2.5 flex items-center justify-between border-t border-slate-100 pt-2 font-mono text-[11px] text-slate-500 dark:border-slate-800/80 dark:text-slate-400">
              <span>
                C: <strong className="font-semibold text-slate-700 dark:text-slate-200">{getCarbonSummary(steel)}</strong>
              </span>
              <span>
                {steel.criticalTemperatures.ac1 !== null ? (
                  <>
                    Ac1 <strong className="font-semibold text-orange-600 dark:text-orange-400">{steel.criticalTemperatures.ac1}°C</strong>
                  </>
                ) : (
                  <strong className="font-semibold text-sky-600 dark:text-sky-400">
                    {lang === 'vi' ? 'Austenit' : 'Austenitic'}
                  </strong>
                )}
              </span>
              <span className="truncate max-w-[110px] text-right">
                {(() => {
                  const hrcText = localize(steel.mechanicalProperties.quenchedTemperedHRC);
                  if (hrcText.startsWith('N/A')) return 'N/A';
                  const match = hrcText.match(/\d+(?:[–-]\d+)?\s*HRC/i);
                  return match ? match[0] : hrcText.split('(')[0].trim();
                })()}
              </span>
            </div>
          </div>
        );
      })}
    </div>
  );
}
