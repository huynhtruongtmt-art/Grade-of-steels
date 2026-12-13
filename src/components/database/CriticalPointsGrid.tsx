import { Thermometer } from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';
import type { CriticalTemperatures } from '../../types/steel';

interface CriticalPointsGridProps {
  criticalTemperatures: CriticalTemperatures;
}

export function CriticalPointsGrid({ criticalTemperatures }: CriticalPointsGridProps) {
  const { t } = useLanguage();
  const upperLabel = criticalTemperatures.ac3Label ?? 'Ac3';

  const items = [
    {
      code: 'Ac1',
      value: criticalTemperatures.ac1,
      desc:
        criticalTemperatures.ac1 !== null
          ? t.detail.criticalDesc.ac1
          : t.detail.criticalDesc.austeniticNA,
      accent:
        'border-amber-500/30 bg-amber-500/[0.06] dark:border-amber-500/30 dark:bg-amber-500/[0.08]',
      badge: 'text-amber-600 dark:text-amber-400',
      bar: 'bg-amber-500',
      barWidth:
        criticalTemperatures.ac1 !== null
          ? Math.min(100, Math.max(15, (criticalTemperatures.ac1 / 1000) * 100))
          : 0,
    },
    {
      code: upperLabel,
      value: criticalTemperatures.ac3,
      desc:
        criticalTemperatures.ac3 !== null
          ? upperLabel === 'Acm'
            ? t.detail.criticalDesc.acm
            : t.detail.criticalDesc.ac3
          : t.detail.criticalDesc.austeniticNA,
      accent:
        'border-orange-500/35 bg-orange-500/[0.07] dark:border-orange-500/35 dark:bg-orange-500/[0.09]',
      badge: 'text-orange-600 dark:text-orange-400',
      bar: 'bg-orange-500',
      barWidth:
        criticalTemperatures.ac3 !== null
          ? Math.min(100, Math.max(15, (criticalTemperatures.ac3 / 1000) * 100))
          : 0,
    },
    {
      code: 'Ms',
      value: criticalTemperatures.ms,
      desc:
        criticalTemperatures.ms !== null
          ? t.detail.criticalDesc.ms
          : t.detail.criticalDesc.austeniticNA,
      accent:
        'border-sky-500/30 bg-sky-500/[0.06] dark:border-sky-500/30 dark:bg-sky-500/[0.08]',
      badge: 'text-sky-600 dark:text-sky-400',
      bar: 'bg-sky-500',
      barWidth:
        criticalTemperatures.ms !== null
          ? Math.min(100, Math.max(12, (criticalTemperatures.ms / 500) * 100))
          : 0,
    },
    {
      code: 'Mf',
      value: criticalTemperatures.mf,
      desc:
        criticalTemperatures.mf !== null
          ? t.detail.criticalDesc.mf
          : t.detail.criticalDesc.austeniticNA,
      accent:
        criticalTemperatures.mf !== null && criticalTemperatures.mf < 0
          ? 'border-indigo-500/35 bg-indigo-500/[0.07] dark:border-indigo-400/35 dark:bg-indigo-500/[0.10]'
          : 'border-cyan-500/30 bg-cyan-500/[0.06] dark:border-cyan-500/30 dark:bg-cyan-500/[0.08]',
      badge:
        criticalTemperatures.mf !== null && criticalTemperatures.mf < 0
          ? 'text-indigo-600 dark:text-indigo-400'
          : 'text-cyan-600 dark:text-cyan-400',
      bar:
        criticalTemperatures.mf !== null && criticalTemperatures.mf < 0
          ? 'bg-indigo-500'
          : 'bg-cyan-500',
      barWidth:
        criticalTemperatures.mf === null
          ? 0
          : criticalTemperatures.mf < 0
            ? 20
            : Math.min(100, Math.max(10, (criticalTemperatures.mf / 500) * 100)),
    },
  ];

  return (
    <section className="rounded-xl border border-slate-200/90 bg-white p-4 sm:p-5 dark:border-slate-800/90 dark:bg-slate-900/70">
      <div className="mb-3.5">
        <h3 className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-slate-100">
          <Thermometer className="h-4 w-4 text-orange-500" />
          {t.detail.criticalTempsTitle}
        </h3>
        <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
          {t.detail.criticalTempsSubtitle}
        </p>
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {items.map((item) => (
          <div
            key={item.code}
            className={`flex flex-col justify-between rounded-lg border p-3.5 ${item.accent}`}
          >
            <div className="flex items-center justify-between">
              <span className={`font-mono text-xs font-bold tracking-wide ${item.badge}`}>
                {item.code}
              </span>
              <span className="font-mono text-[10px] text-slate-400 dark:text-slate-500">
                {item.value !== null ? `≈ ${Math.round(item.value * 1.8 + 32)} °F` : '—'}
              </span>
            </div>

            <div className="my-2 font-mono text-2xl font-bold tracking-tight text-slate-950 tabular-nums dark:text-white">
              {item.value !== null ? (
                <>
                  {item.value}
                  <span className="ml-0.5 text-sm font-medium text-slate-500 dark:text-slate-400">
                    °C
                  </span>
                </>
              ) : (
                <span className="text-lg text-slate-400 dark:text-slate-500">N/A</span>
              )}
            </div>

            <div>
              <div className="mb-2 h-1 w-full overflow-hidden rounded-full bg-slate-200/80 dark:bg-slate-800">
                <div
                  className={`h-full rounded-full ${item.bar}`}
                  style={{ width: `${item.barWidth}%` }}
                />
              </div>
              <p className="text-[11px] leading-snug text-slate-600 dark:text-slate-400">
                {item.desc}
              </p>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
