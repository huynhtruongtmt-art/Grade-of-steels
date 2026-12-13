import { Gauge } from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';
import type { LocalizedText, MechanicalProperties } from '../../types/steel';

interface MechanicalPropsCardProps {
  properties: MechanicalProperties;
  context?: LocalizedText;
}

export function MechanicalPropsCard({ properties, context }: MechanicalPropsCardProps) {
  const { t, localize } = useLanguage();

  const rows = [
    {
      label: t.detail.mechFields.tensile,
      value: localize(properties.tensileStrengthMPa),
      unit: 'MPa',
      highlight: false,
      hideIfNa: true,
    },
    {
      label: t.detail.mechFields.yield,
      value: localize(properties.yieldStrengthMPa),
      unit: 'MPa',
      highlight: false,
      hideIfNa: true,
    },
    {
      label: t.detail.mechFields.elongation,
      value: localize(properties.elongationPercent),
      unit: '',
      highlight: false,
      hideIfNa: false,
    },
    {
      label: t.detail.mechFields.annealedHardness,
      value: localize(properties.annealedHardnessHB),
      unit: '',
      highlight: false,
      hideIfNa: false,
    },
    {
      label: t.detail.mechFields.quenchedHardness,
      value: localize(properties.quenchedTemperedHRC),
      unit: '',
      highlight: true,
      hideIfNa: true,
    },
  ].filter((row) => !(row.hideIfNa && row.value.trim().toUpperCase().startsWith('N/A')));

  return (
    <section className="flex h-full flex-col rounded-xl border border-slate-200/90 bg-white p-4 sm:p-5 dark:border-slate-800/90 dark:bg-slate-900/70">
      <div className="mb-3.5">
        <h3 className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-slate-100">
          <Gauge className="h-4 w-4 text-orange-500" />
          {t.detail.mechanicalTitle}
        </h3>
        <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
          {t.detail.mechanicalSubtitle}
        </p>
        {context && (
          <div className="mt-2 rounded-md border border-slate-200/80 bg-slate-50 px-2.5 py-1.5 text-[11px] leading-snug text-slate-600 dark:border-slate-800 dark:bg-slate-950/70 dark:text-slate-300">
            <span className="font-semibold text-slate-700 dark:text-slate-200">
              {t.detail.mechanicalContextLabel}:
            </span>{' '}
            {localize(context)}
          </div>
        )}
      </div>

      <dl className="divide-y divide-slate-100 dark:divide-slate-800/80">
        {rows.map((row) => (
          <div
            key={row.label}
            className="flex items-baseline justify-between gap-3 py-2.5 first:pt-1 last:pb-0"
          >
            <dt className="text-xs text-slate-600 dark:text-slate-400">{row.label}</dt>
            <dd
              className={`text-right font-mono text-xs font-semibold tabular-nums sm:text-sm ${
                row.highlight
                  ? 'text-orange-600 dark:text-orange-400'
                  : 'text-slate-900 dark:text-slate-100'
              }`}
            >
              {row.value}
              {row.unit &&
              !row.value.includes(row.unit) &&
              !row.value.trim().toUpperCase().startsWith('N/A') ? (
                <span className="ml-1 text-[11px] font-normal text-slate-400 dark:text-slate-500">
                  {row.unit}
                </span>
              ) : null}
            </dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
