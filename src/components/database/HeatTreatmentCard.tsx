import { Flame, ShieldCheck, ThermometerSun, Wind } from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';
import type { HeatTreatmentProcessType, HeatTreatmentStep, LocalizedText } from '../../types/steel';

interface HeatTreatmentCardProps {
  summary: LocalizedText;
  steps: HeatTreatmentStep[];
}

const PROCESS_STYLE: Record<HeatTreatmentProcessType, string> = {
  annealing:
    'border-slate-300 bg-slate-100 text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300',
  normalizing:
    'border-sky-500/35 bg-sky-500/10 text-sky-700 dark:text-sky-300',
  carburizing:
    'border-violet-500/35 bg-violet-500/10 text-violet-700 dark:text-violet-300',
  quenching:
    'border-orange-500/40 bg-orange-500/15 text-orange-700 dark:text-orange-300',
  tempering:
    'border-amber-500/40 bg-amber-500/10 text-amber-700 dark:text-amber-300',
};

export function HeatTreatmentCard({ summary, steps }: HeatTreatmentCardProps) {
  const { t, localize } = useLanguage();

  return (
    <section className="rounded-xl border border-slate-200/90 bg-white p-4 sm:p-5 dark:border-slate-800/90 dark:bg-slate-900/70">
      <div className="mb-3.5">
        <h3 className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-slate-100">
          <Flame className="h-4 w-4 text-orange-500" />
          {t.detail.heatTreatmentTitle}
        </h3>
        <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
          {localize(summary)}
        </p>
      </div>

      <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
        {steps.map((step, idx) => (
          <div
            key={`${step.process}-${idx}`}
            className="flex flex-col justify-between rounded-lg border border-slate-200/80 bg-slate-50/70 p-3.5 dark:border-slate-800 dark:bg-slate-950/70"
          >
            <div>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span
                  className={`inline-flex items-center rounded-md border px-2 py-0.5 text-xs font-semibold ${PROCESS_STYLE[step.process]}`}
                >
                  {step.stepLabel ? localize(step.stepLabel) : t.detail.processes[step.process]}
                </span>

                <span className="inline-flex items-center gap-1 font-mono text-sm font-bold text-orange-600 tabular-nums dark:text-orange-400">
                  <ThermometerSun className="h-3.5 w-3.5" />
                  {step.tempRangeC[0]}–{step.tempRangeC[1]} °C
                </span>
              </div>

              <div className="mt-3 space-y-1.5 text-xs">
                <div className="flex items-start gap-2 text-slate-600 dark:text-slate-300">
                  <Wind className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-400" />
                  <span>
                    <strong className="font-medium text-slate-700 dark:text-slate-200">
                      {t.detail.coolingMedium}:
                    </strong>{' '}
                    {localize(step.coolingMedium)}
                  </span>
                </div>

                {step.targetHardness && (
                  <div className="flex items-start gap-2 text-slate-600 dark:text-slate-300">
                    <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-500" />
                    <span>
                      <strong className="font-medium text-slate-700 dark:text-slate-200">
                        {t.detail.targetHardness}:
                      </strong>{' '}
                      <span className="font-mono font-semibold text-slate-900 dark:text-slate-100">
                        {localize(step.targetHardness)}
                      </span>
                    </span>
                  </div>
                )}
              </div>
            </div>

            {step.notes && (
              <p className="mt-2.5 border-t border-slate-200/70 pt-2 text-[11px] leading-relaxed text-slate-500 dark:border-slate-800/80 dark:text-slate-400">
                {localize(step.notes)}
              </p>
            )}
          </div>
        ))}
      </div>
    </section>
  );
}
