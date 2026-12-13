import { AlertTriangle, BadgeCheck, Clock, FileWarning, GitCompareArrows, Link2, Printer, Wrench, Check } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useLanguage } from '../../context/LanguageContext';
import type { SteelGrade } from '../../types/steel';
import type { CycleMode } from '../../utils/cycleChartBuilder';
import { getSteelHashSlug } from '../../utils/urlHash';
import { CompositionChart } from './CompositionChart';
import { CriticalPointsGrid } from './CriticalPointsGrid';
import { HeatTreatmentCard } from './HeatTreatmentCard';
import { HeatTreatmentCycleChart } from './HeatTreatmentCycleChart';
import { MechanicalPropsCard } from './MechanicalPropsCard';
import { SourceRefCard } from './SourceRefCard';
import { StandardsCard } from './StandardsCard';

interface SteelDetailBentoProps {
  steel: SteelGrade;
  cycleMode: CycleMode;
  onCycleModeChange: (mode: CycleMode) => void;
  isComparing: boolean;
  compareLimitReached: boolean;
  onToggleCompare: (id: string) => void;
  onOpenHeatingCalc: (steelId: string) => void;
  onExportPdf: () => void;
}

export function SteelDetailBento({
  steel,
  cycleMode,
  onCycleModeChange,
  isComparing,
  compareLimitReached,
  onToggleCompare,
  onOpenHeatingCalc,
  onExportPdf,
}: SteelDetailBentoProps) {
  const { t, localize } = useLanguage();
  const [linkCopied, setLinkCopied] = useState(false);
  const disableAdd = !isComparing && compareLimitReached;

  // Reset copy state when switching steel grade
  useEffect(() => {
    setLinkCopied(false);
  }, [steel.id]);

  const handleCopyLink = async () => {
    const slug = encodeURIComponent(getSteelHashSlug(steel));
    const url = `${window.location.origin}${window.location.pathname}#${slug}`;
    try {
      await navigator.clipboard.writeText(url);
    } catch {
      const ta = document.createElement('textarea');
      ta.value = url;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
    }
    setLinkCopied(true);
    window.setTimeout(() => setLinkCopied(false), 2000);
  };

  return (
    <div className="space-y-4">
      {/* Hero Banner Card */}
      <section className="bg-eng-grid relative overflow-clip rounded-xl border border-slate-200/90 bg-white p-5 sm:p-6 dark:border-slate-800/90 dark:bg-slate-900/80">
        <div className="pointer-events-none absolute inset-0 overflow-clip rounded-xl">
          <div className="absolute -top-20 -right-20 h-56 w-56 rounded-full bg-orange-500/10 blur-3xl" />
        </div>

        <div className="relative flex flex-col gap-4">
          <div className="flex flex-col justify-between gap-3 xl:flex-row xl:items-start">
            <div className="min-w-0 flex-1 space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-md border border-orange-500/35 bg-orange-500/10 px-2.5 py-0.5 text-xs font-medium text-orange-600 dark:text-orange-400">
                  {t.categories[steel.category]}
                </span>
                <span className="rounded-md border border-slate-200 bg-slate-100 px-2 py-0.5 font-mono text-xs font-medium text-slate-700 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-300">
                  {t.detail.primaryStandardLabel}: {steel.primaryStandard}
                </span>
                <span
                  className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-xs font-semibold ${
                    steel.verificationStatus === 'verified'
                      ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400'
                      : 'border-amber-500/40 bg-amber-500/10 text-amber-700 dark:text-amber-400'
                  }`}
                >
                  {steel.verificationStatus === 'verified' ? (
                    <BadgeCheck className="h-3.5 w-3.5" />
                  ) : (
                    <FileWarning className="h-3.5 w-3.5" />
                  )}
                  <span>
                    {steel.verificationStatus === 'verified'
                      ? t.detail.verificationVerified
                      : t.detail.verificationUnverified}
                  </span>
                </span>
                <span className="rounded-md border border-slate-200 bg-slate-100 px-2 py-0.5 font-mono text-xs text-slate-600 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-300">
                  {steel.standards.aisi}
                </span>
              </div>

              <div className="flex flex-wrap items-baseline gap-3">
                <h2 className="font-mono text-3xl font-bold tracking-tight text-slate-950 sm:text-4xl dark:text-white">
                  {steel.primaryName}
                </h2>
                <span className="font-mono text-sm text-slate-500 dark:text-slate-400">
                  {steel.standards.din}
                </span>
              </div>
            </div>

            {/* Action Buttons: Copy Link, Heating Time, Export PDF, Compare */}
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleCopyLink}
                className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition-all ${
                  linkCopied
                    ? 'border-emerald-500/60 bg-emerald-500/15 text-emerald-600 dark:text-emerald-400'
                    : 'border-slate-200 bg-white text-slate-700 hover:border-orange-500/60 hover:text-orange-600 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200 dark:hover:border-orange-500/60 dark:hover:text-orange-400'
                }`}
              >
                {linkCopied ? <Check className="h-3.5 w-3.5" /> : <Link2 className="h-3.5 w-3.5" />}
                <span>{linkCopied ? t.detail.linkCopied : t.detail.copyLink}</span>
              </button>

              <button
                type="button"
                onClick={() => onOpenHeatingCalc(steel.id)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 transition-all hover:border-orange-500/60 hover:text-orange-600 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200 dark:hover:border-orange-500/60 dark:hover:text-orange-400"
              >
                <Clock className="h-3.5 w-3.5 text-orange-500" />
                <span>{t.detail.calcHeatingTime}</span>
              </button>

              <button
                type="button"
                onClick={onExportPdf}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 transition-all hover:border-orange-500/60 hover:text-orange-600 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200 dark:hover:border-orange-500/60 dark:hover:text-orange-400"
              >
                <Printer className="h-3.5 w-3.5 text-orange-500" />
                <span>{t.detail.exportPdf}</span>
              </button>

              <button
                type="button"
                disabled={disableAdd}
                title={disableAdd ? t.list.compareLimitTooltip : t.list.compareAdd}
                onClick={() => onToggleCompare(steel.id)}
                className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition-all ${
                  isComparing
                    ? 'border-orange-500 bg-orange-500 text-white shadow-sm'
                    : disableAdd
                      ? 'cursor-not-allowed border-slate-200 bg-slate-100 text-slate-400 opacity-60 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-500'
                      : 'border-slate-200 bg-white text-slate-700 hover:border-orange-500/60 hover:text-orange-600 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200 dark:hover:border-orange-500/60 dark:hover:text-orange-400'
                }`}
              >
                {isComparing ? (
                  <Check className="h-3.5 w-3.5" />
                ) : (
                  <GitCompareArrows className="h-3.5 w-3.5" />
                )}
                <span>{isComparing ? t.list.compareAdded : t.list.compareAdd}</span>
              </button>
            </div>
          </div>

          <p className="max-w-4xl text-sm leading-relaxed text-slate-600 dark:text-slate-300">
            {localize(steel.description)}
          </p>
        </div>
      </section>

      {/* Bento Row 1: Cross-Standard Equivalents */}
      <StandardsCard standards={steel.standards} />

      {/* Bento Row 2: 4 Critical Transformation Temperature Cards */}
      <CriticalPointsGrid criticalTemperatures={steel.criticalTemperatures} />

      {/* Bento Row 3: Chemical Composition Chart (left) + Mechanical Properties (right) */}
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
        <div className="xl:col-span-7">
          <CompositionChart composition={steel.composition} />
        </div>
        <div className="xl:col-span-5">
          <MechanicalPropsCard
            properties={steel.mechanicalProperties}
            context={steel.mechanicalContext}
          />
        </div>
      </div>

      {/* Bento Row 4: Interactive Thermal Cycle Diagram (T-t) */}
      <HeatTreatmentCycleChart
        steel={steel}
        selectedMode={cycleMode}
        onModeChange={onCycleModeChange}
      />

      {/* Bento Row 5: Recommended Heat Treatment */}
      <HeatTreatmentCard
        summary={steel.recommendedProcess.summary}
        steps={steel.recommendedProcess.steps}
      />

      {/* Bento Row 5: Applications & Metallurgical Notes */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <section className="rounded-xl border border-slate-200/90 bg-white p-4 sm:p-5 dark:border-slate-800/90 dark:bg-slate-900/70">
          <h3 className="mb-3 flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-slate-100">
            <Wrench className="h-4 w-4 text-orange-500" />
            {t.detail.applicationsTitle}
          </h3>
          <ul className="space-y-2">
            {steel.applications.map((app, idx) => (
              <li
                key={idx}
                className="flex items-start gap-2.5 text-xs leading-relaxed text-slate-600 sm:text-sm dark:text-slate-300"
              >
                <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-orange-500" />
                <span>{localize(app)}</span>
              </li>
            ))}
          </ul>
        </section>

        <section className="rounded-xl border border-amber-500/25 bg-amber-500/[0.04] p-4 sm:p-5 dark:border-amber-500/25 dark:bg-amber-500/[0.06]">
          <h3 className="mb-2.5 flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-slate-100">
            <AlertTriangle className="h-4 w-4 text-amber-500" />
            {t.detail.technicalNotesTitle}
          </h3>
          <p className="text-xs leading-relaxed text-slate-700 sm:text-sm dark:text-slate-300">
            {localize(steel.notes)}
          </p>
        </section>
      </div>

      {/* Bento Row 6: Reference Sources from PDFs */}
      <SourceRefCard sources={steel.sourceRef} />
    </div>
  );
}
