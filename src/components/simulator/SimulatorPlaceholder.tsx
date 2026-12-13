import { Activity, ArrowLeft, Cpu, Flame, LineChart } from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';

interface SimulatorPlaceholderProps {
  onBackToDatabase: () => void;
}

const FEATURE_ICONS = [LineChart, Activity, Cpu];

export function SimulatorPlaceholder({ onBackToDatabase }: SimulatorPlaceholderProps) {
  const { t } = useLanguage();

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
      <div className="bg-eng-grid relative overflow-clip rounded-2xl border border-slate-200/90 bg-white p-6 sm:p-10 dark:border-slate-800 dark:bg-slate-900/75">
        <div className="pointer-events-none absolute inset-0 overflow-clip rounded-2xl">
          <div className="absolute -top-24 -right-24 h-72 w-72 rounded-full bg-orange-500/15 blur-3xl" />
        </div>

        <div className="relative">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-orange-500/40 bg-orange-500/10 px-3 py-1 font-mono text-xs font-semibold text-orange-600 dark:text-orange-400">
            <Flame className="h-3.5 w-3.5" />
            {t.simulator.badge}
          </span>

          <h2 className="mt-4 text-2xl font-bold tracking-tight text-slate-950 sm:text-3xl dark:text-white">
            {t.simulator.title}
          </h2>

          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-slate-600 dark:text-slate-300">
            {t.simulator.description}
          </p>

          <div className="mt-8">
            <h3 className="font-mono text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              {t.simulator.featuresTitle}
            </h3>

            <div className="mt-3 grid grid-cols-1 gap-4 md:grid-cols-3">
              {t.simulator.features.map((feat, idx) => {
                const Icon = FEATURE_ICONS[idx] ?? Flame;
                return (
                  <div
                    key={feat.title}
                    className="rounded-xl border border-slate-200/90 bg-slate-50/80 p-4 dark:border-slate-800 dark:bg-slate-950/75"
                  >
                    <div className="mb-3 flex h-8 w-8 items-center justify-center rounded-lg border border-orange-500/30 bg-orange-500/10 text-orange-500">
                      <Icon className="h-4 w-4" />
                    </div>
                    <h4 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                      {feat.title}
                    </h4>
                    <p className="mt-1.5 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                      {feat.desc}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="mt-8">
            <button
              type="button"
              onClick={onBackToDatabase}
              className="inline-flex items-center gap-2 rounded-lg bg-orange-500 px-4 py-2 text-xs font-semibold text-white shadow-sm transition-colors hover:bg-orange-600"
            >
              <ArrowLeft className="h-4 w-4" />
              <span>{t.simulator.backToDatabase}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
