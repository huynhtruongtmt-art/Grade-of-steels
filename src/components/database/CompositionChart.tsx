import { FlaskConical } from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';
import type { ChemicalElementRange, ElementSymbol } from '../../types/steel';
import { formatElementRange } from '../../utils/steelSearch';

/**
 * Per-element domain upper bounds (wt.%) so minor elements like C (0.45%)
 * and major elements like Cr (12%) both render with crisp, readable bars.
 */
const ELEMENT_META: Record<
  ElementSymbol,
  { scaleMax: number; barColor: string; badgeColor: string }
> = {
  C: {
    scaleMax: 1.8,
    barColor: 'bg-orange-500',
    badgeColor: 'border-orange-500/40 bg-orange-500/10 text-orange-600 dark:text-orange-400',
  },
  Cr: {
    scaleMax: 14,
    barColor: 'bg-sky-500',
    badgeColor: 'border-sky-500/40 bg-sky-500/10 text-sky-600 dark:text-sky-400',
  },
  Mo: {
    scaleMax: 2.0,
    barColor: 'bg-violet-500',
    badgeColor: 'border-violet-500/40 bg-violet-500/10 text-violet-600 dark:text-violet-400',
  },
  V: {
    scaleMax: 1.5,
    barColor: 'bg-emerald-500',
    badgeColor: 'border-emerald-500/40 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400',
  },
  Ni: {
    scaleMax: 4.5,
    barColor: 'bg-teal-500',
    badgeColor: 'border-teal-500/40 bg-teal-500/10 text-teal-600 dark:text-teal-400',
  },
  Mn: {
    scaleMax: 1.5,
    barColor: 'bg-amber-500',
    badgeColor: 'border-amber-500/40 bg-amber-500/10 text-amber-600 dark:text-amber-400',
  },
  Si: {
    scaleMax: 2.5,
    barColor: 'bg-cyan-500',
    badgeColor: 'border-cyan-500/40 bg-cyan-500/10 text-cyan-600 dark:text-cyan-400',
  },
  W: {
    scaleMax: 3.0,
    barColor: 'bg-indigo-500',
    badgeColor: 'border-indigo-500/40 bg-indigo-500/10 text-indigo-600 dark:text-indigo-400',
  },
  Ti: {
    scaleMax: 0.2,
    barColor: 'bg-lime-500',
    badgeColor: 'border-lime-500/40 bg-lime-500/10 text-lime-700 dark:text-lime-400',
  },
  B: {
    scaleMax: 0.006,
    barColor: 'bg-fuchsia-500',
    badgeColor: 'border-fuchsia-500/40 bg-fuchsia-500/10 text-fuchsia-600 dark:text-fuchsia-400',
  },
  Co: {
    scaleMax: 6.0,
    barColor: 'bg-blue-500',
    badgeColor: 'border-blue-500/40 bg-blue-500/10 text-blue-600 dark:text-blue-400',
  },
  P: {
    scaleMax: 0.06,
    barColor: 'bg-rose-400/80',
    badgeColor: 'border-slate-300 bg-slate-100 text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-400',
  },
  S: {
    scaleMax: 0.06,
    barColor: 'bg-rose-400/80',
    badgeColor: 'border-slate-300 bg-slate-100 text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-400',
  },
};

interface CompositionChartProps {
  composition: ChemicalElementRange[];
}

export function CompositionChart({ composition }: CompositionChartProps) {
  const { t } = useLanguage();

  return (
    <section className="flex h-full flex-col justify-between rounded-xl border border-slate-200/90 bg-white p-4 sm:p-5 dark:border-slate-800/90 dark:bg-slate-900/70">
      <div>
        <div className="mb-4 flex items-start justify-between gap-2">
          <div>
            <h3 className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-slate-100">
              <FlaskConical className="h-4 w-4 text-orange-500" />
              {t.detail.compositionTitle}
            </h3>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              {t.detail.compositionSubtitle}
            </p>
          </div>
          <span className="shrink-0 rounded border border-slate-200 bg-slate-100 px-2 py-0.5 font-mono text-[10px] font-medium text-slate-600 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-400">
            {t.detail.compositionBalance}
          </span>
        </div>

        <div className="space-y-3">
          {composition.map((el) => {
            const meta = ELEMENT_META[el.symbol];
            const adaptiveMax = Math.max(meta.scaleMax, el.max * 1.15);
            const minPct = Math.min(100, ((el.min ?? 0) / adaptiveMax) * 100);
            const maxPct = Math.min(100, (el.max / adaptiveMax) * 100);
            const widthPct = Math.max(4, maxPct - (el.min ? minPct : 0));
            const leftPct = el.min ? minPct : 0;

            return (
              <div key={el.symbol} className="grid grid-cols-[44px_1fr_118px] items-center gap-3">
                {/* Element Badge */}
                <span
                  className={`inline-flex h-7 w-10 items-center justify-center rounded-md border font-mono text-xs font-bold ${meta.badgeColor}`}
                >
                  {el.symbol}
                </span>

                {/* Horizontal Range Bar */}
                <div className="relative h-3 w-full overflow-hidden rounded-full bg-slate-100 ring-1 ring-inset ring-slate-200/80 dark:bg-slate-950 dark:ring-slate-800">
                  {/* Subtle fill up to min */}
                  {el.min !== undefined && el.min > 0 && (
                    <div
                      className={`absolute top-0 bottom-0 left-0 opacity-25 ${meta.barColor}`}
                      style={{ width: `${minPct}%` }}
                    />
                  )}
                  {/* Active min..max range bar */}
                  <div
                    className={`absolute top-0 bottom-0 rounded-full ${meta.barColor}`}
                    style={{
                      left: `${leftPct}%`,
                      width: `${Math.min(100 - leftPct, widthPct)}%`,
                    }}
                  />
                </div>

                {/* Numeric Range */}
                <span className="text-right font-mono text-xs font-medium text-slate-700 tabular-nums dark:text-slate-200">
                  {formatElementRange(el)}
                </span>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
