import { Search, X } from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';
import type { SteelCategory, SteelGrade } from '../../types/steel';

const CATEGORY_ORDER: SteelCategory[] = [
  'carbon_structural',
  'alloy_structural',
  'carburizing',
  'spring_steel',
  'tool_steel',
  'bearing_steel',
  'special_steel',
];

interface SearchFilterBarProps {
  query: string;
  onQueryChange: (value: string) => void;
  selectedCategory: SteelCategory | 'all';
  onCategoryChange: (cat: SteelCategory | 'all') => void;
  allSteels: SteelGrade[];
  filteredCount: number;
}

export function SearchFilterBar({
  query,
  onQueryChange,
  selectedCategory,
  onCategoryChange,
  allSteels,
  filteredCount,
}: SearchFilterBarProps) {
  const { t } = useLanguage();

  const countByCategory = (cat: SteelCategory) =>
    allSteels.filter((s) => s.category === cat).length;

  return (
    <div className="space-y-3 rounded-xl border border-slate-200/90 bg-white p-4 shadow-xs dark:border-slate-800/90 dark:bg-slate-900/70">
      {/* Search Input Row */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={query}
            onChange={(e) => onQueryChange(e.target.value)}
            placeholder={t.search.placeholder}
            className="w-full rounded-lg border border-slate-200 bg-slate-50 py-2.5 pr-10 pl-10 text-sm text-slate-900 placeholder:text-slate-400 transition-colors focus:border-orange-500 focus:bg-white focus:ring-2 focus:ring-orange-500/20 focus:outline-none dark:border-slate-800 dark:bg-slate-950/90 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-orange-500 dark:focus:bg-slate-950"
          />
          {query && (
            <button
              type="button"
              onClick={() => onQueryChange('')}
              aria-label={t.search.clear}
              className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded p-1 text-slate-400 hover:bg-slate-200/70 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>

        <div className="flex items-center justify-end gap-1.5 font-mono text-xs text-slate-500 dark:text-slate-400">
          <span className="rounded border border-slate-200 bg-slate-100 px-2 py-1 font-semibold text-slate-800 tabular-nums dark:border-slate-800 dark:bg-slate-950 dark:text-slate-200">
            {filteredCount} / {allSteels.length}
          </span>
          <span className="font-sans">{t.search.resultsCount}</span>
        </div>
      </div>

      {/* Category Filter Pills — smooth horizontal scroll on small screens, crisp wrap on desktop */}
      <div className="-mx-1 flex items-center gap-1.5 overflow-x-auto px-1 pb-1 sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0 sm:pb-0">
        <button
          type="button"
          onClick={() => onCategoryChange('all')}
          className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium whitespace-nowrap transition-all ${
            selectedCategory === 'all'
              ? 'border-orange-500 bg-orange-500 text-white shadow-xs'
              : 'border-slate-200 bg-slate-50 text-slate-600 hover:border-slate-300 hover:text-slate-900 dark:border-slate-800 dark:bg-slate-950/70 dark:text-slate-400 dark:hover:border-slate-700 dark:hover:text-slate-200'
          }`}
        >
          <span>{t.search.allCategories}</span>
          <span
            className={`font-mono text-[10px] ${
              selectedCategory === 'all' ? 'text-orange-100' : 'text-slate-400 dark:text-slate-500'
            }`}
          >
            {allSteels.length}
          </span>
        </button>

        {CATEGORY_ORDER.map((cat) => {
          const active = selectedCategory === cat;
          return (
            <button
              key={cat}
              type="button"
              onClick={() => onCategoryChange(cat)}
              className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium whitespace-nowrap transition-all ${
                active
                  ? 'border-orange-500 bg-orange-500 text-white shadow-xs'
                  : 'border-slate-200 bg-slate-50 text-slate-600 hover:border-slate-300 hover:text-slate-900 dark:border-slate-800 dark:bg-slate-950/70 dark:text-slate-400 dark:hover:border-slate-700 dark:hover:text-slate-200'
              }`}
            >
              <span>{t.categories[cat]}</span>
              <span
                className={`font-mono text-[10px] ${
                  active ? 'text-orange-100' : 'text-slate-400 dark:text-slate-500'
                }`}
              >
                {countByCategory(cat)}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
