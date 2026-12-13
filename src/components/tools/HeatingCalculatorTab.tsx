import { AlertTriangle, Ban, Check, Clock, FileCheck2, Flame, Info, Printer, ShieldAlert, Thermometer } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useLanguage } from '../../context/LanguageContext';
import type { SteelGrade } from '../../types/steel';
import {
  checkHardenabilityLimit,
  checkVacuumFurnaceCompatibility,
} from '../../utils/heatTreatmentRules';
import {
  calculateHeatingTime,
  formatMinutesToDuration,
  type AppliedHeatingPlan,
  type FurnaceType,
  type PartShape,
} from '../../utils/heatingCalculator';

interface HeatingCalculatorTabProps {
  steels: SteelGrade[];
  initialSteelId?: string | null;
  appliedHeatingPlans: Record<string, AppliedHeatingPlan>;
  onApplyHeatingPlan: (plan: AppliedHeatingPlan) => void;
  onApplyAndPreviewA4: (plan: AppliedHeatingPlan) => void;
}

export function HeatingCalculatorTab({
  steels,
  initialSteelId,
  appliedHeatingPlans,
  onApplyHeatingPlan,
  onApplyAndPreviewA4,
}: HeatingCalculatorTabProps) {
  const { lang, t } = useLanguage();
  const resolvedInitialId =
    initialSteelId && steels.some((s) => s.id === initialSteelId)
      ? initialSteelId
      : steels[0]?.id || '';
  const initialPlan = appliedHeatingPlans[resolvedInitialId];

  const [steelId, setSteelId] = useState<string>(resolvedInitialId);
  const [shape, setShape] = useState<PartShape>(initialPlan?.geometry ?? 'round');
  const [thicknessMm, setThicknessMm] = useState<number>(initialPlan?.dimensionMm ?? 30);
  const [furnace, setFurnace] = useState<FurnaceType>(initialPlan?.furnaceType ?? 'box');
  const [justApplied, setJustApplied] = useState(false);
  const feedbackTimerRef = useRef<number | null>(null);
  const appliedPlansRef = useRef(appliedHeatingPlans);
  appliedPlansRef.current = appliedHeatingPlans;

  // Sync whenever modal is opened for a specific steel grade
  useEffect(() => {
    if (initialSteelId && steels.some((s) => s.id === initialSteelId)) {
      setSteelId(initialSteelId);
      const saved = appliedPlansRef.current[initialSteelId];
      if (saved) {
        setShape(saved.geometry);
        setThicknessMm(saved.dimensionMm);
        setFurnace(saved.furnaceType);
      }
    }
  }, [initialSteelId, steels]);

  // Clear applied badge feedback if user tweaks parameters or switches steel
  useEffect(() => {
    setJustApplied(false);
  }, [steelId, shape, thicknessMm, furnace]);

  useEffect(() => {
    return () => {
      if (feedbackTimerRef.current !== null) {
        window.clearTimeout(feedbackTimerRef.current);
      }
    };
  }, []);

  const selectedSteel = useMemo(
    () => steels.find((s) => s.id === steelId) ?? steels[0],
    [steels, steelId]
  );

  const vacuumCheck = useMemo(
    () => checkVacuumFurnaceCompatibility(selectedSteel),
    [selectedSteel]
  );

  // If user switches to a steel where Vacuum N2 is blocked while Vacuum was selected, snap back to Box
  useEffect(() => {
    if (furnace === 'vacuum' && vacuumCheck.blocked) {
      setFurnace('box');
    }
  }, [furnace, vacuumCheck.blocked]);

  const hardenabilityCheck = useMemo(
    () => checkHardenabilityLimit(selectedSteel, thicknessMm),
    [selectedSteel, thicknessMm]
  );

  const result = useMemo(
    () =>
      calculateHeatingTime({
        steel: selectedSteel,
        shape,
        thicknessMm,
        furnace,
      }),
    [selectedSteel, shape, thicknessMm, furnace]
  );

  const buildCurrentPlan = (): AppliedHeatingPlan => ({
    steelId: selectedSteel.id,
    geometry: shape,
    dimensionMm: Math.max(1, Math.min(500, Number.isFinite(thicknessMm) ? thicknessMm : 30)),
    furnaceType: furnace,
    heatingMinutes: result.heatingMinutes,
    soakingMinutes: result.soakingMinutes,
    totalMinutes: result.totalMinutes,
    preheatLevel: result.preheatLevel,
    preheatWarning: result.preheatLevel !== 'none',
    decarburizationWarning: result.decarburizationWarning,
  });

  const handleApplyOnly = () => {
    onApplyHeatingPlan(buildCurrentPlan());
    setJustApplied(true);
    if (feedbackTimerRef.current !== null) {
      window.clearTimeout(feedbackTimerRef.current);
    }
    feedbackTimerRef.current = window.setTimeout(() => {
      setJustApplied(false);
    }, 2000);
  };

  const handleApplyAndPreview = () => {
    onApplyAndPreviewA4(buildCurrentPlan());
  };

  const furnaces: { key: FurnaceType; label: string }[] = [
    { key: 'box', label: t.tools.heating.furnaces.box },
    { key: 'salt', label: t.tools.heating.furnaces.salt },
    { key: 'vacuum', label: t.tools.heating.furnaces.vacuum },
  ];

  return (
    <div className="space-y-4">
      <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-400">
        {t.tools.heating.subtitle}
      </p>

      {/* Input Grid */}
      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
        {/* 1. Steel Grade Selector */}
        <div className="sm:col-span-2">
          <div className="mb-1.5 flex items-center justify-between gap-2">
            <label
              htmlFor="heating-steel-select"
              className="text-xs font-semibold text-slate-800 dark:text-slate-200"
            >
              {t.tools.heating.steelLabel}
            </label>
            <span className="rounded border border-orange-500/30 bg-orange-500/10 px-2 py-0.5 font-mono text-[10px] font-semibold text-orange-600 dark:text-orange-400">
              {t.tools.heating.classes[result.thermalClass]}
            </span>
          </div>
          <select
            id="heating-steel-select"
            value={selectedSteel.id}
            onChange={(e) => setSteelId(e.target.value)}
            className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-900 focus:border-orange-500 focus:ring-2 focus:ring-orange-500/20 focus:outline-none sm:text-sm dark:border-slate-800 dark:bg-slate-950 dark:text-slate-100"
          >
            {steels.map((s) => (
              <option key={s.id} value={s.id}>
                {s.primaryName} ({s.standards.aisi}) — {t.categories[s.category]}
              </option>
            ))}
          </select>
        </div>

        {/* 2. Geometry Toggle */}
        <div>
          <span className="mb-1.5 block text-xs font-semibold text-slate-800 dark:text-slate-200">
            {t.tools.heating.shapeLabel}
          </span>
          <div className="grid grid-cols-1 gap-1.5">
            <button
              type="button"
              onClick={() => setShape('round')}
              className={`rounded-lg border px-3 py-2 text-left text-xs font-medium transition-colors ${
                shape === 'round'
                  ? 'border-orange-500 bg-orange-500/10 text-orange-700 dark:text-orange-300'
                  : 'border-slate-200 bg-slate-50 text-slate-600 hover:border-slate-300 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-400'
              }`}
            >
              {t.tools.heating.shapeRound}
            </button>
            <button
              type="button"
              onClick={() => setShape('flat')}
              className={`rounded-lg border px-3 py-2 text-left text-xs font-medium transition-colors ${
                shape === 'flat'
                  ? 'border-orange-500 bg-orange-500/10 text-orange-700 dark:text-orange-300'
                  : 'border-slate-200 bg-slate-50 text-slate-600 hover:border-slate-300 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-400'
              }`}
            >
              {t.tools.heating.shapeFlat}
            </button>
          </div>
        </div>

        {/* 3. Section Thickness */}
        <div>
          <label
            htmlFor="heating-thickness-input"
            className="mb-1.5 block text-xs font-semibold text-slate-800 dark:text-slate-200"
          >
            {shape === 'round'
              ? t.tools.heating.thicknessLabelRound
              : t.tools.heating.thicknessLabelFlat}
          </label>
          <div className="rounded-lg border border-slate-200 bg-slate-50/80 p-2.5 dark:border-slate-800 dark:bg-slate-950/80">
            <div className="relative flex items-center">
              <input
                id="heating-thickness-input"
                type="number"
                min={1}
                max={500}
                value={thicknessMm}
                onChange={(e) => setThicknessMm(Math.max(1, Number(e.target.value) || 0))}
                className="w-full rounded-md border border-slate-200 bg-white py-1.5 pr-11 pl-3 font-mono text-base font-bold text-slate-950 tabular-nums focus:border-orange-500 focus:ring-2 focus:ring-orange-500/20 focus:outline-none dark:border-slate-800 dark:bg-slate-900 dark:text-white"
              />
              <span className="pointer-events-none absolute right-3 font-mono text-xs font-semibold text-slate-400">
                mm
              </span>
            </div>
            <input
              type="range"
              min={5}
              max={200}
              step={5}
              value={Math.min(200, thicknessMm)}
              onChange={(e) => setThicknessMm(Number(e.target.value))}
              aria-label="Section thickness slider"
              className="mt-2.5 h-1.5 w-full cursor-pointer accent-orange-500"
            />
          </div>
        </div>

        {/* 4. Furnace Type */}
        <div className="sm:col-span-2">
          <span className="mb-1.5 block text-xs font-semibold text-slate-800 dark:text-slate-200">
            {t.tools.heating.furnaceLabel}
          </span>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
            {furnaces.map((f) => {
              const isBlocked = f.key === 'vacuum' && vacuumCheck.blocked;
              return (
                <button
                  key={f.key}
                  type="button"
                  disabled={isBlocked}
                  title={isBlocked && vacuumCheck.reason ? vacuumCheck.reason[lang] : undefined}
                  onClick={() => !isBlocked && setFurnace(f.key)}
                  className={`flex flex-col items-center justify-center rounded-lg border px-3 py-2 text-center text-xs font-medium transition-colors ${
                    isBlocked
                      ? 'cursor-not-allowed border-rose-500/35 bg-rose-500/[0.06] text-slate-400 opacity-75 dark:border-rose-500/30 dark:bg-rose-950/30 dark:text-slate-500'
                      : furnace === f.key
                        ? 'border-orange-500 bg-orange-500 text-white shadow-xs'
                        : 'border-slate-200 bg-slate-50 text-slate-600 hover:border-slate-300 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-400'
                  }`}
                >
                  <span className="flex items-center gap-1">
                    {isBlocked && <Ban className="h-3 w-3 text-rose-500" />}
                    <span>{f.label}</span>
                  </span>
                  {isBlocked && (
                    <span className="mt-0.5 text-[10px] font-semibold text-rose-600 dark:text-rose-400">
                      {t.processSheet.vacuumBlockedBadge}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
          {vacuumCheck.blocked && vacuumCheck.reason && (
            <p className="mt-1.5 flex items-start gap-1.5 text-[11px] text-rose-600 dark:text-rose-400">
              <Ban className="mt-0.5 h-3.5 w-3.5 shrink-0" />
              <span>{vacuumCheck.reason[lang]}</span>
            </p>
          )}
        </div>
      </div>

      {/* Results Telemetry Panel */}
      <div className="rounded-xl border border-slate-200 bg-slate-50/80 p-4 dark:border-slate-800 dark:bg-slate-950/80">
        {result.targetTempRangeC && (
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-slate-200/80 pb-2.5 text-xs dark:border-slate-800">
            <span className="flex items-center gap-1.5 text-slate-600 dark:text-slate-400">
              <Thermometer className="h-3.5 w-3.5 text-orange-500" />
              {result.nonHardenableNote === 'austenitic'
                ? t.tools.heating.targetTempSolutionLabel
                : result.nonHardenableNote === 'low_carbon'
                  ? t.tools.heating.targetTempReferenceLabel
                  : t.tools.heating.targetTempLabel}
              :
            </span>
            <span className="font-mono font-bold text-orange-600 tabular-nums dark:text-orange-400">
              {result.targetTempRangeC[0]}–{result.targetTempRangeC[1]} °C
            </span>
          </div>
        )}

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div className="rounded-lg border border-slate-200 bg-white p-3 dark:border-slate-800 dark:bg-slate-900/90">
            <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
              {t.tools.heating.heatingTimeLabel}
            </div>
            <div className="mt-1 font-mono text-2xl font-bold text-slate-950 tabular-nums dark:text-white">
              {result.heatingMinutes}{' '}
              <span className="text-xs font-medium text-slate-400">
                {t.tools.heating.minutesUnit}
              </span>
            </div>
            <div className="mt-0.5 font-mono text-[11px] text-slate-500 dark:text-slate-400">
              ≈ {formatMinutesToDuration(result.heatingMinutes, lang)}
            </div>
          </div>

          <div className="rounded-lg border border-slate-200 bg-white p-3 dark:border-slate-800 dark:bg-slate-900/90">
            <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
              {t.tools.heating.soakingTimeLabel}
            </div>
            <div className="mt-1 font-mono text-2xl font-bold text-slate-950 tabular-nums dark:text-white">
              {result.soakingMinutes}{' '}
              <span className="text-xs font-medium text-slate-400">
                {t.tools.heating.minutesUnit}
              </span>
            </div>
            <div className="mt-0.5 font-mono text-[11px] text-slate-500 dark:text-slate-400">
              ≈ {formatMinutesToDuration(result.soakingMinutes, lang)}
            </div>
            <p className="mt-1 text-[10px] leading-snug text-slate-500 dark:text-slate-400">
              {selectedSteel.id === 'skd11'
                ? t.tools.heating.soakingNoteSkd11
                : t.tools.heating.soakingNote}
            </p>
          </div>

          <div className="rounded-lg border border-orange-500/40 bg-orange-500/[0.08] p-3 dark:border-orange-500/40 dark:bg-orange-500/[0.12]">
            <div className="flex items-center gap-1 text-[11px] font-semibold text-orange-700 dark:text-orange-300">
              <Clock className="h-3.5 w-3.5 shrink-0" />
              <span>{t.tools.heating.totalTimeLabel}</span>
            </div>
            <div className="mt-1 font-mono text-2xl font-bold text-orange-600 tabular-nums dark:text-orange-400">
              {result.totalMinutes}{' '}
              <span className="text-xs font-medium text-orange-500/80">
                {t.tools.heating.minutesUnit}
              </span>
            </div>
            <div className="mt-0.5 font-mono text-[11px] font-semibold text-orange-700/90 dark:text-orange-300">
              {formatMinutesToDuration(result.totalMinutes, lang)}
            </div>
            <p className="mt-1 text-[10px] leading-snug text-orange-800/80 dark:text-orange-300/85">
              *{t.tools.heating.totalTimeSubnote}
            </p>
          </div>
        </div>

        <div className="mt-2.5 flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
          <span>{t.tools.heating.rateLabel}:</span>
          <span className="font-mono font-semibold text-slate-700 dark:text-slate-300">
            {result.rateMinPerMm.toFixed(2)} {t.tools.heating.minutesUnit}/mm
          </span>
        </div>
      </div>

      {/* All Safety & Metallurgical Warnings Placed ABOVE Apply / Preview Actions */}
      {hardenabilityCheck.exceeded && hardenabilityCheck.warning && (
        <div className="flex items-start gap-2.5 rounded-xl border border-red-500/45 bg-red-500/10 p-3.5 text-xs leading-relaxed text-red-900 dark:border-red-500/40 dark:bg-red-500/[0.14] dark:text-red-200">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-red-500" />
          <p>{hardenabilityCheck.warning[lang]}</p>
        </div>
      )}

      {furnace === 'salt' && (
        <div className="flex items-start gap-2.5 rounded-xl border border-red-500/50 bg-red-500/10 p-3.5 text-xs text-red-950 dark:border-red-500/45 dark:bg-red-500/[0.14] dark:text-red-200">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-red-500" />
          <div className="space-y-1">
            <div className="font-semibold">{t.tools.heating.saltBathTitle}</div>
            <p className="leading-relaxed opacity-95">{t.tools.heating.saltBathDesc}</p>
          </div>
        </div>
      )}

      {result.nonHardenableNote !== 'none' && (
        <div className="flex items-start gap-2.5 rounded-xl border border-sky-500/35 bg-sky-500/[0.08] p-3.5 text-xs leading-relaxed text-sky-900 dark:border-sky-400/30 dark:bg-sky-500/[0.12] dark:text-sky-200">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-sky-500 dark:text-sky-400" />
          <p>
            {result.nonHardenableNote === 'low_carbon'
              ? t.tools.heating.lowCarbonInfo
              : t.tools.heating.austeniticInfo}
          </p>
        </div>
      )}

      {result.preheatLevel !== 'none' && (
        <div className="flex items-start gap-2.5 rounded-xl border border-amber-500/45 bg-amber-500/10 p-3.5 text-xs text-amber-900 dark:border-amber-500/40 dark:bg-amber-500/[0.12] dark:text-amber-200">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-500" />
          <div className="space-y-1">
            <div className="font-semibold">
              {result.preheatLevel === 'double'
                ? t.tools.heating.preheatTitleDouble
                : t.tools.heating.preheatTitleSingle}
            </div>
            <p className="leading-relaxed opacity-90">
              {result.preheatLevel === 'double'
                ? t.tools.heating.preheatDescDouble
                : t.tools.heating.preheatDescSingle}
            </p>
            {result.preheatReason !== 'none' && (
              <p className="font-mono text-[11px] font-medium text-amber-700 dark:text-amber-300">
                {t.tools.heating.preheatReasons[result.preheatReason]}
              </p>
            )}
          </div>
        </div>
      )}

      {result.decarburizationWarning && (
        <div className="flex items-start gap-2.5 rounded-xl border border-rose-500/40 bg-rose-500/[0.08] p-3.5 text-xs text-rose-900 dark:border-rose-500/35 dark:bg-rose-500/[0.12] dark:text-rose-200">
          <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-rose-500 dark:text-rose-400" />
          <div className="space-y-1">
            <div className="font-semibold">{t.tools.heating.decarbTitle}</div>
            <p className="leading-relaxed opacity-95">{t.tools.heating.decarbDesc}</p>
          </div>
        </div>
      )}

      {result.thermalClass === 'high_speed' && (
        <div className="flex items-start gap-2 rounded-lg border border-orange-500/30 bg-orange-500/[0.06] p-2.5 text-[11px] text-orange-800 dark:text-orange-300">
          <Flame className="mt-0.5 h-3.5 w-3.5 shrink-0 text-orange-500" />
          <span>{t.tools.heating.hssSoakNote}</span>
        </div>
      )}

      {/* Apply to A4 Process Sheet Actions (placed BELOW all warnings) */}
      <div className="grid grid-cols-1 gap-2 rounded-xl border border-slate-200 bg-slate-50/80 p-3 sm:grid-cols-2 dark:border-slate-800 dark:bg-slate-950/80">
        <button
          type="button"
          onClick={handleApplyOnly}
          className={`inline-flex items-center justify-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-semibold transition-all ${
            justApplied
              ? 'border-emerald-500/60 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
              : 'border-slate-200 bg-white text-slate-700 hover:border-orange-500/60 hover:text-orange-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:border-orange-500/60 dark:hover:text-orange-400'
          }`}
        >
          {justApplied ? (
            <Check className="h-3.5 w-3.5" />
          ) : (
            <FileCheck2 className="h-3.5 w-3.5 text-orange-500" />
          )}
          <span>
            {justApplied ? t.tools.heating.appliedFeedback : t.tools.heating.applyToSheet}
          </span>
        </button>

        <button
          type="button"
          onClick={handleApplyAndPreview}
          className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-orange-500 px-3 py-2 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-orange-600"
        >
          <Printer className="h-3.5 w-3.5" />
          <span>{t.tools.heating.applyAndPreviewA4}</span>
        </button>
      </div>

      {/* Reference Disclaimer */}
      <div className="flex items-start gap-2.5 rounded-lg border border-slate-200/80 bg-slate-50 p-3 text-[11px] leading-relaxed text-slate-600 dark:border-slate-800 dark:bg-slate-950/70 dark:text-slate-400">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-sky-500" />
        <p>{t.tools.heating.disclaimer}</p>
      </div>
    </div>
  );
}
