import type { Translations } from '../i18n/types';
import type { HeatTreatmentRegime, HeatTreatmentStep, SteelGrade } from '../types/steel';
import {
  classifySteelThermalGroup,
  detectNonHardenableNote,
  getDefaultPreheatStages,
} from './heatingCalculator';

export type CycleMode =
  | 'quench_temper'
  | 'carburizing_quench'
  | 'normalizing'
  | 'annealing'
  | 'solution_annealing';

export type SegmentKind = 'heating' | 'soaking' | 'cooling' | 'tempering';

export interface CyclePoint {
  x: number; // Normalized 0..100 horizontal time coordinate
  tempC: number;
  segmentKind?: SegmentKind; // Kind of segment ENDING at this point
}

export interface CycleAnnotation {
  x: number; // 0..100
  tempC: number;
  title: string;
  tempLabel: string;
  kind: SegmentKind;
}

export interface CoolingAnnotation {
  x: number; // 0..100
  tempC: number;
  label: string;
  kind: 'water' | 'oil' | 'air' | 'furnace';
}

export interface BuiltCycle {
  mode: CycleMode;
  yMax: number;
  points: CyclePoint[];
  annotations: CycleAnnotation[];
  coolingLabels: CoolingAnnotation[];
  showSensitizationBand: boolean;
}

const ROOM_TEMP = 22;

function midTemp(range: [number, number]): number {
  return Math.round((range[0] + range[1]) / 2);
}

function formatRange(range: [number, number]): string {
  return range[0] === range[1] ? `${range[0]} °C` : `${range[0]}–${range[1]} °C`;
}

const DOUBLE_TEMPER_IDS = new Set(['skd11', 'skd61', '210cr12', '30cr2w8v', '130cr5']);

/**
 * Resolve a safe, metallurgically sound tempering plot temperature and label.
 * NEVER takes a blind arithmetic midpoint of a wide range (> 100 °C) that could
 * land inside the 300–400 °C temper-embrittlement zone.
 */
function resolveTemperingPlot(
  steel: SteelGrade,
  temperSteps: HeatTreatmentStep[],
  t: Translations,
  isDouble: boolean,
  isTriple: boolean
): { plotTempC: number; title: string; tempLabel: string } {
  const primary = temperSteps[0];
  const alt = temperSteps[1];
  const range: [number, number] = primary ? primary.tempRangeC : [200, 240];
  const span = range[1] - range[0];

  let plotTempC: number;
  if (steel.id === 'skd11') {
    // Default plot at 190 °C (midpoint of 180–200 °C Low Temper)
    plotTempC = 190;
  } else if (span > 100) {
    // Safeguard: never average a wide range (> 100 °C)
    plotTempC = range[0] <= 260 ? Math.min(220, range[0] + 20) : Math.max(480, range[1] - 30);
  } else {
    plotTempC = midTemp(range);
    // Extra safeguard: keep non-spring steels out of 300–400 °C embrittlement band if endpoints allow
    if (steel.category !== 'spring_steel' && plotTempC >= 300 && plotTempC <= 400) {
      if (range[0] < 290) plotTempC = range[0];
      else if (range[1] > 400) plotTempC = range[1];
    }
  }

  const regimeLabel =
    plotTempC <= 260
      ? t.cycleChart.stages.lowTemper
      : plotTempC <= 485
        ? t.cycleChart.stages.mediumTemper
        : t.cycleChart.stages.highTemper;

  let title: string;
  if (steel.id === 'skd11' && alt) {
    title = `${t.cycleChart.stages.lowTemper} (2×2h) / ${t.cycleChart.stages.orAltPrefix} ${t.cycleChart.stages.highTemper} ${formatRange(alt.tempRangeC)}`;
  } else if (alt) {
    title = `${regimeLabel} / ${t.cycleChart.stages.orAltPrefix} ${formatRange(alt.tempRangeC)}`;
  } else if (isTriple) {
    title = t.cycleChart.stages.tripleTemper;
  } else if (isDouble) {
    title = t.cycleChart.stages.doubleTemper;
  } else {
    title = regimeLabel;
  }

  return {
    plotTempC,
    title,
    tempLabel: formatRange(range),
  };
}

function detectCoolingKind(
  coolingEn: string,
  t: Translations
): { kind: 'water' | 'oil' | 'air' | 'furnace'; label: string } {
  const lower = coolingEn.toLowerCase();
  if (lower.includes('furnace')) {
    return { kind: 'furnace', label: t.cycleChart.cooling.furnace };
  }
  if (lower.includes('salt') && lower.includes('oil')) {
    return { kind: 'oil', label: t.cycleChart.cooling.salt };
  }
  if (lower.includes('rapid') && lower.includes('water')) {
    return { kind: 'water', label: t.cycleChart.cooling.rapidWater };
  }
  if (lower.includes('water') && !lower.includes('oil')) {
    return { kind: 'water', label: t.cycleChart.cooling.water };
  }
  if (lower.includes('water') && lower.includes('oil')) {
    return { kind: 'water', label: `${t.cycleChart.cooling.water} / ${t.cycleChart.cooling.oil}` };
  }
  if (
    lower.includes('still air') ||
    lower.includes('still room air') ||
    lower.includes('vacuum n2') ||
    lower.includes('pressurized gas')
  ) {
    return { kind: 'air', label: t.cycleChart.cooling.air };
  }
  if (lower.includes('oil')) {
    return { kind: 'oil', label: t.cycleChart.cooling.oil };
  }
  return { kind: 'air', label: t.cycleChart.cooling.air };
}

/**
 * Determine available heat-treatment cycle tabs for a given steel grade,
 * with index 0 as the recommended default mode.
 */
export function getAvailableCycleModes(steel: SteelGrade): CycleMode[] {
  const nonHardenable = detectNonHardenableNote(steel);

  // 1. Austenitic steels (SUS304 / 4Cr18Ni9, Hadfield 110Mn13)
  if (nonHardenable === 'austenitic') {
    return ['solution_annealing'];
  }

  // 2. Plain low-carbon steels (C20, C8s, CT38/SS400, CT31...) -> Annealing & Normalizing only
  if (nonHardenable === 'low_carbon') {
    const modes: CycleMode[] = [];
    if (steel.recommendedProcess.steps.some((s) => s.process === 'normalizing')) {
      modes.push('normalizing');
    }
    if (steel.recommendedProcess.steps.some((s) => s.process === 'annealing')) {
      modes.push('annealing');
    }
    return modes.length > 0 ? modes : ['annealing', 'normalizing'];
  }

  // 3. Alloy carburizing steels (SCM420, 18CrMnTi, 20Cr, 12Cr2Ni4A, 18Cr2Ni4MoA...)
  if (steel.category === 'carburizing') {
    const modes: CycleMode[] = ['carburizing_quench'];
    if (steel.recommendedProcess.steps.some((s) => s.process === 'normalizing')) {
      modes.push('normalizing');
    }
    if (steel.recommendedProcess.steps.some((s) => s.process === 'annealing')) {
      modes.push('annealing');
    }
    return modes;
  }

  // 4. Directly hardenable steels (only include quench_temper if steel actually defines a quenching step)
  const modes: CycleMode[] = [];
  if (steel.recommendedProcess.steps.some((s) => s.process === 'quenching')) {
    modes.push('quench_temper');
  }
  if (steel.recommendedProcess.steps.some((s) => s.process === 'normalizing')) {
    modes.push('normalizing');
  }
  if (steel.recommendedProcess.steps.some((s) => s.process === 'annealing')) {
    modes.push('annealing');
  }
  return modes.length > 0 ? modes : ['annealing'];
}

export function regimeToCycleMode(regime: HeatTreatmentRegime): CycleMode {
  if (regime.kind === 'annealing') return 'annealing';
  if (regime.kind === 'normalizing') return 'normalizing';
  if (regime.kind === 'solution_annealing') return 'solution_annealing';
  if (regime.kind === 'carburizing_quench') return 'carburizing_quench';
  return 'quench_temper';
}

export function buildThermalCycle(
  steel: SteelGrade,
  mode: CycleMode,
  t: Translations,
  regime?: HeatTreatmentRegime | null
): BuiltCycle {
  const effectiveMode = regime ? regimeToCycleMode(regime) : mode;
  const thermalClass = classifySteelThermalGroup(steel);
  const quenchStep = steel.recommendedProcess.steps.find((s) => s.process === 'quenching');
  const temperStep = steel.recommendedProcess.steps.find((s) => s.process === 'tempering');
  const carbStep = steel.recommendedProcess.steps.find((s) => s.process === 'carburizing');
  const normStep = steel.recommendedProcess.steps.find((s) => s.process === 'normalizing');
  const annealStep = steel.recommendedProcess.steps.find((s) => s.process === 'annealing');

  const points: CyclePoint[] = [{ x: 0, tempC: ROOM_TEMP }];
  const annotations: CycleAnnotation[] = [];
  const coolingLabels: CoolingAnnotation[] = [];
  let showSensitizationBand = false;

  if (effectiveMode === 'solution_annealing') {
    const step = annealStep ?? quenchStep;
    const range: [number, number] = regime
      ? regime.austenitizeTempC
      : step
        ? step.tempRangeC
        : [1050, 1100];
    const peak = midTemp(range);
    showSensitizationBand = true;

    points.push(
      { x: 30, tempC: peak, segmentKind: 'heating' },
      { x: 56, tempC: peak, segmentKind: 'soaking' },
      { x: 64, tempC: ROOM_TEMP, segmentKind: 'cooling' },
      { x: 96, tempC: ROOM_TEMP, segmentKind: 'cooling' }
    );
    annotations.push({
      x: 43,
      tempC: peak,
      title: t.cycleChart.stages.solution,
      tempLabel: formatRange(range),
      kind: 'soaking',
    });
    coolingLabels.push({
      x: 68,
      tempC: Math.round(peak * 0.52),
      label: t.cycleChart.cooling.rapidWater,
      kind: 'water',
    });
  } else if (effectiveMode === 'carburizing_quench') {
    const cRange: [number, number] = regime?.carburizeTempC
      ? regime.carburizeTempC
      : carbStep
        ? carbStep.tempRangeC
        : [900, 930];
    const qRange: [number, number] = regime
      ? regime.austenitizeTempC
      : quenchStep
        ? quenchStep.tempRangeC
        : [810, 840];
    const tRange: [number, number] = regime?.temperTempC
      ? regime.temperTempC
      : temperStep
        ? temperStep.tempRangeC
        : [160, 200];
    const cTemp = midTemp(cRange);
    const qTemp = midTemp(qRange);
    const tTemp = midTemp(tRange);
    const cool = regime
      ? detectCoolingKind(regime.coolingMedium.en, t)
      : quenchStep
        ? detectCoolingKind(quenchStep.coolingMedium.en, t)
        : { kind: 'oil' as const, label: t.cycleChart.cooling.oil };

    points.push(
      { x: 14, tempC: cTemp, segmentKind: 'heating' },
      { x: 36, tempC: cTemp, segmentKind: 'soaking' },
      { x: 42, tempC: qTemp, segmentKind: 'cooling' },
      { x: 52, tempC: qTemp, segmentKind: 'soaking' },
      { x: 59, tempC: ROOM_TEMP, segmentKind: 'cooling' },
      { x: 66, tempC: tTemp, segmentKind: 'tempering' },
      { x: 84, tempC: tTemp, segmentKind: 'tempering' },
      { x: 96, tempC: ROOM_TEMP, segmentKind: 'cooling' }
    );

    annotations.push(
      {
        x: 25,
        tempC: cTemp,
        title: t.cycleChart.stages.carburize,
        tempLabel: formatRange(cRange),
        kind: 'soaking',
      },
      {
        x: 47,
        tempC: qTemp,
        title: t.cycleChart.stages.austenitize,
        tempLabel: formatRange(qRange),
        kind: 'soaking',
      },
      {
        x: 75,
        tempC: tTemp,
        title: t.cycleChart.stages.lowTemper,
        tempLabel: formatRange(tRange),
        kind: 'tempering',
      }
    );
    coolingLabels.push({
      x: 61,
      tempC: Math.round(qTemp * 0.56),
      label: cool.label,
      kind: cool.kind,
    });
  } else if (effectiveMode === 'normalizing') {
    const range: [number, number] = regime
      ? regime.austenitizeTempC
      : normStep
        ? normStep.tempRangeC
        : [
            (steel.criticalTemperatures.ac3 ?? 820) + 40,
            (steel.criticalTemperatures.ac3 ?? 820) + 70,
          ];
    const peak = midTemp(range);

    points.push(
      { x: 26, tempC: peak, segmentKind: 'heating' },
      { x: 50, tempC: peak, segmentKind: 'soaking' },
      { x: 84, tempC: ROOM_TEMP, segmentKind: 'cooling' },
      { x: 96, tempC: ROOM_TEMP, segmentKind: 'cooling' }
    );

    annotations.push({
      x: 38,
      tempC: peak,
      title: t.cycleChart.modes.normalizing,
      tempLabel: formatRange(range),
      kind: 'soaking',
    });
    coolingLabels.push({
      x: 72,
      tempC: Math.round(peak * 0.52),
      label: t.cycleChart.cooling.air,
      kind: 'air',
    });
  } else if (effectiveMode === 'annealing') {
    const range: [number, number] = regime
      ? regime.austenitizeTempC
      : annealStep
        ? annealStep.tempRangeC
        : [
            (steel.criticalTemperatures.ac3 ?? 780) + 20,
            (steel.criticalTemperatures.ac3 ?? 780) + 50,
          ];
    const peak = midTemp(range);

    points.push(
      { x: 22, tempC: peak, segmentKind: 'heating' },
      { x: 44, tempC: peak, segmentKind: 'soaking' },
      { x: 88, tempC: ROOM_TEMP, segmentKind: 'cooling' },
      { x: 96, tempC: ROOM_TEMP, segmentKind: 'cooling' }
    );

    annotations.push({
      x: 33,
      tempC: peak,
      title: t.cycleChart.modes.annealing,
      tempLabel: formatRange(range),
      kind: 'soaking',
    });
    coolingLabels.push({
      x: 68,
      tempC: Math.round(peak * 0.58),
      label: t.cycleChart.cooling.furnace,
      kind: 'furnace',
    });
  } else {
    // Default: Quenching & Tempering ('quench_temper')
    const qRange: [number, number] = regime
      ? regime.austenitizeTempC
      : quenchStep
        ? quenchStep.tempRangeC
        : [830, 860];
    const temperSteps = steel.recommendedProcess.steps.filter((s) => s.process === 'tempering');
    const qTemp = midTemp(qRange);
    const cool = regime
      ? detectCoolingKind(regime.coolingMedium.en, t)
      : quenchStep
        ? detectCoolingKind(quenchStep.coolingMedium.en, t)
        : { kind: 'oil' as const, label: t.cycleChart.cooling.oil };

    const coolSlopeWidth = cool.kind === 'water' ? 4 : cool.kind === 'oil' ? 7 : 10;
    const isHss = regime ? regime.temperCycles === 3 : thermalClass === 'high_speed';
    const preheatStages = getDefaultPreheatStages(steel);
    const isDoubleTemper = regime
      ? regime.temperCycles === 2
      : DOUBLE_TEMPER_IDS.has(steel.id);

    let tTemp: number;
    let temperTitle: string;
    let temperTempLabel: string;

    if (regime && regime.temperTempC) {
      // Single Source of Truth: plot ONLY the chosen regime's exact tempering window
      const [lo, hi] = regime.temperTempC;
      tTemp =
        regime.kind === 'quench_low_temper' && steel.id === 'skd11'
          ? 190
          : Math.round((lo + hi) / 2);
      const baseLabel =
        regime.kind === 'quench_low_temper'
          ? t.cycleChart.stages.lowTemper
          : regime.kind === 'quench_medium_temper'
            ? t.cycleChart.stages.mediumTemper
            : t.cycleChart.stages.highTemper;
      const cycleSuffix =
        regime.temperCycles === 3
          ? ' (3×)'
          : regime.temperCycles === 2
            ? ' (2×2h)'
            : '';
      temperTitle = `${baseLabel}${cycleSuffix}`;
      temperTempLabel = formatRange(regime.temperTempC);
    } else {
      const temperPlot = resolveTemperingPlot(steel, temperSteps, t, isDoubleTemper, isHss);
      tTemp = temperPlot.plotTempC;
      temperTitle = temperPlot.title;
      temperTempLabel = temperPlot.tempLabel;
    }

    if (preheatStages === 2) {
      // 2-stage Preheat (600–650 °C & 800–850 °C) -> Austenitize -> Quench -> Single / Double / Triple Temper
      const qEnd = 42;
      const quenchBottomX = qEnd + coolSlopeWidth;

      points.push(
        { x: 8, tempC: 625, segmentKind: 'heating' },
        { x: 15, tempC: 625, segmentKind: 'soaking' },
        { x: 20, tempC: 825, segmentKind: 'heating' },
        { x: 27, tempC: 825, segmentKind: 'soaking' },
        { x: 34, tempC: qTemp, segmentKind: 'heating' },
        { x: qEnd, tempC: qTemp, segmentKind: 'soaking' },
        { x: quenchBottomX, tempC: ROOM_TEMP, segmentKind: 'cooling' }
      );

      annotations.push(
        {
          x: 11.5,
          tempC: 625,
          title: t.cycleChart.stages.preheat1,
          tempLabel: '600–650 °C',
          kind: 'heating',
        },
        {
          x: 23.5,
          tempC: 825,
          title: t.cycleChart.stages.preheat2,
          tempLabel: '800–850 °C',
          kind: 'heating',
        },
        {
          x: 38,
          tempC: qTemp,
          title: t.cycleChart.stages.austenitize,
          tempLabel: formatRange(qRange),
          kind: 'soaking',
        }
      );

      coolingLabels.push({
        x: quenchBottomX - 1,
        tempC: Math.round(qTemp * 0.66),
        label: cool.label,
        kind: cool.kind,
      });

      if (isHss) {
        // Triple temper compact waves
        const t1 = quenchBottomX + 4;
        points.push(
          { x: t1, tempC: tTemp, segmentKind: 'tempering' },
          { x: t1 + 7, tempC: tTemp, segmentKind: 'tempering' },
          { x: t1 + 11, tempC: ROOM_TEMP, segmentKind: 'cooling' },
          { x: t1 + 15, tempC: tTemp, segmentKind: 'tempering' },
          { x: t1 + 22, tempC: tTemp, segmentKind: 'tempering' },
          { x: t1 + 26, tempC: ROOM_TEMP, segmentKind: 'cooling' },
          { x: t1 + 30, tempC: tTemp, segmentKind: 'tempering' },
          { x: Math.min(93, t1 + 37), tempC: tTemp, segmentKind: 'tempering' },
          { x: 97, tempC: ROOM_TEMP, segmentKind: 'cooling' }
        );
        annotations.push({
          x: Math.min(82, t1 + 18.5),
          tempC: tTemp,
          title: temperTitle,
          tempLabel: temperTempLabel,
          kind: 'tempering',
        });
      } else if (isDoubleTemper) {
        const t1Start = quenchBottomX + 5;
        points.push(
          { x: t1Start, tempC: tTemp, segmentKind: 'tempering' },
          { x: t1Start + 11, tempC: tTemp, segmentKind: 'tempering' },
          { x: t1Start + 15, tempC: ROOM_TEMP, segmentKind: 'cooling' },
          { x: t1Start + 19, tempC: tTemp, segmentKind: 'tempering' },
          { x: Math.min(92, t1Start + 30), tempC: tTemp, segmentKind: 'tempering' },
          { x: 97, tempC: ROOM_TEMP, segmentKind: 'cooling' }
        );
        annotations.push({
          x: Math.min(80, t1Start + 15),
          tempC: tTemp,
          title: temperTitle,
          tempLabel: temperTempLabel,
          kind: 'tempering',
        });
      } else {
        const tStart = quenchBottomX + 6;
        points.push(
          { x: tStart, tempC: tTemp, segmentKind: 'tempering' },
          { x: 88, tempC: tTemp, segmentKind: 'tempering' },
          { x: 97, tempC: ROOM_TEMP, segmentKind: 'cooling' }
        );
        annotations.push({
          x: (tStart + 88) / 2,
          tempC: tTemp,
          title: temperTitle,
          tempLabel: temperTempLabel,
          kind: 'tempering',
        });
      }
    } else if (preheatStages === 1) {
      // 1-stage Preheat (600–650 °C) -> Austenitize -> Quench -> Temper
      const qEnd = 46;
      const quenchBottomX = qEnd + coolSlopeWidth;
      const tStart = quenchBottomX + 8;

      points.push(
        { x: 13, tempC: 625, segmentKind: 'heating' },
        { x: 23, tempC: 625, segmentKind: 'soaking' },
        { x: 33, tempC: qTemp, segmentKind: 'heating' },
        { x: qEnd, tempC: qTemp, segmentKind: 'soaking' },
        { x: quenchBottomX, tempC: ROOM_TEMP, segmentKind: 'cooling' },
        { x: tStart, tempC: tTemp, segmentKind: 'tempering' },
        { x: 87, tempC: tTemp, segmentKind: 'tempering' },
        { x: 97, tempC: ROOM_TEMP, segmentKind: 'cooling' }
      );

      annotations.push(
        {
          x: 18,
          tempC: 625,
          title: t.cycleChart.stages.preheat,
          tempLabel: '600–650 °C',
          kind: 'heating',
        },
        {
          x: 39.5,
          tempC: qTemp,
          title: t.cycleChart.stages.austenitize,
          tempLabel: formatRange(qRange),
          kind: 'soaking',
        },
        {
          x: Math.min(80, (tStart + 87) / 2),
          tempC: tTemp,
          title: temperTitle,
          tempLabel: temperTempLabel,
          kind: 'tempering',
        }
      );

      coolingLabels.push({
        x: quenchBottomX + 1,
        tempC: Math.round(qTemp * 0.72),
        label: cool.label,
        kind: cool.kind,
      });
    } else {
      // Direct ramp -> Austenitize -> Quench -> Temper -> Air cool
      const qEnd = 38;
      const quenchBottomX = qEnd + coolSlopeWidth;
      const tStart = quenchBottomX + 13;

      points.push(
        { x: 20, tempC: qTemp, segmentKind: 'heating' },
        { x: qEnd, tempC: qTemp, segmentKind: 'soaking' },
        { x: quenchBottomX, tempC: ROOM_TEMP, segmentKind: 'cooling' },
        { x: tStart, tempC: tTemp, segmentKind: 'tempering' },
        { x: 87, tempC: tTemp, segmentKind: 'tempering' },
        { x: 97, tempC: ROOM_TEMP, segmentKind: 'cooling' }
      );

      annotations.push(
        {
          x: 29,
          tempC: qTemp,
          title: t.cycleChart.stages.austenitize,
          tempLabel: formatRange(qRange),
          kind: 'soaking',
        },
        {
          x: Math.min(80, (tStart + 87) / 2),
          tempC: tTemp,
          title: temperTitle,
          tempLabel: temperTempLabel,
          kind: 'tempering',
        }
      );

      coolingLabels.push({
        x: quenchBottomX + 1,
        tempC: Math.round(qTemp * 0.72),
        label: cool.label,
        kind: cool.kind,
      });
    }
  }

  // Compute crisp Y ceiling with breathing room above peak temperature
  const maxPeak = Math.max(
    ...points.map((p) => p.tempC),
    steel.criticalTemperatures.ac3 ?? 0,
    steel.criticalTemperatures.ac1 ?? 0
  );
  const yMax = maxPeak > 1150 ? 1450 : maxPeak > 960 ? 1200 : 1050;

  return {
    mode: effectiveMode,
    yMax,
    points,
    annotations,
    coolingLabels,
    showSensitizationBand,
  };
}
