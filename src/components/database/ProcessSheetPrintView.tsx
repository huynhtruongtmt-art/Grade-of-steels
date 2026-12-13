import { useLanguage } from '../../context/LanguageContext';
import type { HeatTreatmentRegime, SteelGrade } from '../../types/steel';
import { regimeToCycleMode } from '../../utils/cycleChartBuilder';
import {
  checkHardenabilityLimit,
  formatRegimeDisplayName,
  formatSyncedRegimeHardness,
  METALLURGICAL_GROUP_GUIDELINES,
  resolveFurnaceCompatibleCoolingMedium,
} from '../../utils/heatTreatmentRules';
import {
  formatMinutesToDuration,
  formatPartDimensionFull,
  needsDecarburizationProtection,
  type AppliedHeatingPlan,
} from '../../utils/heatingCalculator';
import { formatElementRange } from '../../utils/steelSearch';
import { HeatTreatmentCycleChart } from './HeatTreatmentCycleChart';

interface ProcessSheetPrintViewProps {
  steel: SteelGrade;
  selectedRegime?: HeatTreatmentRegime | null;
  appliedHeatingPlan?: AppliedHeatingPlan | null;
  previewMode?: boolean;
}

export function ProcessSheetPrintView({
  steel,
  selectedRegime,
  appliedHeatingPlan,
  previewMode = false,
}: ProcessSheetPrintViewProps) {
  const { lang, t, localize } = useLanguage();
  const today = new Intl.DateTimeFormat(lang === 'vi' ? 'vi-VN' : 'en-GB', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date());

  const activeRegime: HeatTreatmentRegime =
    selectedRegime ??
    (appliedHeatingPlan?.regimeId
      ? steel.regimes.find((r) => r.id === appliedHeatingPlan.regimeId)
      : undefined) ??
    steel.regimes[0];

  const cycleMode = regimeToCycleMode(activeRegime);
  const ct = steel.criticalTemperatures;
  const upperLabel = ct.ac3Label ?? 'Ac3';

  const hardenability = appliedHeatingPlan
    ? checkHardenabilityLimit(steel, appliedHeatingPlan.dimensionMm, activeRegime)
    : { exceeded: false, maxMm: steel.maxHardenableMm, warning: null };

  const syncedTargetHardness = formatSyncedRegimeHardness(
    activeRegime,
    lang,
    appliedHeatingPlan?.customHardnessRequirement
  );
  const regimeTitleDisplay = formatRegimeDisplayName(activeRegime, lang);
  const groupGuideline = METALLURGICAL_GROUP_GUIDELINES[steel.metallurgicalGroup][lang];

  const formatStress = (raw: string) =>
    raw.trim().toUpperCase().startsWith('N/A') || raw.includes('MPa') ? raw : `${raw} MPa`;

  const rmRaw = localize(steel.mechanicalProperties.tensileStrengthMPa);
  const reRaw = localize(steel.mechanicalProperties.yieldStrengthMPa);
  const showRm = !rmRaw.trim().toUpperCase().startsWith('N/A');
  const showRe = !reRaw.trim().toUpperCase().startsWith('N/A');

  const filteredCooling = resolveFurnaceCompatibleCoolingMedium(
    steel,
    activeRegime,
    appliedHeatingPlan?.furnaceType,
    lang
  );
  const transferTemperNote =
    lang === 'vi'
      ? 'Chuyển sang ram ngay khi chi tiết nguội về 50–70 °C.'
      : 'Transfer to temper immediately at 50–70 °C.';

  // Verified as-quenched hardness only if steel itself is verified and defines one
  const quenchStep = steel.recommendedProcess.steps.find((st) => st.process === 'quenching');
  const asQuenchedHardness =
    steel.verificationStatus === 'verified' && quenchStep?.targetHardness
      ? localize(quenchStep.targetHardness)
      : '—';

  // Single Source of Truth: Build Section 4 table rows exclusively from activeRegime!
  const regimeRows: {
    stepName: string;
    temp: string;
    cooling: string;
    hardness: string;
  }[] = [];

  if (activeRegime.kind === 'carburizing_quench') {
    if (activeRegime.carburizeTempC) {
      regimeRows.push({
        stepName: t.detail.processes.carburizing,
        temp: `${activeRegime.carburizeTempC[0]}–${activeRegime.carburizeTempC[1]} °C`,
        cooling: activeRegime.caseDepthNote
          ? activeRegime.caseDepthNote[lang]
          : lang === 'vi'
            ? 'Thấm khí quyển kiểm soát thế carbon (0.85–1.05% C bề mặt)'
            : 'Controlled carbon-potential atmosphere (0.85–1.05% C surface)',
        hardness: '—',
      });
    }
    regimeRows.push({
      stepName: t.detail.processes.quenching,
      temp: `${activeRegime.austenitizeTempC[0]}–${activeRegime.austenitizeTempC[1]} °C`,
      cooling: `${filteredCooling}. ${transferTemperNote}`,
      hardness: asQuenchedHardness,
    });
    if (activeRegime.temperTempC) {
      regimeRows.push({
        stepName: `${t.cycleChart.stages.lowTemper}`,
        temp: `${activeRegime.temperTempC[0]}–${activeRegime.temperTempC[1]} °C`,
        cooling: activeRegime.temperHoldingNote
          ? activeRegime.temperHoldingNote[lang]
          : lang === 'vi'
            ? 'Không khí tĩnh (1–2 giờ)'
            : 'Still air (1–2 hr)',
        hardness: syncedTargetHardness,
      });
    }
  } else if (activeRegime.isHardening && activeRegime.temperTempC) {
    regimeRows.push({
      stepName: t.detail.processes.quenching,
      temp: `${activeRegime.austenitizeTempC[0]}–${activeRegime.austenitizeTempC[1]} °C`,
      cooling: `${filteredCooling}. ${transferTemperNote}`,
      hardness: asQuenchedHardness,
    });
    const temperStageTitle =
      activeRegime.kind === 'quench_low_temper'
        ? t.cycleChart.stages.lowTemper
        : activeRegime.kind === 'quench_medium_temper'
          ? t.cycleChart.stages.mediumTemper
          : t.cycleChart.stages.highTemper;
    const cycleBadge =
      activeRegime.temperCycles && activeRegime.temperCycles > 1
        ? ` (${activeRegime.temperCycles}×)`
        : '';
    regimeRows.push({
      stepName: `${temperStageTitle}${cycleBadge}`,
      temp: `${activeRegime.temperTempC[0]}–${activeRegime.temperTempC[1]} °C`,
      cooling: activeRegime.temperHoldingNote
        ? activeRegime.temperHoldingNote[lang]
        : lang === 'vi'
          ? 'Không khí tĩnh'
          : 'Still air',
      hardness: syncedTargetHardness,
    });
  } else {
    regimeRows.push({
      stepName: activeRegime.name[lang],
      temp: `${activeRegime.austenitizeTempC[0]}–${activeRegime.austenitizeTempC[1]} °C`,
      cooling: activeRegime.coolingMedium[lang],
      hardness: syncedTargetHardness,
    });
  }

  return (
    <article
      className={
        previewMode
          ? 'process-sheet-preview mx-auto w-full max-w-[718px] bg-white p-4 text-slate-950 shadow-xl ring-1 ring-slate-300'
          : 'process-sheet-print hidden bg-white text-slate-950 print:block'
      }
    >
      {/* 1. Document Header with Verification Badge & Primary Standard */}
      <header className="flex items-start justify-between gap-4 border-b-2 border-slate-900 pb-2">
        <div>
          <div className="flex flex-wrap items-center gap-1.5 font-mono text-[8.5px] font-semibold uppercase tracking-wider text-orange-700">
            <span>
              {t.processSheet.documentCode}-{steel.id.toUpperCase()}
            </span>
            <span>•</span>
            <span className="text-slate-700">
              {t.detail.primaryStandardLabel}: {steel.primaryStandard}
            </span>
            <span>•</span>
            <span
              className={`rounded border px-1.5 py-0.2 ${
                steel.verificationStatus === 'verified'
                  ? 'border-emerald-600/50 bg-emerald-50 text-emerald-800'
                  : 'border-amber-600/50 bg-amber-50 text-amber-800'
              }`}
            >
              {steel.verificationStatus === 'verified'
                ? `✓ ${t.detail.verificationVerified}`
                : `⚠ ${t.detail.verificationUnverified}`}
            </span>
          </div>
          <h1 className="mt-0.5 text-base font-bold tracking-tight text-slate-950">
            {t.processSheet.documentTitle}
          </h1>
          <div className="mt-0.5 flex flex-wrap items-baseline gap-2">
            <span className="font-mono text-2xl font-bold text-slate-950">
              {steel.primaryName}
            </span>
            <span className="rounded border border-slate-400 px-1.5 py-0.5 text-[9.5px] font-semibold text-slate-700">
              {t.detail.metallurgicalGroups[steel.metallurgicalGroup]}
            </span>
          </div>
        </div>

        <div className="text-right text-[9.5px] leading-snug text-slate-700">
          <div>
            <span className="font-semibold text-slate-900">{t.processSheet.generatedDate}:</span>{' '}
            <span className="font-mono">{today}</span>
          </div>
          <div className="mt-1 grid grid-cols-2 gap-x-3 gap-y-0.5 border border-slate-300 bg-slate-50 px-2 py-1 text-left font-mono text-[9px]">
            <span>
              <strong>JIS:</strong> {steel.standards.jis}
            </span>
            <span>
              <strong>AISI:</strong> {steel.standards.aisi}
            </span>
            <span>
              <strong>DIN:</strong> {steel.standards.din}
            </span>
            <span>
              <strong>TCVN:</strong> {steel.standards.tcvn}
            </span>
            {steel.standards.gost && (
              <span className="col-span-2">
                <strong>GOST:</strong> {steel.standards.gost}
              </span>
            )}
          </div>
        </div>
      </header>

      {/* 2. Composition (Primary Standard) + Critical Temperatures & Reference Mechanical Properties */}
      <div className="mt-2 grid grid-cols-12 gap-3">
        {/* Left: Chemistry Table */}
        <section className="col-span-5 min-w-0">
          <h2 className="mb-1 text-[10px] font-bold uppercase tracking-wide text-slate-900">
            {t.processSheet.compositionSection} ({steel.primaryStandard})
          </h2>
          <div className="overflow-x-auto">
            <table className="w-full border-collapse border border-slate-300 text-[9.5px]">
              <thead>
                <tr className="bg-slate-100">
                  {steel.composition.map((el) => (
                    <th
                      key={el.symbol}
                      className="border border-slate-300 px-1 py-0.5 text-center font-mono font-bold text-slate-900"
                    >
                      {el.symbol}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                <tr>
                  {steel.composition.map((el) => (
                    <td
                      key={el.symbol}
                      className="border border-slate-300 px-1 py-0.5 text-center font-mono text-[8.5px] text-slate-800"
                    >
                      {formatElementRange(el).replace('%', '')}
                    </td>
                  ))}
                </tr>
              </tbody>
            </table>
          </div>
          <p className="mt-1 text-[9px] leading-snug text-slate-700">
            {localize(steel.description)}
          </p>
        </section>

        {/* Right: Critical Temperatures & Reference Mechanical Properties */}
        <section className="col-span-7 min-w-0">
          <h2 className="mb-1 text-[10px] font-bold uppercase tracking-wide text-slate-900">
            {t.processSheet.criticalAndMechSection}
          </h2>
          <div className="grid grid-cols-4 gap-1.5">
            {[
              { label: 'Ac1', value: ct.ac1 },
              { label: upperLabel, value: ct.ac3 },
              { label: 'Ms', value: ct.ms },
              { label: 'Mf', value: ct.mf },
            ].map((item) => (
              <div
                key={item.label}
                className="rounded border border-slate-300 bg-slate-50 px-2 py-0.5 text-center"
              >
                <div className="font-mono text-[8.5px] font-bold text-slate-600">{item.label}</div>
                <div className="font-mono text-[11px] font-bold text-slate-950">
                  {item.value !== null ? `${item.value} °C` : 'N/A'}
                </div>
              </div>
            ))}
          </div>

          <div className="mt-1.5 rounded border border-slate-300 px-2 py-1 text-[9px]">
            <div className="grid grid-cols-2 gap-x-3 gap-y-0.5">
              {showRm && (
                <div>
                  <span className="text-slate-600">Rm:</span>{' '}
                  <strong className="font-mono text-slate-950">{formatStress(rmRaw)}</strong>
                </div>
              )}
              {showRe && (
                <div>
                  <span className="text-slate-600">Re:</span>{' '}
                  <strong className="font-mono text-slate-950">{formatStress(reRaw)}</strong>
                </div>
              )}
              <div>
                <span className="text-slate-600">{t.detail.mechFields.annealedHardness}:</span>{' '}
                <strong className="font-mono text-slate-950">
                  {localize(steel.mechanicalProperties.annealedHardnessHB)}
                </strong>
              </div>
              <div>
                <span className="text-slate-600">{t.processSheet.colHardness}:</span>{' '}
                <strong className="font-mono text-orange-800">{syncedTargetHardness}</strong>
              </div>
            </div>
            <div className="mt-0.5 border-t border-slate-200 pt-0.5 text-[8px] text-slate-600">
              <strong>{t.detail.mechanicalContextLabel}:</strong>{' '}
              {localize(steel.mechanicalContext)}
            </div>
          </div>
        </section>
      </div>

      {/* 3. Embedded Vector Thermal Cycle Chart (Single Source of Truth from activeRegime) */}
      <section className="mt-2">
        <div className="mb-1 flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-[10px] font-bold uppercase tracking-wide text-slate-900">
            {t.processSheet.cycleSection}
          </h2>
          <span className="rounded border border-orange-600/40 bg-orange-50 px-2 py-0.5 font-mono text-[9px] font-semibold text-orange-800">
            {regimeTitleDisplay}
          </span>
        </div>
        <HeatTreatmentCycleChart
          steel={steel}
          selectedMode={cycleMode}
          regime={activeRegime}
          forPrint
        />
      </section>

      {/* 4. Single Selected Target Regime Schedule + Applied Heating Parameters */}
      <section className="mt-2">
        <h2 className="mb-1 text-[10px] font-bold uppercase tracking-wide text-slate-900">
          {t.processSheet.processTableSection} — {regimeTitleDisplay}
        </h2>
        <table className="w-full border-collapse border border-slate-300 text-[9.5px]">
          <thead>
            <tr className="bg-slate-100 text-left">
              <th className="w-[22%] border border-slate-300 px-2 py-0.5 font-semibold text-slate-900">
                {t.processSheet.colProcess}
              </th>
              <th className="w-[15%] border border-slate-300 px-2 py-0.5 font-semibold text-slate-900">
                {t.processSheet.colTemp}
              </th>
              <th className="w-[35%] border border-slate-300 px-2 py-0.5 font-semibold text-slate-900">
                {t.processSheet.colCooling}
              </th>
              <th className="w-[28%] border border-slate-300 px-2 py-0.5 font-semibold text-slate-900">
                {t.processSheet.colHardness}
              </th>
            </tr>
          </thead>
          <tbody>
            {regimeRows.map((row, idx) => (
              <tr key={`${row.stepName}-${idx}`}>
                <td className="border border-slate-300 px-2 py-0.5 font-semibold text-slate-900">
                  {row.stepName}
                </td>
                <td className="border border-slate-300 px-2 py-0.5 font-mono font-bold text-slate-950">
                  {row.temp}
                </td>
                <td className="border border-slate-300 px-2 py-0.5 text-slate-800">
                  {row.cooling}
                </td>
                <td className="border border-slate-300 px-2 py-0.5 font-mono text-slate-900">
                  {row.hardness}
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        {/* Applied Part Heating & Guardrail Box */}
        {appliedHeatingPlan && (
          <div className="mt-1.5 rounded border border-orange-400/70 bg-orange-50/70 px-2.5 py-1.5 text-[8.5px] leading-snug">
            <div className="mb-1 flex items-center justify-between border-b border-orange-200 pb-0.5">
              <span className="font-bold uppercase tracking-wide text-orange-900">
                {t.processSheet.appliedPlanTitle}
              </span>
              <span className="font-mono text-[8px] font-semibold text-orange-800">
                {t.tools.heating.furnaces[appliedHeatingPlan.furnaceType]}
              </span>
            </div>
            <div className="grid grid-cols-5 gap-2">
              <div>
                <div className="text-[8px] font-medium text-slate-600">
                  {t.processSheet.colPartSize}
                </div>
                <div className="font-mono font-bold text-slate-950">
                  {formatPartDimensionFull(
                    appliedHeatingPlan.geometry,
                    appliedHeatingPlan.dimensionMm,
                    lang
                  )}
                </div>
              </div>
              <div>
                <div className="text-[8px] font-medium text-slate-600">
                  {t.processSheet.colFurnace}
                </div>
                <div className="font-semibold text-slate-900">
                  {t.tools.heating.furnaces[appliedHeatingPlan.furnaceType]}
                </div>
              </div>
              <div>
                <div className="text-[8px] font-medium text-slate-600">
                  {t.processSheet.colHeatingTime}
                </div>
                <div className="font-mono font-bold text-slate-950">
                  {appliedHeatingPlan.heatingMinutes} {t.tools.heating.minutesUnit}
                </div>
              </div>
              <div>
                <div className="text-[8px] font-medium text-slate-600">
                  {t.processSheet.colSoakingTime}
                </div>
                <div className="font-mono font-bold text-slate-950">
                  {appliedHeatingPlan.soakingMinutes} {t.tools.heating.minutesUnit}
                </div>
              </div>
              <div>
                <div className="text-[8px] font-medium text-orange-800">
                  {t.processSheet.colTotalTime}
                </div>
                <div className="font-mono font-bold text-orange-800">
                  {appliedHeatingPlan.totalMinutes} {t.tools.heating.minutesUnit}
                  {appliedHeatingPlan.totalMinutes >= 60
                    ? ` (${formatMinutesToDuration(appliedHeatingPlan.totalMinutes, lang)})`
                    : ''}
                </div>
                <div className="text-[7.5px] italic text-orange-800/85">
                  *{t.processSheet.colTotalTimeSubnote}
                </div>
              </div>
            </div>

            {hardenability.exceeded && hardenability.warning && (
              <div className="mt-1 border-t border-red-300 pt-0.5 text-[8.5px] font-semibold text-red-800">
                ⚠ {hardenability.warning[lang]}
              </div>
            )}

            {appliedHeatingPlan.preheatWarning && (
              <div className="mt-0.5 border-t border-orange-200/80 pt-0.5 text-[8.5px] text-amber-950">
                <strong className="text-amber-900">
                  ⚠ {t.processSheet.preheatNoteLabel}:
                </strong>{' '}
                {appliedHeatingPlan.preheatLevel === 'double'
                  ? t.processSheet.preheatDoubleShort
                  : t.processSheet.preheatSingleShort}
              </div>
            )}

            {appliedHeatingPlan.furnaceType === 'salt' && (
              <div className="mt-0.5 border-t border-red-300 pt-0.5 text-[8.5px] font-semibold text-red-900">
                ⚠ <strong>{t.processSheet.saltBathNoteLabel}:</strong>{' '}
                {t.processSheet.saltBathShort}
              </div>
            )}

            {appliedHeatingPlan.furnaceType === 'box' &&
              (appliedHeatingPlan.decarburizationWarning ||
                needsDecarburizationProtection(steel, appliedHeatingPlan.furnaceType)) && (
                <div className="mt-0.5 border-t border-orange-200/80 pt-0.5 text-[8.5px] text-rose-950">
                  <strong className="text-rose-900">
                    🛡 {t.processSheet.decarbNoteLabel}:
                  </strong>{' '}
                  {t.processSheet.decarbShort}
                </div>
              )}
          </div>
        )}
      </section>

      {/* 5. Metallurgical Group Guideline, Technical Notes, Post-HT QC & Reference Sources */}
      <section className="mt-2 rounded border border-slate-300 bg-slate-50 px-2.5 py-1.5 text-[8.5px] leading-snug">
        <h2 className="mb-0.5 text-[9.5px] font-bold uppercase tracking-wide text-slate-900">
          {t.processSheet.notesAndSourceSection}
        </h2>
        <p className="text-slate-900">
          <strong>{t.processSheet.groupNoteLabel}:</strong> {groupGuideline}
        </p>
        <p className="mt-0.5 text-slate-800">
          {activeRegime.notes ? activeRegime.notes[lang] : localize(steel.notes)}
        </p>
        <div className="mt-1 border-t border-slate-200 pt-0.5 text-[8.5px] text-slate-900">
          <strong>✓ {t.processSheet.qcLabel}:</strong> {t.processSheet.qcText}
        </div>
        <div className="mt-0.5 border-t border-slate-200 pt-0.5 text-[8px] text-slate-600">
          {steel.sourceRef.map((src, idx) => (
            <div key={idx}>
              • <strong className="text-slate-800">{src.bookTitle}</strong>
              {src.pages ? ` (${src.pages})` : ''}
              {src.mappedAisiGrade ? ` [${src.mappedAisiGrade}]` : ''}: {localize(src.note)}
            </div>
          ))}
        </div>
      </section>

      {/* 6. 3-Column Approval Signature Footer */}
      <footer className="mt-2.5 grid grid-cols-3 gap-4 border-t border-slate-300 pt-2 text-center text-[9.5px]">
        {[t.processSheet.signPrepared, t.processSheet.signChecked, t.processSheet.signApproved].map(
          (role) => (
            <div key={role} className="flex flex-col items-center">
              <div className="font-bold text-slate-900">{role}</div>
              <div className="text-[8.5px] italic text-slate-500">{t.processSheet.signHint}</div>
              <div className="mt-7 w-36 border-b border-dotted border-slate-400" />
            </div>
          )
        )}
      </footer>
    </article>
  );
}
