import {
  AlertTriangle,
  BadgeCheck,
  Ban,
  CheckCircle2,
  FileWarning,
  Flame,
  Printer,
  ShieldAlert,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { useLanguage } from '../../context/LanguageContext';
import type { HeatTreatmentRegime, SteelGrade } from '../../types/steel';
import {
  checkHardenabilityLimit,
  checkVacuumFurnaceCompatibility,
  evaluateHeatTreatmentGuardrails,
  formatRegimeDisplayName,
  formatSyncedRegimeHardness,
} from '../../utils/heatTreatmentRules';
import {
  calculateHeatingTime,
  formatMinutesToDuration,
  formatPartDimensionShort,
  type AppliedHeatingPlan,
  type FurnaceType,
  type PartShape,
} from '../../utils/heatingCalculator';
import { ProcessSheetPrintView } from './ProcessSheetPrintView';

interface ProcessSheetConfiguratorModalProps {
  steels: SteelGrade[];
  initialSteel: SteelGrade;
  appliedHeatingPlans: Record<string, AppliedHeatingPlan>;
  onSaveHeatingPlan: (plan: AppliedHeatingPlan) => void;
  onSelectSteel?: (steelId: string) => void;
  onSelectedRegimeChange?: (steelId: string, regimeId: string) => void;
  startInPreview?: boolean;
  isOpen: boolean;
  onClose: () => void;
}

export function ProcessSheetConfiguratorModal({
  steels,
  initialSteel,
  appliedHeatingPlans,
  onSaveHeatingPlan,
  onSelectSteel,
  onSelectedRegimeChange,
  startInPreview = false,
  isOpen,
  onClose,
}: ProcessSheetConfiguratorModalProps) {
  const { lang, t } = useLanguage();

  const [step, setStep] = useState<'configure' | 'preview'>(
    startInPreview ? 'preview' : 'configure'
  );
  const [steelId, setSteelId] = useState<string>(initialSteel.id);
  const [geometry, setGeometry] = useState<PartShape>('round');
  const [dimensionMm, setDimensionMm] = useState<number>(30);
  const [furnace, setFurnace] = useState<FurnaceType>('box');
  const [regimeId, setRegimeId] = useState<string>(initialSteel.regimes[0]?.id ?? '');
  const [customHardness, setCustomHardness] = useState<string>('');

  // Re-initialize form whenever modal opens
  useEffect(() => {
    if (!isOpen) return;
    const saved = appliedHeatingPlans[initialSteel.id];
    const defaultRegime =
      (saved?.regimeId && initialSteel.regimes.find((r) => r.id === saved.regimeId)?.id) ||
      initialSteel.regimes[0]?.id ||
      '';
    setSteelId(initialSteel.id);
    setGeometry(saved?.geometry ?? 'round');
    setDimensionMm(saved?.dimensionMm ?? 30);
    setFurnace(saved?.furnaceType ?? 'box');
    setRegimeId(defaultRegime);
    setCustomHardness(saved?.customHardnessRequirement ?? '');
    setStep(startInPreview ? 'preview' : 'configure');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, initialSteel.id, startInPreview]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  const selectedSteel = useMemo(
    () => steels.find((s) => s.id === steelId) ?? initialSteel,
    [steels, steelId, initialSteel]
  );

  const selectedRegime: HeatTreatmentRegime = useMemo(
    () =>
      selectedSteel.regimes.find((r) => r.id === regimeId) ?? selectedSteel.regimes[0],
    [selectedSteel, regimeId]
  );

  // When user picks another steel inside configurator, align regime & load any saved plan
  const handleSteelChange = (nextId: string) => {
    setSteelId(nextId);
    const nextSteel = steels.find((s) => s.id === nextId);
    if (!nextSteel) return;
    const saved = appliedHeatingPlans[nextId];
    const nextRegimeId =
      (saved?.regimeId && nextSteel.regimes.find((r) => r.id === saved.regimeId)?.id) ||
      nextSteel.regimes[0]?.id ||
      '';
    setRegimeId(nextRegimeId);
    if (saved) {
      setGeometry(saved.geometry);
      setDimensionMm(saved.dimensionMm);
      setFurnace(saved.furnaceType);
      setCustomHardness(saved.customHardnessRequirement ?? '');
    } else {
      setCustomHardness('');
      const nextRegime = nextSteel.regimes.find((r) => r.id === nextRegimeId);
      if (furnace === 'vacuum' && checkVacuumFurnaceCompatibility(nextSteel, nextRegime).blocked) {
        setFurnace('box');
      }
    }
  };

  const vacuumCompat = useMemo(
    () => checkVacuumFurnaceCompatibility(selectedSteel, selectedRegime),
    [selectedSteel, selectedRegime]
  );

  // Auto-snap off vacuum if switching to a hardening regime that disallows vacuum N2
  useEffect(() => {
    if (furnace === 'vacuum' && vacuumCompat.blocked) {
      setFurnace('box');
    }
  }, [furnace, vacuumCompat.blocked]);

  const safeDim = Math.max(1, Math.min(500, Number.isFinite(dimensionMm) ? dimensionMm : 30));

  const calcResult = useMemo(
    () =>
      calculateHeatingTime({
        steel: selectedSteel,
        shape: geometry,
        thicknessMm: safeDim,
        furnace,
      }),
    [selectedSteel, geometry, safeDim, furnace]
  );

  const guardrails = useMemo(
    () =>
      evaluateHeatTreatmentGuardrails({
        steel: selectedSteel,
        regime: selectedRegime,
        geometry,
        dimensionMm: safeDim,
        furnace,
      }),
    [selectedSteel, selectedRegime, geometry, safeDim, furnace]
  );

  const activePlan: AppliedHeatingPlan = useMemo(
    () => ({
      steelId: selectedSteel.id,
      regimeId: selectedRegime.id,
      geometry,
      dimensionMm: safeDim,
      furnaceType: furnace,
      heatingMinutes: calcResult.heatingMinutes,
      soakingMinutes: calcResult.soakingMinutes,
      totalMinutes: calcResult.totalMinutes,
      preheatLevel: calcResult.preheatLevel,
      preheatWarning: calcResult.preheatLevel !== 'none',
      decarburizationWarning: guardrails.decarburizationRequired,
      customHardnessRequirement: customHardness.trim() || undefined,
    }),
    [selectedSteel.id, selectedRegime.id, geometry, safeDim, furnace, calcResult, guardrails.decarburizationRequired, customHardness]
  );

  const handleOpenPreview = () => {
    if (!guardrails.canExport) return;
    onSaveHeatingPlan(activePlan);
    onSelectedRegimeChange?.(selectedSteel.id, selectedRegime.id);
    if (selectedSteel.id !== initialSteel.id) {
      onSelectSteel?.(selectedSteel.id);
    }
    setStep('preview');
  };

  const handlePrintNow = () => {
    onSaveHeatingPlan(activePlan);
    onSelectedRegimeChange?.(selectedSteel.id, selectedRegime.id);
    window.print();
  };

  if (!isOpen) return null;

  const furnaces: { key: FurnaceType; label: string }[] = [
    { key: 'box', label: t.tools.heating.furnaces.box },
    { key: 'salt', label: t.tools.heating.furnaces.salt },
    { key: 'vacuum', label: t.tools.heating.furnaces.vacuum },
  ];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="process-sheet-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-3 backdrop-blur-xs sm:p-5 print:hidden"
      onClick={onClose}
    >
      <div
        className="flex max-h-[93vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-slate-100 shadow-2xl dark:border-slate-800 dark:bg-slate-900"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Action Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-white px-5 py-3.5 dark:border-slate-800 dark:bg-slate-950">
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h2
                id="process-sheet-modal-title"
                className="flex items-center gap-2 text-sm font-semibold text-slate-950 sm:text-base dark:text-white"
              >
                {step === 'configure' ? (
                  <SlidersHorizontal className="h-4 w-4 text-orange-500" />
                ) : (
                  <Printer className="h-4 w-4 text-orange-500" />
                )}
                <span>
                  {step === 'configure'
                    ? `${t.processSheet.configTitle} — ${selectedSteel.primaryName}`
                    : lang === 'vi'
                      ? `Xem trước Phiếu công nghệ A4 — ${selectedSteel.primaryName}`
                      : `A4 Process Sheet Preview — ${selectedSteel.primaryName}`}
                </span>
              </h2>

              {step === 'preview' && (
                <span className="inline-flex items-center gap-1.5 rounded-full border border-orange-500/40 bg-orange-500/10 px-2.5 py-0.5 text-[11px] font-medium text-orange-700 dark:text-orange-300">
                  <Flame className="h-3 w-3 shrink-0 text-orange-500" />
                  <span>
                    {formatPartDimensionShort(geometry, safeDim)} •{' '}
                    {t.tools.heating.furnaces[furnace]}
                  </span>
                </span>
              )}
            </div>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              {step === 'configure'
                ? t.processSheet.configSubtitle
                : lang === 'vi'
                  ? 'Khổ A4 dọc (Portrait) • Duy nhất 1 chế độ mục tiêu đồng bộ • Chọn "Lưu dưới dạng PDF / Save as PDF"'
                  : 'A4 Portrait • Single synchronized target regime • Select "Save as PDF" in your browser print dialog'}
            </p>
          </div>

          <div className="flex items-center gap-2">
            {step === 'preview' ? (
              <>
                <button
                  type="button"
                  onClick={() => setStep('configure')}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 transition-colors hover:border-orange-500/60 hover:text-orange-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:text-orange-400"
                >
                  <SlidersHorizontal className="h-3.5 w-3.5" />
                  <span>{t.processSheet.configEditBtn}</span>
                </button>
                <button
                  type="button"
                  onClick={handlePrintNow}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-orange-500 px-3.5 py-2 text-xs font-semibold text-white shadow-sm transition-colors hover:bg-orange-600"
                >
                  <Printer className="h-3.5 w-3.5" />
                  <span>{lang === 'vi' ? 'In / Lưu PDF (A4)' : 'Print / Save PDF (A4)'}</span>
                </button>
              </>
            ) : (
              <button
                type="button"
                disabled={!guardrails.canExport}
                onClick={handleOpenPreview}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold shadow-sm transition-colors ${
                  guardrails.canExport
                    ? 'bg-orange-500 text-white hover:bg-orange-600'
                    : 'cursor-not-allowed bg-slate-300 text-slate-500 dark:bg-slate-800 dark:text-slate-500'
                }`}
              >
                <Printer className="h-3.5 w-3.5" />
                <span>{t.processSheet.configPreviewBtn}</span>
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label={t.compare.close}
              className="rounded-lg border border-slate-200 p-2 text-slate-500 transition-colors hover:border-slate-300 hover:text-slate-900 dark:border-slate-700 dark:text-slate-400 dark:hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Body: Step 1 (4-Input Configurator) OR Step 2 (Single-Regime A4 Preview) */}
        {step === 'configure' ? (
          <div className="overflow-y-auto bg-white p-5 dark:bg-slate-900">
            <div className="space-y-4">
              {/* Input 1: Steel Grade + Verification & Standard Telemetry */}
              <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 dark:border-slate-800 dark:bg-slate-950/60">
                <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                  <label
                    htmlFor="ps-config-steel"
                    className="text-xs font-bold uppercase tracking-wide text-slate-800 dark:text-slate-200"
                  >
                    {t.processSheet.configStepSteel}
                  </label>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="rounded border border-slate-200 bg-white px-2 py-0.5 font-mono text-[10px] font-semibold text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300">
                      {t.detail.primaryStandardLabel}: {selectedSteel.primaryStandard}
                    </span>
                    <span
                      className={`inline-flex items-center gap-1 rounded border px-2 py-0.5 text-[10px] font-semibold ${
                        selectedSteel.verificationStatus === 'verified'
                          ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400'
                          : 'border-amber-500/40 bg-amber-500/10 text-amber-700 dark:text-amber-400'
                      }`}
                    >
                      {selectedSteel.verificationStatus === 'verified' ? (
                        <BadgeCheck className="h-3 w-3" />
                      ) : (
                        <FileWarning className="h-3 w-3" />
                      )}
                      {selectedSteel.verificationStatus === 'verified'
                        ? t.detail.verificationVerified
                        : t.detail.verificationUnverified}
                    </span>
                    {selectedSteel.maxHardenableMm !== null && (
                      <span className="rounded border border-sky-500/30 bg-sky-500/10 px-2 py-0.5 font-mono text-[10px] font-semibold text-sky-700 dark:text-sky-300">
                        {t.processSheet.maxHardenableLabel}: ≤ {selectedSteel.maxHardenableMm} mm
                      </span>
                    )}
                  </div>
                </div>
                <select
                  id="ps-config-steel"
                  value={selectedSteel.id}
                  onChange={(e) => handleSteelChange(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-900 focus:border-orange-500 focus:ring-2 focus:ring-orange-500/20 focus:outline-none sm:text-sm dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                >
                  {steels.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.primaryName} ({s.primaryStandard}) — {t.detail.metallurgicalGroups[s.metallurgicalGroup]}
                    </option>
                  ))}
                </select>
              </div>

              {/* Input 2: Part Geometry & Effective Size */}
              <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 dark:border-slate-800 dark:bg-slate-950/60">
                <div className="mb-2 text-xs font-bold uppercase tracking-wide text-slate-800 dark:text-slate-200">
                  {t.processSheet.configStepPart}
                </div>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setGeometry('round')}
                      className={`rounded-lg border px-3 py-2 text-xs font-semibold transition-colors ${
                        geometry === 'round'
                          ? 'border-orange-500 bg-orange-500/10 text-orange-700 dark:text-orange-300'
                          : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400'
                      }`}
                    >
                      {t.tools.heating.shapeRound}
                    </button>
                    <button
                      type="button"
                      onClick={() => setGeometry('flat')}
                      className={`rounded-lg border px-3 py-2 text-xs font-semibold transition-colors ${
                        geometry === 'flat'
                          ? 'border-orange-500 bg-orange-500/10 text-orange-700 dark:text-orange-300'
                          : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400'
                      }`}
                    >
                      {t.tools.heating.shapeFlat}
                    </button>
                  </div>

                  <div className="flex items-center gap-3">
                    <div className="relative w-32 shrink-0">
                      <input
                        id="ps-config-dimension"
                        type="number"
                        min={1}
                        max={500}
                        value={dimensionMm}
                        onChange={(e) => setDimensionMm(Math.max(1, Number(e.target.value) || 0))}
                        aria-label="Effective dimension in mm"
                        className="w-full rounded-lg border border-slate-200 bg-white py-2 pr-10 pl-3 font-mono text-sm font-bold text-slate-950 tabular-nums focus:border-orange-500 focus:ring-2 focus:ring-orange-500/20 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                      />
                      <span className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 font-mono text-xs text-slate-400">
                        mm
                      </span>
                    </div>
                    <input
                      type="range"
                      min={5}
                      max={200}
                      step={5}
                      value={Math.min(200, safeDim)}
                      onChange={(e) => setDimensionMm(Number(e.target.value))}
                      aria-label="Dimension slider"
                      className="h-1.5 w-full cursor-pointer accent-orange-500"
                    />
                  </div>
                </div>
              </div>

              {/* Input 3: Furnace Type (with Live Vacuum Compatibility Guardrail) */}
              <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 dark:border-slate-800 dark:bg-slate-950/60">
                <div className="mb-2 text-xs font-bold uppercase tracking-wide text-slate-800 dark:text-slate-200">
                  {t.processSheet.configStepFurnace}
                </div>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                  {furnaces.map((f) => {
                    const isBlocked = f.key === 'vacuum' && vacuumCompat.blocked;
                    return (
                      <button
                        key={f.key}
                        type="button"
                        disabled={isBlocked}
                        title={isBlocked && vacuumCompat.reason ? vacuumCompat.reason[lang] : undefined}
                        onClick={() => !isBlocked && setFurnace(f.key)}
                        className={`flex flex-col items-center justify-center rounded-lg border px-3 py-2 text-xs font-semibold transition-colors ${
                          isBlocked
                            ? 'cursor-not-allowed border-rose-500/35 bg-rose-500/[0.06] text-slate-400 opacity-75 dark:border-rose-500/30 dark:bg-rose-950/30 dark:text-slate-500'
                            : furnace === f.key
                              ? 'border-orange-500 bg-orange-500 text-white shadow-xs'
                              : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400'
                        }`}
                      >
                        <span className="flex items-center gap-1">
                          {isBlocked && <Ban className="h-3.5 w-3.5 text-rose-500" />}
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

                {vacuumCompat.blocked && vacuumCompat.reason && (
                  <div className="mt-2 flex items-start gap-2 rounded-lg border border-rose-500/35 bg-rose-500/[0.08] px-3 py-2 text-[11px] leading-snug text-rose-800 dark:border-rose-500/30 dark:bg-rose-500/[0.12] dark:text-rose-200">
                    <Ban className="mt-0.5 h-3.5 w-3.5 shrink-0 text-rose-500" />
                    <span>{vacuumCompat.reason[lang]}</span>
                  </div>
                )}

                {guardrails.decarburizationRequired && (
                  <div className="mt-2 flex items-start gap-2 rounded-lg border border-amber-500/40 bg-amber-500/10 px-3 py-2 text-[11px] leading-snug text-amber-900 dark:border-amber-500/35 dark:bg-amber-500/[0.12] dark:text-amber-200">
                    <ShieldAlert className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-500" />
                    <span>
                      <strong>{t.processSheet.decarbNoteLabel}:</strong> {t.processSheet.decarbShort}
                    </span>
                  </div>
                )}

                {guardrails.saltBathSafetyRequired && (
                  <div className="mt-2 flex items-start gap-2 rounded-lg border border-red-500/45 bg-red-500/10 px-3 py-2 text-[11px] leading-snug text-red-900 dark:border-red-500/40 dark:bg-red-500/[0.14] dark:text-red-200">
                    <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-red-500" />
                    <span>
                      <strong>{t.processSheet.saltBathNoteLabel}:</strong>{' '}
                      {t.processSheet.saltBathShort}
                    </span>
                  </div>
                )}
              </div>

              {/* Input 4: Target Regime / Required Hardness (Single Source of Truth) */}
              <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 dark:border-slate-800 dark:bg-slate-950/60">
                <div className="mb-2 flex items-center justify-between gap-2">
                  <span className="text-xs font-bold uppercase tracking-wide text-slate-800 dark:text-slate-200">
                    {t.processSheet.configStepRegime}
                  </span>
                  <span className="font-mono text-[11px] text-slate-500 dark:text-slate-400">
                    {t.tools.heating.totalTimeLabel}:{' '}
                    <strong className="text-orange-600 dark:text-orange-400">
                      {calcResult.totalMinutes} {t.tools.heating.minutesUnit}
                      {calcResult.totalMinutes >= 60
                        ? ` (${formatMinutesToDuration(calcResult.totalMinutes, lang)})`
                        : ''}
                    </strong>
                  </span>
                </div>

                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {selectedSteel.regimes.map((reg) => {
                    const isSelected = reg.id === selectedRegime.id;
                    const regHardCheck = checkHardenabilityLimit(selectedSteel, safeDim, reg);
                    const hardnessLine = formatSyncedRegimeHardness(reg, lang);
                    return (
                      <button
                        key={reg.id}
                        type="button"
                        onClick={() => setRegimeId(reg.id)}
                        className={`flex flex-col justify-between rounded-xl border p-3 text-left transition-all ${
                          isSelected
                            ? 'border-orange-500 bg-orange-500/[0.09] ring-1 ring-orange-500/40 dark:bg-orange-500/[0.14]'
                            : 'border-slate-200 bg-white hover:border-slate-300 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-slate-700'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <span className="text-xs font-bold text-slate-900 dark:text-white">
                            {formatRegimeDisplayName(reg, lang)}
                          </span>
                          {isSelected && (
                            <CheckCircle2 className="h-4 w-4 shrink-0 text-orange-500" />
                          )}
                        </div>
                        <div className="mt-1.5 space-y-0.5 text-[11px] text-slate-600 dark:text-slate-400">
                          <div className="font-mono">
                            {reg.austenitizeTempC[0]}–{reg.austenitizeTempC[1]} °C
                            {reg.temperTempC
                              ? ` → Ram ${reg.temperTempC[0]}–${reg.temperTempC[1]} °C`
                              : ''}
                          </div>
                          <div className="font-mono font-semibold text-orange-700 dark:text-orange-300">
                            {hardnessLine}
                          </div>
                          {regHardCheck.exceeded && reg.isHardening && (
                            <div className="text-[10px] font-semibold text-red-600 dark:text-red-400">
                              ⚠{' '}
                              {lang === 'vi'
                                ? `Vượt thấm tôi (> ${regHardCheck.maxMm} mm)`
                                : `Exceeds hardenability (> ${regHardCheck.maxMm} mm)`}
                            </div>
                          )}
                        </div>
                      </button>
                    );
                  })}
                </div>

                {/* Live Hardenability Warning Banner (Separate Line — Never Erases Target Hardness) */}
                {guardrails.hardenabilityCheck.exceeded &&
                  guardrails.hardenabilityCheck.warning && (
                    <div className="mt-3 flex items-start gap-2.5 rounded-lg border border-red-500/45 bg-red-500/10 p-3 text-xs leading-relaxed text-red-900 dark:border-red-500/40 dark:bg-red-500/[0.14] dark:text-red-200">
                      <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-red-500" />
                      <p>{guardrails.hardenabilityCheck.warning[lang]}</p>
                    </div>
                  )}

                {/* Preparer-entered Custom Hardness Requirement (Especially useful when exceeding hardenability) */}
                <div className="mt-3 rounded-lg border border-slate-200 bg-white p-3 dark:border-slate-800 dark:bg-slate-900">
                  <label
                    htmlFor="ps-config-custom-hardness"
                    className="block text-[11px] font-semibold text-slate-800 dark:text-slate-200"
                  >
                    {t.processSheet.customHardnessLabel}
                  </label>
                  <input
                    id="ps-config-custom-hardness"
                    type="text"
                    value={customHardness}
                    onChange={(e) => setCustomHardness(e.target.value)}
                    placeholder={t.processSheet.customHardnessPlaceholder}
                    className="mt-1.5 w-full rounded-md border border-slate-200 bg-slate-50 px-3 py-1.5 font-mono text-xs text-slate-900 focus:border-orange-500 focus:bg-white focus:ring-2 focus:ring-orange-500/20 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                  />
                  {guardrails.hardenabilityCheck.exceeded && (
                    <p className="mt-1 text-[10.5px] text-amber-700 dark:text-amber-300">
                      {t.processSheet.customHardnessExceedHint}
                    </p>
                  )}
                </div>
              </div>

              {/* Bottom CTA Footer */}
              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 pt-3 dark:border-slate-800">
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  {guardrails.canExport
                    ? guardrails.groupGuideline[lang]
                    : t.processSheet.configBlockedHint}
                </p>
                <button
                  type="button"
                  disabled={!guardrails.canExport}
                  onClick={handleOpenPreview}
                  className={`inline-flex shrink-0 items-center gap-2 rounded-lg px-4 py-2 text-xs font-semibold shadow-sm transition-colors ${
                    guardrails.canExport
                      ? 'bg-orange-500 text-white hover:bg-orange-600'
                      : 'cursor-not-allowed bg-slate-300 text-slate-500 dark:bg-slate-800 dark:text-slate-500'
                  }`}
                >
                  <Printer className="h-3.5 w-3.5" />
                  <span>{t.processSheet.configPreviewBtn}</span>
                </button>
              </div>
            </div>
          </div>
        ) : (
          /* Step 2: Single-Regime A4 Paper Preview Area */
          <div className="overflow-y-auto bg-slate-200/80 p-4 sm:p-5 dark:bg-slate-950/80">
            <ProcessSheetPrintView
              steel={selectedSteel}
              selectedRegime={selectedRegime}
              appliedHeatingPlan={activePlan}
              previewMode
            />
          </div>
        )}
      </div>
    </div>
  );
}
