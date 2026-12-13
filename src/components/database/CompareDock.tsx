import { GitCompareArrows, Trash2, X } from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';
import type { SteelGrade } from '../../types/steel';

interface CompareDockProps {
  steels: SteelGrade[];
  onRemove: (id: string) => void;
  onClear: () => void;
  onOpenModal: () => void;
}

export function CompareDock({ steels, onRemove, onClear, onOpenModal }: CompareDockProps) {
  const { t } = useLanguage();

  if (steels.length === 0) return null;

  const canCompare = steels.length >= 2;

  return (
    <div className="fixed right-4 bottom-4 left-4 z-40 mx-auto max-w-3xl">
      <div className="flex flex-col gap-3 rounded-2xl border border-slate-300/90 bg-white/95 p-3.5 shadow-2xl backdrop-blur-md sm:flex-row sm:items-center sm:justify-between dark:border-slate-700/90 dark:bg-slate-900/95">
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1.5 pr-1 text-xs font-semibold text-slate-800 dark:text-slate-100">
            <GitCompareArrows className="h-4 w-4 text-orange-500" />
            <span>{t.compare.dockTitle}</span>
            <span className="font-mono text-[11px] text-slate-400">({steels.length}/3)</span>
          </div>

          {steels.map((s) => (
            <span
              key={s.id}
              className="inline-flex items-center gap-1.5 rounded-lg border border-orange-500/35 bg-orange-500/10 px-2.5 py-1 font-mono text-xs font-semibold text-orange-700 dark:text-orange-300"
            >
              {s.primaryName}
              <button
                type="button"
                onClick={() => onRemove(s.id)}
                aria-label={`${t.compare.remove} ${s.primaryName}`}
                className="rounded p-0.5 hover:bg-orange-500/20"
              >
                <X className="h-3 w-3" />
              </button>
            </span>
          ))}

          {!canCompare && (
            <span className="text-[11px] text-slate-500 dark:text-slate-400">
              {t.compare.dockHint}
            </span>
          )}
        </div>

        <div className="flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={onClear}
            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-600 transition-colors hover:border-slate-300 hover:text-slate-900 dark:border-slate-700 dark:text-slate-400 dark:hover:border-slate-600 dark:hover:text-slate-200"
          >
            <Trash2 className="h-3.5 w-3.5" />
            <span>{t.compare.clearAll}</span>
          </button>

          <button
            type="button"
            disabled={!canCompare}
            onClick={onOpenModal}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-all ${
              canCompare
                ? 'bg-orange-500 text-white shadow-sm hover:bg-orange-600'
                : 'cursor-not-allowed bg-slate-200 text-slate-400 dark:bg-slate-800 dark:text-slate-600'
            }`}
          >
            <GitCompareArrows className="h-3.5 w-3.5" />
            <span>{t.compare.compareNow}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
