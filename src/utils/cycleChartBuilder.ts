import type { Translations } from '../i18n/types';
import type { SteelGrade } from '../types/steel';
import { classifySteelThermalGroup, detectNonHardenableNote } from './heatingCalculator';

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
  if (lower.includes('oil') && !lower.includes('still room air')) {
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

  // 4. Directly hardenable steels (medium/high-C, alloy, spring, tool, bearing, martensitic heat-resistant)
  const modes: CycleMode[] = ['quench_temper'];
  if (steel.recommendedProcess.steps.some((s) => s.process === 'normalizing')) {
    modes.push('normalizing');
  }
  if (steel.recommendedProcess.steps.some((s) => s.process === 'annealing')) {
    modes.push('annealing');
  }
  return modes;
}

export function buildThermalCycle(
  steel: SteelGrade,
  mode: CycleMode,
  t: Translations
): BuiltCycle {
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

  if (mode === 'solution_annealing') {
    const step = annealStep ?? quenchStep;
    const range: [number, number] = step ? step.tempRangeC : [1050, 1100];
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
  } else if (mode === 'carburizing_quench') {
    const cRange: [number, number] = carbStep ? carbStep.tempRangeC : [900, 930];
    const qRange: [number, number] = quenchStep ? quenchStep.tempRangeC : [810, 840];
    const tRange: [number, number] = temperStep ? temperStep.tempRangeC : [160, 200];
    const cTemp = midTemp(cRange);
    const qTemp = midTemp(qRange);
    const tTemp = midTemp(tRange);
    const cool = quenchStep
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
        title: t.cycleChart.stages.temper,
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
  } else if (mode === 'normalizing') {
    const range: [number, number] = normStep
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
  } else if (mode === 'annealing') {
    const range: [number, number] = annealStep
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
    const qRange: [number, number] = quenchStep ? quenchStep.tempRangeC : [830, 860];
    const tRange: [number, number] = temperStep ? temperStep.tempRangeC : [200, 500];
    const qTemp = midTemp(qRange);
    const tTemp = midTemp(tRange);
    const cool = quenchStep
      ? detectCoolingKind(quenchStep.coolingMedium.en, t)
      : { kind: 'oil' as const, label: t.cycleChart.cooling.oil };

    const coolSlopeWidth = cool.kind === 'water' ? 4 : cool.kind === 'oil' ? 7 : 12;
    const isHss = thermalClass === 'high_speed' || steel.id === '30cr2w8v';
    const needsPreheat = thermalClass === 'high_alloy_tool';
    const isDoubleTemper = ['skd11', 'skd61', '210cr12', '130cr5'].includes(steel.id);

    if (isHss) {
      // 2-stage Preheat -> High-Heat Austenitize -> Quench -> Triple Temper
      points.push(
        { x: 10, tempC: 650, segmentKind: 'heating' },
        { x: 17, tempC: 650, segmentKind: 'soaking' },
        { x: 22, tempC: 830, segmentKind: 'heating' },
        { x: 29, tempC: 830, segmentKind: 'soaking' },
        { x: 36, tempC: qTemp, segmentKind: 'heating' },
        { x: 42, tempC: qTemp, segmentKind: 'soaking' },
        { x: 42 + coolSlopeWidth, tempC: ROOM_TEMP, segmentKind: 'cooling' },
        // Triple temper compact waves
        { x: 54, tempC: tTemp, segmentKind: 'tempering' },
        { x: 61, tempC: tTemp, segmentKind: 'tempering' },
        { x: 65, tempC: ROOM_TEMP, segmentKind: 'cooling' },
        { x: 70, tempC: tTemp, segmentKind: 'tempering' },
        { x: 77, tempC: tTemp, segmentKind: 'tempering' },
        { x: 81, tempC: ROOM_TEMP, segmentKind: 'cooling' },
        { x: 85, tempC: tTemp, segmentKind: 'tempering' },
        { x: 92, tempC: tTemp, segmentKind: 'tempering' },
        { x: 97, tempC: ROOM_TEMP, segmentKind: 'cooling' }
      );

      annotations.push(
        {
          x: 13.5,
          tempC: 650,
          title: t.cycleChart.stages.preheat1,
          tempLabel: '650 °C',
          kind: 'heating',
        },
        {
          x: 25.5,
          tempC: 830,
          title: t.cycleChart.stages.preheat2,
          tempLabel: '830 °C',
          kind: 'heating',
        },
        {
          x: 39,
          tempC: qTemp,
          title: t.cycleChart.stages.austenitize,
          tempLabel: formatRange(qRange),
          kind: 'soaking',
        },
        {
          x: 73.5,
          tempC: tTemp,
          title: t.cycleChart.stages.tripleTemper,
          tempLabel: formatRange(tRange),
          kind: 'tempering',
        }
      );
      coolingLabels.push({
        x: 44 + coolSlopeWidth,
        tempC: Math.round(qTemp * 0.68),
        label: cool.label,
        kind: cool.kind,
      });
    } else if (needsPreheat) {
      // 1-stage Preheat (650 °C) -> Austenitize -> Quench -> Single/Double Temper
      const qEnd = 46;
      const quenchBottomX = qEnd + coolSlopeWidth;

      points.push(
        { x: 13, tempC: 650, segmentKind: 'heating' },
        { x: 23, tempC: 650, segmentKind: 'soaking' },
        { x: 33, tempC: qTemp, segmentKind: 'heating' },
        { x: qEnd, tempC: qTemp, segmentKind: 'soaking' },
        { x: quenchBottomX, tempC: ROOM_TEMP, segmentKind: 'cooling' }
      );

      annotations.push(
        {
          x: 18,
          tempC: 650,
          title: t.cycleChart.stages.preheat,
          tempLabel: '650 °C',
          kind: 'heating',
        },
        {
          x: 39.5,
          tempC: qTemp,
          title: t.cycleChart.stages.austenitize,
          tempLabel: formatRange(qRange),
          kind: 'soaking',
        }
      );

      coolingLabels.push({
        x: quenchBottomX + 1,
        tempC: Math.round(qTemp * 0.56),
        label: cool.label,
        kind: cool.kind,
      });

      if (isDoubleTemper) {
        const t1Start = quenchBottomX + 5;
        points.push(
          { x: t1Start, tempC: tTemp, segmentKind: 'tempering' },
          { x: t1Start + 10, tempC: tTemp, segmentKind: 'tempering' },
          { x: t1Start + 14, tempC: ROOM_TEMP, segmentKind: 'cooling' },
          { x: t1Start + 18, tempC: tTemp, segmentKind: 'tempering' },
          { x: Math.min(92, t1Start + 28), tempC: tTemp, segmentKind: 'tempering' },
          { x: 97, tempC: ROOM_TEMP, segmentKind: 'cooling' }
        );
        annotations.push({
          x: Math.min(82, t1Start + 14),
          tempC: tTemp,
          title: t.cycleChart.stages.doubleTemper,
          tempLabel: formatRange(tRange),
          kind: 'tempering',
        });
      } else {
        const tStart = quenchBottomX + 6;
        points.push(
          { x: tStart, tempC: tTemp, segmentKind: 'tempering' },
          { x: 86, tempC: tTemp, segmentKind: 'tempering' },
          { x: 97, tempC: ROOM_TEMP, segmentKind: 'cooling' }
        );
        annotations.push({
          x: (tStart + 86) / 2,
          tempC: tTemp,
          title: t.cycleChart.stages.temper,
          tempLabel: formatRange(tRange),
          kind: 'tempering',
        });
      }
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
        { x: 86, tempC: tTemp, segmentKind: 'tempering' },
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
          x: (tStart + 86) / 2,
          tempC: tTemp,
          title: t.cycleChart.stages.temper,
          tempLabel: formatRange(tRange),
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
    mode,
    yMax,
    points,
    annotations,
    coolingLabels,
    showSensitizationBand,
  };
}
