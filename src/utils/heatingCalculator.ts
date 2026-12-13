import type { SteelGrade } from '../types/steel';

export type PartShape = 'round' | 'flat';
export type FurnaceType = 'box' | 'salt' | 'vacuum';
export type ThermalClass = 'carbon_low_alloy' | 'high_alloy_tool' | 'high_speed';
export type PreheatLevel = 'none' | 'single' | 'double';
export type NonHardenableNoteType = 'none' | 'low_carbon' | 'austenitic';

export interface HeatingCalcInput {
  steel: SteelGrade;
  shape: PartShape;
  thicknessMm: number;
  furnace: FurnaceType;
}

export interface HeatingCalcResult {
  thermalClass: ThermalClass;
  heatingMinutes: number;
  soakingMinutes: number;
  totalMinutes: number;
  preheatLevel: PreheatLevel;
  preheatReason: 'high_alloy' | 'thick_section' | 'both' | 'hss' | 'none';
  nonHardenableNote: NonHardenableNoteType;
  targetTempRangeC: [number, number] | null;
  targetProcessLabel: 'quenching' | 'annealing';
  rateMinPerMm: number;
}

export interface AppliedHeatingPlan {
  steelId: string;
  geometry: PartShape;
  dimensionMm: number;
  furnaceType: FurnaceType;
  heatingMinutes: number;
  soakingMinutes: number;
  totalMinutes: number;
  preheatLevel: PreheatLevel;
  preheatWarning: boolean;
}

const HSS_IDS = new Set(['80w18cr4v1', '75w18v', '75w6mo5', '75w12v2co2']);

export function classifySteelThermalGroup(steel: SteelGrade): ThermalClass {
  if (HSS_IDS.has(steel.id)) {
    return 'high_speed';
  }
  if (
    steel.category === 'tool_steel' ||
    steel.category === 'bearing_steel' ||
    steel.category === 'special_steel'
  ) {
    return 'high_alloy_tool';
  }
  // High-alloy Ni-Cr structural steels (> 2.5% Ni) also behave closer to low-conductivity high-alloy steels
  const ni = steel.composition.find((c) => c.symbol === 'Ni')?.max ?? 0;
  const cr = steel.composition.find((c) => c.symbol === 'Cr')?.max ?? 0;
  if (ni >= 3.0 || cr >= 4.0) {
    return 'high_alloy_tool';
  }
  return 'carbon_low_alloy';
}

const FURNACE_RATES: Record<FurnaceType, Record<ThermalClass, number>> = {
  box: {
    carbon_low_alloy: 1.0,
    high_alloy_tool: 1.4,
    high_speed: 1.5,
  },
  salt: {
    carbon_low_alloy: 0.3,
    high_alloy_tool: 0.45,
    high_speed: 0.5,
  },
  vacuum: {
    carbon_low_alloy: 1.25,
    high_alloy_tool: 1.65,
    high_speed: 1.8,
  },
};

export function detectNonHardenableNote(steel: SteelGrade): NonHardenableNoteType {
  // Austenitic stainless (4Cr18Ni9 / SUS304) and Hadfield Mn steel (110Mn13)
  if (
    steel.criticalTemperatures.ac1 === null ||
    steel.id === '4cr18ni9' ||
    steel.id === '110mn13'
  ) {
    return 'austenitic';
  }

  // Plain low-carbon steels (C max <= 0.25%, excluding alloy carburizing & special/stainless steels)
  const carbonMax = steel.composition.find((c) => c.symbol === 'C')?.max ?? 1;
  if (
    carbonMax <= 0.25 &&
    steel.category !== 'carburizing' &&
    steel.category !== 'special_steel'
  ) {
    return 'low_carbon';
  }

  return 'none';
}

export function calculateHeatingTime(input: HeatingCalcInput): HeatingCalcResult {
  const { steel, shape, furnace } = input;
  const thickness = Math.max(1, Math.min(500, Number.isFinite(input.thicknessMm) ? input.thicknessMm : 30));

  const thermalClass = classifySteelThermalGroup(steel);
  const shapeFactor = shape === 'flat' ? 1.35 : 1.0;
  const baseRate = FURNACE_RATES[furnace][thermalClass];
  const effectiveRate = Math.round(baseRate * shapeFactor * 100) / 100;

  // Heating time to reach target austenitizing temperature
  const heatingMinutes = Math.max(8, Math.round(thickness * baseRate * shapeFactor));

  // Soaking time depends on alloy carbide dissolution kinetics
  let soakingMinutes: number;
  if (thermalClass === 'high_speed') {
    // High-speed steels require VERY SHORT high-heat soak to avoid grain coarsening/melting
    soakingMinutes = Math.max(3, Math.round(thickness * 0.14 * shapeFactor));
  } else if (thermalClass === 'high_alloy_tool') {
    // High-alloy tool/die steels require longer soak (~0.85 min/mm, min 20 min) to dissolve Cr/W/V carbides
    soakingMinutes = Math.max(20, Math.round(thickness * 0.85 * shapeFactor));
  } else {
    // Carbon & low-alloy structural steels (~0.4 min/mm, min 15 min)
    soakingMinutes = Math.max(15, Math.round(thickness * 0.4 * shapeFactor));
  }

  // Preheat determination
  const isThick = thickness > 50;
  let preheatLevel: PreheatLevel = 'none';
  let preheatReason: HeatingCalcResult['preheatReason'] = 'none';

  if (thermalClass === 'high_speed' || steel.id === '30cr2w8v') {
    preheatLevel = 'double';
    preheatReason = 'hss';
  } else if (thermalClass === 'high_alloy_tool' && isThick) {
    preheatLevel = 'single';
    preheatReason = 'both';
  } else if (thermalClass === 'high_alloy_tool') {
    preheatLevel = 'single';
    preheatReason = 'high_alloy';
  } else if (isThick) {
    preheatLevel = 'single';
    preheatReason = 'thick_section';
  }

  const nonHardenableNote = detectNonHardenableNote(steel);

  // Extract recommended target temperature range appropriate for steel family
  const quenchStep = steel.recommendedProcess.steps.find((s) => s.process === 'quenching');
  const normStep = steel.recommendedProcess.steps.find((s) => s.process === 'normalizing');
  const annealStep = steel.recommendedProcess.steps.find((s) => s.process === 'annealing');
  const targetStep =
    nonHardenableNote === 'low_carbon'
      ? (normStep ?? annealStep ?? quenchStep)
      : nonHardenableNote === 'austenitic'
        ? (annealStep ?? quenchStep)
        : (quenchStep ?? annealStep);

  return {
    thermalClass,
    heatingMinutes,
    soakingMinutes,
    totalMinutes: heatingMinutes + soakingMinutes,
    preheatLevel,
    preheatReason,
    nonHardenableNote,
    targetTempRangeC: targetStep ? targetStep.tempRangeC : null,
    targetProcessLabel: quenchStep ? 'quenching' : 'annealing',
    rateMinPerMm: effectiveRate,
  };
}

export function formatMinutesToDuration(minutes: number, lang: 'vi' | 'en'): string {
  const hrs = Math.floor(minutes / 60);
  const mins = minutes % 60;
  if (hrs === 0) {
    return lang === 'vi' ? `${mins} phút` : `${mins} min`;
  }
  if (mins === 0) {
    return lang === 'vi' ? `${hrs} giờ` : `${hrs} hr`;
  }
  return lang === 'vi' ? `${hrs} giờ ${mins} phút` : `${hrs} hr ${mins} min`;
}

export function formatPartDimensionShort(geometry: PartShape, dimensionMm: number): string {
  return geometry === 'round' ? `Ø${dimensionMm} mm` : `T = ${dimensionMm} mm`;
}

export function formatPartDimensionFull(
  geometry: PartShape,
  dimensionMm: number,
  lang: 'vi' | 'en'
): string {
  if (geometry === 'round') {
    return lang === 'vi' ? `Trụ tròn Ø${dimensionMm} mm` : `Round Bar Ø${dimensionMm} mm`;
  }
  return lang === 'vi' ? `Tấm dày ${dimensionMm} mm` : `Flat Plate ${dimensionMm} mm`;
}
