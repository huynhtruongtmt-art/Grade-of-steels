import {
  Activity,
  ArrowRight,
  BadgeCheck,
  Calculator,
  Database,
  FileText,
  Flame,
  Globe,
  Layers,
  ShieldCheck,
  X,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { useLanguage } from '../context/LanguageContext';

export const WELCOME_GUIDE_STORAGE_KEY = 'ht_sim_seen_guide';

interface WelcomeGuideModalProps {
  isOpen: boolean;
  onClose: (dontShowAgain: boolean) => void;
}

export function WelcomeGuideModal({ isOpen, onClose }: WelcomeGuideModalProps) {
  const { lang, setLang, t } = useLanguage();
  const [dontShowAgain, setDontShowAgain] = useState(true);

  useEffect(() => {
    if (!isOpen) return;
    setDontShowAgain(true);
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose(dontShowAgain);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, dontShowAgain, onClose]);

  if (!isOpen) return null;

  const guideSteps = [
    {
      num: '01',
      icon: Database,
      title: t.welcomeGuide.steps.lookup.title,
      desc: t.welcomeGuide.steps.lookup.desc,
      accent: 'text-orange-500 border-orange-500/30 bg-orange-500/10',
    },
    {
      num: '02',
      icon: Calculator,
      title: t.welcomeGuide.steps.tools.title,
      desc: t.welcomeGuide.steps.tools.desc,
      accent: 'text-sky-500 border-sky-500/30 bg-sky-500/10',
    },
    {
      num: '03',
      icon: FileText,
      title: t.welcomeGuide.steps.sheet.title,
      desc: t.welcomeGuide.steps.sheet.desc,
      accent: 'text-emerald-500 border-emerald-500/30 bg-emerald-500/10',
    },
    {
      num: '04',
      icon: Activity,
      title: t.welcomeGuide.steps.simulator.title,
      desc: t.welcomeGuide.steps.simulator.desc,
      accent: 'text-amber-500 border-amber-500/30 bg-amber-500/10',
    },
  ];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="welcome-guide-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-3 backdrop-blur-xs sm:p-5 print:hidden"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) {
          onClose(dontShowAgain);
        }
      }}
    >
      <div className="flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-2xl dark:border-slate-800 dark:bg-slate-900">
        {/* Header */}
        <div className="flex shrink-0 items-center justify-between gap-3 border-b border-slate-200/90 bg-slate-50/80 px-4 py-3.5 sm:px-6 dark:border-slate-800 dark:bg-slate-950/70">
          <div className="flex min-w-0 items-center gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-orange-500/35 bg-orange-500/10 text-orange-500 shadow-[0_0_16px_rgba(249,115,22,0.18)]">
              <Flame className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <span className="inline-block font-mono text-[10px] font-semibold uppercase tracking-wider text-orange-600 dark:text-orange-400">
                {t.welcomeGuide.badge}
              </span>
              <h2
                id="welcome-guide-title"
                className="truncate text-sm font-bold tracking-tight text-slate-950 sm:text-base dark:text-white"
              >
                {t.welcomeGuide.overviewTitle}
              </h2>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            {/* Compact VI | EN Switcher inside Modal */}
            <div
              role="group"
              aria-label="Modal language switcher"
              className="flex items-center rounded-lg border border-slate-200 bg-white p-0.5 font-mono text-[11px] dark:border-slate-800 dark:bg-slate-900"
            >
              <button
                type="button"
                onClick={() => setLang('vi')}
                aria-pressed={lang === 'vi'}
                className={`rounded-md px-2 py-0.5 font-semibold transition-colors ${
                  lang === 'vi'
                    ? 'bg-orange-500 text-white'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
                }`}
              >
                VI
              </button>
              <button
                type="button"
                onClick={() => setLang('en')}
                aria-pressed={lang === 'en'}
                className={`rounded-md px-2 py-0.5 font-semibold transition-colors ${
                  lang === 'en'
                    ? 'bg-orange-500 text-white'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
                }`}
              >
                EN
              </button>
            </div>

            <button
              type="button"
              onClick={() => onClose(dontShowAgain)}
              aria-label={t.welcomeGuide.closeLabel}
              className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-500 transition-colors hover:border-slate-300 hover:text-slate-900 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400 dark:hover:border-slate-700 dark:hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Scrollable Content */}
        <div className="space-y-5 overflow-y-auto px-4 py-4 sm:px-6 sm:py-5">
          {/* Part 1 — Project Overview */}
          <section className="rounded-xl border border-slate-200/90 bg-slate-50/80 p-3.5 sm:p-4 dark:border-slate-800 dark:bg-slate-950/60">
            <p className="text-xs leading-relaxed text-slate-700 sm:text-sm dark:text-slate-300">
              {t.welcomeGuide.overviewDesc}
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-md border border-orange-500/30 bg-orange-500/10 px-2.5 py-1 font-mono text-[11px] font-semibold text-orange-700 dark:text-orange-300">
                <Layers className="h-3.5 w-3.5 shrink-0" />
                {t.welcomeGuide.highlights.grades}
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-md border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-1 text-[11px] font-semibold text-emerald-700 dark:text-emerald-300">
                <ShieldCheck className="h-3.5 w-3.5 shrink-0" />
                {t.welcomeGuide.highlights.rules}
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-md border border-sky-500/30 bg-sky-500/10 px-2.5 py-1 text-[11px] font-semibold text-sky-700 dark:text-sky-300">
                <Globe className="h-3.5 w-3.5 shrink-0" />
                {t.welcomeGuide.highlights.bilingual}
              </span>
            </div>
          </section>

          {/* Part 2 — Quick Usage Guide (4 Cards) */}
          <section>
            <h3 className="mb-2.5 text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400">
              {t.welcomeGuide.guideTitle}
            </h3>
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              {guideSteps.map((step) => {
                const Icon = step.icon;
                return (
                  <div
                    key={step.num}
                    className="rounded-xl border border-slate-200/90 bg-white p-3.5 transition-colors hover:border-orange-500/40 dark:border-slate-800 dark:bg-slate-950/50 dark:hover:border-orange-500/40"
                  >
                    <div className="mb-2 flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span
                          className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border ${step.accent}`}
                        >
                          <Icon className="h-3.5 w-3.5" />
                        </span>
                        <h4 className="text-xs font-bold text-slate-900 sm:text-[13px] dark:text-slate-100">
                          {step.title}
                        </h4>
                      </div>
                      <span className="font-mono text-[10px] font-bold text-slate-400 dark:text-slate-600">
                        {step.num}
                      </span>
                    </div>
                    <p className="text-[11.5px] leading-relaxed text-slate-600 dark:text-slate-400">
                      {step.desc}
                    </p>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Verification & Reference Note */}
          <div className="flex items-start gap-2 rounded-lg border border-slate-200/90 bg-slate-50 px-3 py-2.5 text-[11px] leading-relaxed text-slate-600 dark:border-slate-800 dark:bg-slate-950/70 dark:text-slate-400">
            <BadgeCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-500" />
            <span>{t.welcomeGuide.disclaimer}</span>
          </div>
        </div>

        {/* Sticky Footer */}
        <div className="flex shrink-0 flex-col gap-3 border-t border-slate-200/90 bg-slate-50/80 px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between sm:px-6 dark:border-slate-800 dark:bg-slate-950/70">
          <label className="flex cursor-pointer items-center gap-2 text-xs font-medium text-slate-700 select-none dark:text-slate-300">
            <input
              type="checkbox"
              checked={dontShowAgain}
              onChange={(e) => setDontShowAgain(e.target.checked)}
              className="h-4 w-4 cursor-pointer rounded accent-orange-500"
            />
            <span>{t.welcomeGuide.dontShowAgain}</span>
          </label>

          <button
            type="button"
            onClick={() => onClose(dontShowAgain)}
            className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-orange-500 px-4 py-2 text-xs font-bold text-white shadow-xs transition-colors hover:bg-orange-600 focus:ring-2 focus:ring-orange-500/40 focus:outline-none sm:text-sm"
          >
            <span>{t.welcomeGuide.getStarted}</span>
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
