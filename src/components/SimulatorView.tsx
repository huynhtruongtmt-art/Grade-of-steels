import {
  AlertTriangle,
  BadgeCheck,
  CheckCircle2,
  Droplets,
  Flame,
  Gauge,
  Info,
  Layers,
  ShieldAlert,
  Sliders,
  Thermometer,
  Wind,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { useLanguage } from '../context/LanguageContext';
import {
  estimateCoolingRateFromMedium,
  formatCoolingRate,
  getCctDiagramForSteel,
  getCctDisplayLabel,
  runCctSimulation,
  VERIFIED_CCT_IDS,
  type QuenchMediumKey,
} from '../data/cctDiagrams';
import type { SteelGrade } from '../types/steel';
import { CctDiagramChart } from './CctDiagramChart';

interface SimulatorViewProps {
  steels: SteelGrade[];
  initialSteelId?: string | null;
}

const MIN_RATE = 0.05;
const MAX_RATE = 300;
const LOG_MIN = Math.log10(MIN_RATE);
const LOG_MAX = Math.log10(MAX_RATE);

function rateToSlider(rate: number): number {
  const clamped = Math.max(MIN_RATE, Math.min(MAX_RATE, rate));
  return Math.round(((Math.log10(clamped) - LOG_MIN) / (LOG_MAX - LOG_MIN)) * 1000);
}

function sliderToRate(pos: number): number {
  const logVal = LOG_MIN + (pos / 1000) * (LOG_MAX - LOG_MIN);
  const raw = Math.pow(10, logVal);
  if (raw >= 10) return Math.round(raw);
  if (raw >= 1) return Math.round(raw * 10) / 10;
  return Math.round(raw * 100) / 100;
}

const VERIFIED_SET = new Set<string>(VERIFIED_CCT_IDS);

export function SimulatorView({ steels, initialSteelId }: SimulatorViewProps) {
  const { lang, t } = useLanguage();

  const verifiedSteels = useMemo(
    () =>
      VERIFIED_CCT_IDS.map((id) => steels.find((s) => s.id === id)).filter(
        (s): s is SteelGrade => Boolean(s)
      ),
    [steels]
  );

  const otherSteels = useMemo(
    () => steels.filter((s) => !VERIFIED_SET.has(s.id)),
    [steels]
  );

  const defaultSteelId =
    initialSteelId && VERIFIED_SET.has(initialSteelId) ? initialSteelId : 'c80';

  const [selectedSteelId, setSelectedSteelId] = useState<string>(defaultSteelId);
  const [activeMedium, setActiveMedium] = useState<QuenchMediumKey | null>('water');
  const [sectionMm, setSectionMm] = useState<number>(20);
  const [coolingRate, setCoolingRate] = useState<number>(200);
  const [temperEnabled, setTemperEnabled] = useState<boolean>(false);
  const [temperTempC, setTemperTempC] = useState<number>(200);

  const selectedSteel = useMemo(
    () => steels.find((s) => s.id === selectedSteelId) ?? verifiedSteels[0] ?? steels[0],
    [steels, selectedSteelId, verifiedSteels]
  );

  const spec = useMemo(() => getCctDiagramForSteel(selectedSteel), [selectedSteel]);

  const outcome = useMemo(
    () =>
      spec.applicable
        ? runCctSimulation(selectedSteel, spec, coolingRate, temperEnabled, temperTempC)
        : null,
    [selectedSteel, spec, coolingRate, temperEnabled, temperTempC]
  );

  const handleSelectSteel = (nextId: string) => {
    setSelectedSteelId(nextId);
    // Pick sensible default preset per steel so user immediately sees an authentic quench
    if (nextId === 'skd11') {
      setActiveMedium('air');
      setSectionMm(20);
      setCoolingRate(estimateCoolingRateFromMedium('air', 20));
    } else if (nextId === 'scm440' || nextId === 'suj2') {
      setActiveMedium('oil');
      setSectionMm(20);
      setCoolingRate(estimateCoolingRateFromMedium('oil', 20));
    } else if (nextId === 'c80' || nextId === 's45c') {
      setActiveMedium('water');
      setSectionMm(20);
      setCoolingRate(estimateCoolingRateFromMedium('water', 20));
    }
  };

  const handleSelectMedium = (medium: QuenchMediumKey) => {
    setActiveMedium(medium);
    setCoolingRate(estimateCoolingRateFromMedium(medium, sectionMm));
  };

  const handleSectionChange = (nextMm: number) => {
    const safeMm = Math.max(5, Math.min(200, nextMm));
    setSectionMm(safeMm);
    if (activeMedium) {
      setCoolingRate(estimateCoolingRateFromMedium(activeMedium, safeMm));
    }
  };

  const handleRateSliderChange = (sliderPos: number) => {
    setActiveMedium(null);
    setCoolingRate(sliderToRate(sliderPos));
  };

  const handleQuickRate = (rate: number) => {
    setActiveMedium(null);
    setCoolingRate(rate);
  };

  const mediumButtons: { key: QuenchMediumKey; label: string; icon: typeof Droplets }[] = [
    { key: 'water', label: t.simulator.media.water, icon: Droplets },
    { key: 'oil', label: t.simulator.media.oil, icon: Flame },
    { key: 'air', label: t.simulator.media.air, icon: Wind },
    { key: 'furnace', label: t.simulator.media.furnace, icon: Thermometer },
  ];

  const quickRates = [200, 50, 10, 1.5, 0.1];

  return (
    <div className="mx-auto max-w-[1440px] px-4 py-5 sm:px-6 print:hidden">
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* LEFT COLUMN: Controls (4 cols on desktop) */}
        <aside className="space-y-4 lg:col-span-4">
          {/* 1. Steel Grade Selector */}
          <section className="rounded-xl border border-slate-200/90 bg-white p-4 dark:border-slate-800/90 dark:bg-slate-900/80">
            <div className="mb-2 flex items-center justify-between gap-2">
              <label
                htmlFor="cct-steel-select"
                className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-slate-800 dark:text-slate-200"
              >
                <Sliders className="h-3.5 w-3.5 text-orange-500" />
                {t.simulator.steelSelectLabel}
              </label>
              <span
                className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[10px] font-semibold ${
                  spec.sourceType === 'verified'
                    ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400'
                    : 'border-amber-500/40 bg-amber-500/10 text-amber-700 dark:text-amber-400'
                }`}
              >
                {spec.sourceType === 'verified' ? (
                  <BadgeCheck className="h-3 w-3" />
                ) : (
                  <AlertTriangle className="h-3 w-3" />
                )}
                {spec.sourceType === 'verified'
                  ? t.simulator.verifiedCctBadge
                  : t.simulator.estimatedCctBadge}
              </span>
            </div>

            <select
              id="cct-steel-select"
              value={selectedSteel.id}
              onChange={(e) => handleSelectSteel(e.target.value)}
              className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-900 focus:border-orange-500 focus:bg-white focus:ring-2 focus:ring-orange-500/20 focus:outline-none sm:text-sm dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:focus:bg-slate-950"
            >
              <optgroup label={t.simulator.verifiedGroupLabel}>
                {verifiedSteels.map((s) => (
                  <option key={s.id} value={s.id}>
                    ✓ {getCctDisplayLabel(s, lang)}
                  </option>
                ))}
              </optgroup>
              <optgroup label={t.simulator.otherGroupLabel}>
                {otherSteels.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.primaryName} ({s.standards.aisi}) — {t.categories[s.category]}
                  </option>
                ))}
              </optgroup>
            </select>

            {/* Quick-Pick Pills for the 5 Verified CCT Steels */}
            <div className="mt-2.5 flex flex-wrap gap-1.5">
              {verifiedSteels.map((s) => {
                const active = s.id === selectedSteel.id;
                const shortName = s.id === 'c80' ? 'SK85' : s.primaryName;
                return (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => handleSelectSteel(s.id)}
                    className={`rounded-md border px-2.5 py-1 font-mono text-[11px] font-semibold transition-all ${
                      active
                        ? 'border-orange-500 bg-orange-500 text-white shadow-xs'
                        : 'border-slate-200 bg-slate-50 text-slate-700 hover:border-orange-500/60 hover:text-orange-600 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-300 dark:hover:text-orange-400'
                    }`}
                  >
                    {shortName}
                  </button>
                );
              })}
            </div>
          </section>

          {/* 2. Quenching Medium & Cooling Rate / Section Controls */}
          <section className="space-y-4 rounded-xl border border-slate-200/90 bg-white p-4 dark:border-slate-800/90 dark:bg-slate-900/80">
            {/* Quench Medium Presets */}
            <div>
              <div className="mb-2 text-xs font-bold uppercase tracking-wide text-slate-800 dark:text-slate-200">
                {t.simulator.quenchMediumLabel}
              </div>
              <div className="grid grid-cols-2 gap-2">
                {mediumButtons.map(({ key, label, icon: Icon }) => {
                  const isActive = activeMedium === key;
                  return (
                    <button
                      key={key}
                      type="button"
                      onClick={() => handleSelectMedium(key)}
                      className={`flex items-center justify-center gap-1.5 rounded-lg border px-2.5 py-2 text-xs font-semibold transition-all ${
                        isActive
                          ? 'border-orange-500 bg-orange-500 text-white shadow-xs'
                          : 'border-slate-200 bg-slate-50 text-slate-700 hover:border-orange-500/50 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-300'
                      }`}
                    >
                      <Icon className="h-3.5 w-3.5 shrink-0" />
                      <span>{label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Logarithmic Cooling Rate Slider */}
            <div className="border-t border-slate-200/80 pt-3.5 dark:border-slate-800">
              <div className="mb-1.5 flex items-center justify-between gap-2">
                <label
                  htmlFor="cct-rate-slider"
                  className="text-xs font-semibold text-slate-800 dark:text-slate-200"
                >
                  {t.simulator.coolingRateLabel}
                </label>
                <span className="rounded border border-orange-500/40 bg-orange-500/10 px-2 py-0.5 font-mono text-xs font-bold text-orange-600 tabular-nums dark:text-orange-400">
                  {formatCoolingRate(coolingRate)}
                </span>
              </div>

              <input
                id="cct-rate-slider"
                type="range"
                min={0}
                max={1000}
                step={2}
                value={rateToSlider(coolingRate)}
                onChange={(e) => handleRateSliderChange(Number(e.target.value))}
                className="h-2 w-full cursor-pointer accent-orange-500"
              />
              <div className="mt-1 flex justify-between font-mono text-[10px] text-slate-400">
                <span>0.05 °C/s</span>
                <span>1 °C/s</span>
                <span>25 °C/s</span>
                <span>300 °C/s</span>
              </div>

              {/* Quick Exact Rate Snaps */}
              <div className="mt-2.5 flex flex-wrap gap-1.5">
                {quickRates.map((r) => (
                  <button
                    key={r}
                    type="button"
                    onClick={() => handleQuickRate(r)}
                    className={`rounded border px-2 py-0.5 font-mono text-[10.5px] font-semibold transition-colors ${
                      Math.abs(coolingRate - r) < 0.01
                        ? 'border-orange-500 bg-orange-500/15 text-orange-600 dark:text-orange-300'
                        : 'border-slate-200 bg-slate-50 text-slate-600 hover:border-slate-300 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-400'
                    }`}
                  >
                    {r} °C/s
                  </button>
                ))}
              </div>
            </div>

            {/* Section Diameter / Thickness Slider */}
            <div className="border-t border-slate-200/80 pt-3.5 dark:border-slate-800">
              <div className="mb-1.5 flex items-center justify-between gap-2">
                <label
                  htmlFor="cct-section-slider"
                  className="text-xs font-semibold text-slate-800 dark:text-slate-200"
                >
                  {t.simulator.sectionSizeLabel}
                </label>
                <span className="font-mono text-xs font-bold text-slate-900 tabular-nums dark:text-white">
                  Ø / T = {sectionMm} mm
                </span>
              </div>
              <input
                id="cct-section-slider"
                type="range"
                min={5}
                max={200}
                step={5}
                value={sectionMm}
                onChange={(e) => handleSectionChange(Number(e.target.value))}
                className="h-2 w-full cursor-pointer accent-orange-500"
              />
              <div className="mt-1 flex justify-between font-mono text-[10px] text-slate-400">
                <span>5 mm</span>
                <span>50 mm</span>
                <span>100 mm</span>
                <span>200 mm</span>
              </div>
            </div>

            {/* Optional Post-Quench Tempering Control */}
            <div className="border-t border-slate-200/80 pt-3.5 dark:border-slate-800">
              <div className="flex items-center justify-between gap-2">
                <label
                  htmlFor="cct-temper-toggle"
                  className="flex cursor-pointer items-center gap-2 text-xs font-semibold text-slate-800 dark:text-slate-200"
                >
                  <Flame className="h-3.5 w-3.5 text-amber-500" />
                  <span>{t.simulator.temperToggleLabel}</span>
                </label>
                <input
                  id="cct-temper-toggle"
                  type="checkbox"
                  checked={temperEnabled}
                  onChange={(e) => setTemperEnabled(e.target.checked)}
                  className="h-4 w-4 cursor-pointer rounded accent-orange-500"
                />
              </div>

              {temperEnabled && (
                <div className="mt-3 rounded-lg border border-amber-500/30 bg-amber-500/[0.06] p-3 dark:bg-amber-500/[0.08]">
                  <div className="mb-1.5 flex items-center justify-between text-xs">
                    <span className="text-slate-600 dark:text-slate-300">
                      {t.simulator.temperTempLabel}
                    </span>
                    <span className="font-mono font-bold text-amber-600 tabular-nums dark:text-amber-400">
                      {temperTempC} °C
                    </span>
                  </div>
                  <input
                    id="cct-temper-slider"
                    type="range"
                    min={150}
                    max={650}
                    step={10}
                    value={temperTempC}
                    onChange={(e) => setTemperTempC(Number(e.target.value))}
                    className="h-1.5 w-full cursor-pointer accent-amber-500"
                  />
                  <div className="mt-1 flex justify-between font-mono text-[10px] text-slate-400">
                    <span>150 °C</span>
                    <span>300 °C</span>
                    <span>500 °C</span>
                    <span>650 °C</span>
                  </div>
                </div>
              )}
            </div>
          </section>
        </aside>

        {/* RIGHT COLUMN: CCT Diagram & Phase/Hardness Predictions (8 cols on desktop) */}
        <main className="space-y-4 lg:col-span-8">
          {/* Header Telemetry Strip */}
          <section className="rounded-xl border border-slate-200/90 bg-white p-4 dark:border-slate-800/90 dark:bg-slate-900/80">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="font-mono text-xl font-bold text-slate-950 sm:text-2xl dark:text-white">
                    {spec.displayLabel}
                  </h2>
                  <span
                    className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-xs font-semibold ${
                      spec.sourceType === 'verified'
                        ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400'
                        : 'border-amber-500/40 bg-amber-500/10 text-amber-700 dark:text-amber-400'
                    }`}
                  >
                    {spec.sourceType === 'verified' ? (
                      <BadgeCheck className="h-3.5 w-3.5" />
                    ) : (
                      <AlertTriangle className="h-3.5 w-3.5" />
                    )}
                    {spec.sourceType === 'verified'
                      ? t.simulator.verifiedCctBadge
                      : t.simulator.estimatedCctBadge}
                  </span>
                </div>
                {spec.applicable && (
                  <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                    {spec.sourceNote[lang]}
                  </p>
                )}
              </div>

              {spec.applicable && (
                <div className="flex flex-wrap items-center gap-2 font-mono text-[11px]">
                  <span className="rounded border border-slate-200 bg-slate-50 px-2 py-1 text-slate-700 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-300">
                    T<sub>aus</sub>: <strong className="text-orange-500">{spec.austenitizeTempC} °C</strong>
                  </span>
                  <span className="rounded border border-slate-200 bg-slate-50 px-2 py-1 text-slate-700 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-300">
                    Ac1: <strong>{spec.ac1} °C</strong>
                  </span>
                  <span className="rounded border border-slate-200 bg-slate-50 px-2 py-1 text-slate-700 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-300">
                    Ms: <strong className="text-sky-500">{spec.ms} °C</strong>
                  </span>
                </div>
              )}
            </div>

            {/* Mandatory Orange Warning Banner for Estimated Illustrative CCT Diagrams */}
            {spec.applicable && spec.sourceType === 'estimated' && (
              <div className="mt-3 flex items-start gap-2 rounded-lg border border-orange-500/45 bg-orange-500/10 px-3 py-2 text-xs font-medium text-orange-800 dark:border-orange-500/40 dark:bg-orange-500/[0.14] dark:text-orange-300">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-orange-500" />
                <span>{t.simulator.estimatedCctWarning}</span>
              </div>
            )}
          </section>

          {/* Non-Applicable Steel Guard Notice OR Live CCT SVG + Prediction Panel */}
          {!spec.applicable || !outcome ? (
            <section className="rounded-xl border border-dashed border-sky-500/40 bg-white p-8 text-center dark:bg-slate-900/70">
              <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-xl border border-sky-500/30 bg-sky-500/10 text-sky-500">
                <Info className="h-6 w-6" />
              </div>
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                {t.simulator.nonApplicableTitle}
              </h3>
              <p className="mx-auto mt-2 max-w-xl text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                {spec.nonApplicableReason?.[lang]}
              </p>
              <div className="mt-5 flex flex-wrap justify-center gap-2">
                {verifiedSteels.map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => handleSelectSteel(s.id)}
                    className="rounded-lg border border-orange-500/40 bg-orange-500/10 px-3 py-1.5 font-mono text-xs font-semibold text-orange-600 transition-colors hover:bg-orange-500 hover:text-white dark:text-orange-400"
                  >
                    {s.id === 'c80' ? 'SK85' : s.primaryName}
                  </button>
                ))}
              </div>
            </section>
          ) : (
            <>
              {/* Interactive Glowing CCT SVG Canvas */}
              <CctDiagramChart
                spec={spec}
                outcome={outcome}
                coolingRateCPerSec={coolingRate}
              />

              {/* Prediction Telemetry Panel: Phase Stacked Bar + Hardness + Remarks */}
              <section className="space-y-4 rounded-xl border border-slate-200/90 bg-white p-4 sm:p-5 dark:border-slate-800/90 dark:bg-slate-900/80">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-slate-100">
                    <Layers className="h-4 w-4 text-orange-500" />
                    {t.simulator.resultsTitle}
                  </h3>
                  <span className="rounded-md border border-sky-500/35 bg-sky-500/10 px-2.5 py-0.5 font-mono text-xs font-bold text-sky-700 dark:text-sky-300">
                    {outcome.microstructureLabel[lang]}
                  </span>
                </div>

                {/* Stacked Phase Bar */}
                <div>
                  <div className="mb-1.5 text-xs font-medium text-slate-500 dark:text-slate-400">
                    {t.simulator.phaseDistributionTitle}
                  </div>
                  <div className="flex h-5 w-full overflow-hidden rounded-lg bg-slate-200 ring-1 ring-inset ring-slate-300/60 dark:bg-slate-950 dark:ring-slate-800">
                    {outcome.phases.martensite > 0 && (
                      <div
                        style={{ width: `${outcome.phases.martensite}%` }}
                        title={`${t.simulator.phases.martensite}: ${outcome.phases.martensite}%`}
                        className="flex items-center justify-center bg-orange-500 font-mono text-[10px] font-bold text-white transition-all duration-200"
                      >
                        {outcome.phases.martensite >= 12 ? `${outcome.phases.martensite}%` : ''}
                      </div>
                    )}
                    {outcome.phases.bainite > 0 && (
                      <div
                        style={{ width: `${outcome.phases.bainite}%` }}
                        title={`${t.simulator.phases.bainite}: ${outcome.phases.bainite}%`}
                        className="flex items-center justify-center bg-emerald-500 font-mono text-[10px] font-bold text-white transition-all duration-200"
                      >
                        {outcome.phases.bainite >= 12 ? `${outcome.phases.bainite}%` : ''}
                      </div>
                    )}
                    {outcome.phases.pearliteFerrite > 0 && (
                      <div
                        style={{ width: `${outcome.phases.pearliteFerrite}%` }}
                        title={`${t.simulator.phases.pearliteFerrite}: ${outcome.phases.pearliteFerrite}%`}
                        className="flex items-center justify-center bg-sky-500 font-mono text-[10px] font-bold text-white transition-all duration-200"
                      >
                        {outcome.phases.pearliteFerrite >= 12
                          ? `${outcome.phases.pearliteFerrite}%`
                          : ''}
                      </div>
                    )}
                    {outcome.phases.retainedAustenite > 0 && (
                      <div
                        style={{ width: `${outcome.phases.retainedAustenite}%` }}
                        title={`${t.simulator.phases.retainedAustenite}: ${outcome.phases.retainedAustenite}%`}
                        className="flex items-center justify-center bg-violet-500 font-mono text-[10px] font-bold text-white transition-all duration-200"
                      >
                        {outcome.phases.retainedAustenite >= 12
                          ? `${outcome.phases.retainedAustenite}%`
                          : ''}
                      </div>
                    )}
                  </div>

                  {/* Phase Percentages Grid */}
                  <div className="mt-2.5 grid grid-cols-2 gap-2 sm:grid-cols-4">
                    {[
                      {
                        label: t.simulator.phases.martensite,
                        val: outcome.phases.martensite,
                        dot: 'bg-orange-500',
                      },
                      {
                        label: t.simulator.phases.bainite,
                        val: outcome.phases.bainite,
                        dot: 'bg-emerald-500',
                      },
                      {
                        label: t.simulator.phases.pearliteFerrite,
                        val: outcome.phases.pearliteFerrite,
                        dot: 'bg-sky-500',
                      },
                      {
                        label: t.simulator.phases.retainedAustenite,
                        val: outcome.phases.retainedAustenite,
                        dot: 'bg-violet-500',
                      },
                    ].map((p) => (
                      <div
                        key={p.label}
                        className="flex items-center justify-between rounded-lg border border-slate-200/80 bg-slate-50 px-2.5 py-2 dark:border-slate-800 dark:bg-slate-950/70"
                      >
                        <span className="flex items-center gap-1.5 text-[11px] font-medium text-slate-600 dark:text-slate-300">
                          <span className={`h-2.5 w-2.5 rounded-full ${p.dot}`} />
                          {p.label}
                        </span>
                        <span className="font-mono text-xs font-bold text-slate-950 tabular-nums dark:text-white">
                          {p.val}%
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Predicted Hardness Cards (HRC & ASTM E140 HB) */}
                <div
                  className={`grid grid-cols-1 gap-3 ${temperEnabled ? 'sm:grid-cols-2' : ''}`}
                >
                  <div className="rounded-xl border border-orange-500/35 bg-orange-500/[0.06] p-3.5 dark:bg-orange-500/[0.09]">
                    <div className="flex items-center gap-1.5 text-xs font-semibold text-orange-700 dark:text-orange-300">
                      <Gauge className="h-3.5 w-3.5" />
                      {t.simulator.asQuenchedHardnessLabel}
                    </div>
                    <div className="mt-1.5 flex flex-wrap items-baseline gap-3 font-mono">
                      <span className="text-2xl font-bold text-slate-950 tabular-nums dark:text-white">
                        {outcome.asQuenchedHrc !== null
                          ? `${outcome.asQuenchedHrc.toFixed(1)} HRC`
                          : `${outcome.asQuenchedHb} HB`}
                      </span>
                      {outcome.asQuenchedHrc !== null && outcome.asQuenchedHb !== null && (
                        <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                          ≈ {outcome.asQuenchedHb} HB (ASTM E140)
                        </span>
                      )}
                    </div>
                  </div>

                  {temperEnabled && (
                    <div className="rounded-xl border border-amber-500/40 bg-amber-500/[0.08] p-3.5 dark:bg-amber-500/[0.10]">
                      <div className="flex items-center gap-1.5 text-xs font-semibold text-amber-800 dark:text-amber-300">
                        <Flame className="h-3.5 w-3.5" />
                        {t.simulator.temperedHardnessLabel} ({temperTempC} °C)
                      </div>
                      <div className="mt-1.5 flex flex-wrap items-baseline gap-3 font-mono">
                        <span className="text-2xl font-bold text-amber-700 tabular-nums dark:text-amber-300">
                          {outcome.temperedHrc !== null
                            ? `${outcome.temperedHrc.toFixed(1)} HRC`
                            : `${outcome.temperedHb} HB`}
                        </span>
                        {outcome.temperedHrc !== null && outcome.temperedHb !== null && (
                          <span className="text-xs font-semibold text-amber-800/70 dark:text-amber-300/75">
                            ≈ {outcome.temperedHb} HB (ASTM E140)
                          </span>
                        )}
                      </div>
                    </div>
                  )}
                </div>

                {/* Contextual Engineering Remarks */}
                {outcome.remarks.length > 0 && (
                  <div className="space-y-2 border-t border-slate-200/80 pt-3 dark:border-slate-800">
                    <div className="text-xs font-bold uppercase tracking-wide text-slate-600 dark:text-slate-400">
                      {t.simulator.remarksTitle}
                    </div>
                    {outcome.remarks.map((rem, idx) => {
                      const styleMap = {
                        success:
                          'border-emerald-500/35 bg-emerald-500/[0.08] text-emerald-900 dark:text-emerald-200',
                        info: 'border-sky-500/35 bg-sky-500/[0.08] text-sky-900 dark:text-sky-200',
                        warning:
                          'border-amber-500/45 bg-amber-500/10 text-amber-900 dark:text-amber-200',
                        danger:
                          'border-rose-500/45 bg-rose-500/10 text-rose-900 dark:text-rose-200',
                      }[rem.level];
                      const Icon =
                        rem.level === 'success'
                          ? CheckCircle2
                          : rem.level === 'danger'
                            ? ShieldAlert
                            : rem.level === 'warning'
                              ? AlertTriangle
                              : Info;
                      return (
                        <div
                          key={idx}
                          className={`flex items-start gap-2 rounded-lg border px-3 py-2 text-xs leading-relaxed ${styleMap}`}
                        >
                          <Icon className="mt-0.5 h-4 w-4 shrink-0" />
                          <span>{rem.text[lang]}</span>
                        </div>
                      );
                    })}
                  </div>
                )}
              </section>
            </>
          )}
        </main>
      </div>
    </div>
  );
}
