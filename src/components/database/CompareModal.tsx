import { GitCompareArrows, X } from 'lucide-react';
import { useEffect } from 'react';
import { useLanguage } from '../../context/LanguageContext';
import type { SteelGrade } from '../../types/steel';
import { getCarbonSummary, getKeyAlloysSummary } from '../../utils/steelSearch';

interface CompareModalProps {
  steels: SteelGrade[];
  isOpen: boolean;
  onClose: () => void;
  onRemove: (id: string) => void;
}

export function CompareModal({ steels, isOpen, onClose, onRemove }: CompareModalProps) {
  const { t, localize } = useLanguage();

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen || steels.length < 2) return null;

  const getQuenchStep = (steel: SteelGrade) =>
    steel.recommendedProcess.steps.find((st) => st.process === 'quenching');

  const rows: {
    key: string;
    label: string;
    mono?: boolean;
    render: (steel: SteelGrade) => string;
  }[] = [
    {
      key: 'category',
      label: t.compare.rows.category,
      render: (s) => t.categories[s.category],
    },
    {
      key: 'aisi',
      label: t.compare.rows.aisi,
      mono: true,
      render: (s) => s.standards.aisi,
    },
    {
      key: 'din',
      label: t.compare.rows.din,
      mono: true,
      render: (s) => s.standards.din,
    },
    {
      key: 'tcvn',
      label: t.compare.rows.tcvn,
      mono: true,
      render: (s) => s.standards.tcvn,
    },
    {
      key: 'gost',
      label: t.compare.rows.gost,
      mono: true,
      render: (s) => s.standards.gost ?? '—',
    },
    {
      key: 'carbon',
      label: t.compare.rows.carbon,
      mono: true,
      render: (s) => getCarbonSummary(s),
    },
    {
      key: 'keyAlloys',
      label: t.compare.rows.keyAlloys,
      mono: true,
      render: (s) => getKeyAlloysSummary(s),
    },
    {
      key: 'ac1',
      label: t.compare.rows.ac1,
      mono: true,
      render: (s) =>
        s.criticalTemperatures.ac1 !== null ? `${s.criticalTemperatures.ac1} °C` : 'N/A',
    },
    {
      key: 'ac3',
      label: t.compare.rows.ac3,
      mono: true,
      render: (s) =>
        s.criticalTemperatures.ac3 !== null
          ? `${s.criticalTemperatures.ac3} °C (${s.criticalTemperatures.ac3Label ?? 'Ac3'})`
          : 'N/A',
    },
    {
      key: 'ms',
      label: t.compare.rows.ms,
      mono: true,
      render: (s) =>
        s.criticalTemperatures.ms !== null ? `${s.criticalTemperatures.ms} °C` : 'N/A',
    },
    {
      key: 'mf',
      label: t.compare.rows.mf,
      mono: true,
      render: (s) =>
        s.criticalTemperatures.mf !== null ? `${s.criticalTemperatures.mf} °C` : 'N/A',
    },
    {
      key: 'quenchingTemp',
      label: t.compare.rows.quenchingTemp,
      mono: true,
      render: (s) => {
        const q = getQuenchStep(s);
        return q ? `${q.tempRangeC[0]}–${q.tempRangeC[1]} °C` : t.compare.notApplicable;
      },
    },
    {
      key: 'coolingMedium',
      label: t.compare.rows.coolingMedium,
      render: (s) => {
        const q = getQuenchStep(s);
        return q ? localize(q.coolingMedium) : t.compare.notApplicable;
      },
    },
    {
      key: 'temperedHardness',
      label: t.compare.rows.temperedHardness,
      mono: true,
      render: (s) => localize(s.mechanicalProperties.quenchedTemperedHRC),
    },
    {
      key: 'tensileStrength',
      label: t.compare.rows.tensileStrength,
      mono: true,
      render: (s) => {
        const val = localize(s.mechanicalProperties.tensileStrengthMPa);
        if (val.trim().toUpperCase().startsWith('N/A')) return '—';
        return val.includes('MPa') ? val : `${val} MPa`;
      },
    },
    {
      key: 'applications',
      label: t.compare.rows.applications,
      render: (s) => s.applications.map((a) => localize(a)).join(' • '),
    },
  ];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="compare-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="flex max-h-[88vh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl dark:border-slate-800 dark:bg-slate-900"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-4 border-b border-slate-200 px-5 py-4 dark:border-slate-800">
          <div>
            <h2
              id="compare-modal-title"
              className="flex items-center gap-2 text-base font-semibold text-slate-950 dark:text-white"
            >
              <GitCompareArrows className="h-4 w-4 text-orange-500" />
              {t.compare.modalTitle}
            </h2>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              {t.compare.modalSubtitle}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.compare.close}
            className="rounded-lg border border-slate-200 p-1.5 text-slate-500 transition-colors hover:border-slate-300 hover:text-slate-900 dark:border-slate-700 dark:text-slate-400 dark:hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Mobile horizontal scroll hint */}
        <div className="flex items-center justify-between border-b border-slate-200/80 bg-orange-500/[0.06] px-4 py-1.5 text-[11px] font-medium text-orange-700 sm:hidden dark:border-slate-800 dark:bg-orange-500/10 dark:text-orange-300">
          <span>{t.compare.swipeHint}</span>
        </div>

        {/* Comparison Table */}
        <div className="overflow-auto">
          <table className="w-full min-w-[460px] border-collapse text-left sm:min-w-[640px]">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 dark:border-slate-800 dark:bg-slate-950">
                <th className="sticky left-0 z-20 w-28 min-w-[112px] border-r border-slate-200 bg-slate-50 px-3 py-3 text-[11px] font-semibold uppercase tracking-wider text-slate-500 shadow-[2px_0_6px_-2px_rgba(15,23,42,0.12)] sm:w-48 sm:min-w-[180px] sm:px-4 sm:text-xs sm:shadow-none dark:border-slate-800 dark:bg-slate-950 dark:text-slate-400">
                  {t.compare.parameterHeader}
                </th>
                {steels.map((steel) => (
                  <th key={steel.id} className="min-w-[160px] px-3 py-3 sm:min-w-[200px] sm:px-4">
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <div className="font-mono text-sm font-bold text-slate-950 sm:text-base dark:text-white">
                          {steel.primaryName}
                        </div>
                        <div className="font-mono text-[11px] font-medium text-orange-600 dark:text-orange-400">
                          {steel.standards.aisi}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => onRemove(steel.id)}
                        title={t.compare.remove}
                        aria-label={`${t.compare.remove} ${steel.primaryName}`}
                        className="rounded p-1 text-slate-400 hover:bg-slate-200 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs dark:divide-slate-800/80">
              {rows.map((row) => (
                <tr
                  key={row.key}
                  className="group hover:bg-slate-50/80 dark:hover:bg-slate-800/40"
                >
                  <td className="sticky left-0 z-10 w-28 min-w-[112px] border-r border-slate-200/80 bg-white px-3 py-2.5 font-medium text-slate-600 shadow-[2px_0_6px_-2px_rgba(15,23,42,0.1)] group-hover:bg-slate-50 sm:w-48 sm:min-w-[180px] sm:px-4 sm:shadow-none dark:border-slate-800/80 dark:bg-slate-900 dark:text-slate-400 dark:group-hover:bg-slate-800">
                    {row.label}
                  </td>
                  {steels.map((steel) => (
                    <td
                      key={steel.id}
                      className={`min-w-[160px] px-3 py-2.5 text-slate-900 sm:min-w-[200px] sm:px-4 dark:text-slate-100 ${
                        row.mono ? 'font-mono tabular-nums' : 'leading-relaxed'
                      }`}
                    >
                      {row.render(steel)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Footer */}
        <div className="flex justify-end border-t border-slate-200 px-5 py-3 dark:border-slate-800">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg bg-slate-900 px-4 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-slate-800 dark:bg-slate-800 dark:hover:bg-slate-700"
          >
            {t.compare.close}
          </button>
        </div>
      </div>
    </div>
  );
}
