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
  decarburizationWarning: boolean;
  nonHardenableNote: NonHardenableNoteType;
  targetTempRangeC: [number, number] | null;
  targetProcessLabel: 'quenching' | 'annealing';
  rateMinPerMm: number;
}

export interface AppliedHeatingPlan {
  steelId: string;
  regimeId?: string;
  geometry: PartShape;
  dimensionMm: number;
  furnaceType: FurnaceType;
  heatingMinutes: number;
  soakingMinutes: number;
  totalMinutes: number;
  preheatLevel: PreheatLevel;
  preheatWarning: boolean;
  decarburizationWarning: boolean;
  customHardnessRequirement?: string;
}

const HSS_IDS = new Set(['80w18cr4v1', '75w18v', '75w6mo5', '75w12v2co2']);

export const TWO_STAGE_PREHEAT_IDS = new Set([
  // High-alloy cold/hot work tool steels (Cr12, Cr5MoV, W9, etc.)
  'skd11',
  'skd61',
  '210cr12',
  '30cr2w8v',
  '130cr5',
  '90w9',
  '100crwmn',
  '120crmnsi',
  // High-speed steels (HSS)
  '80w18cr4v1',
  '75w18v',
  '75w6mo5',
  '75w12v2co2',
]);

/**
 * Recommended preheating stage count for thermal cycle visualization and furnace planning:
 * 2 = High-alloy tool steels & HSS (600–650 °C & 800–850 °C)
 * 1 = Medium-alloy tool steels, bearing steels, alloy structural & alloy spring steels (600–650 °C)
 * 0 = Plain carbon structural / low-carbon steels
 */
export function getDefaultPreheatStages(steel: SteelGrade): 0 | 1 | 2 {
  if (TWO_STAGE_PREHEAT_IDS.has(steel.id)) {
    return 2;
  }
  if (
    steel.category === 'tool_steel' ||
    steel.category === 'bearing_steel' ||
    steel.category === 'alloy_structural' ||
    (steel.category === 'spring_steel' && steel.id !== '65mn')
  ) {
    return 1;
  }
  return 0;
}

export function needsDecarburizationProtection(steel: SteelGrade, furnace: FurnaceType): boolean {
  if (furnace !== 'box') return false;
  const carbonMax = steel.composition.find((c) => c.symbol === 'C')?.max ?? 0;
  return (
    carbonMax >= 0.3 ||
    steel.category === 'tool_steel' ||
    steel.category === 'alloy_structural' ||
    steel.category === 'bearing_steel' ||
    steel.category === 'spring_steel'
  );
}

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

  // Soaking time (counted AFTER workpiece reaches uniform temperature)
  let soakingMinutes: number;
  if (thermalClass === 'high_speed') {
    // High-speed steels require VERY SHORT high-heat soak to avoid grain coarsening/melting
    soakingMinutes = Math.max(3, Math.round(thickness * 0.14 * shapeFactor));
  } else if (thermalClass === 'high_alloy_tool') {
    // High-alloy tool/die steels: ~25–40 min post-equalization soak (~30 min typical for SKD11) to avoid oversoaking
    soakingMinutes = Math.min(45, Math.max(25, Math.round(20 + thickness * 0.25 * shapeFactor)));
  } else {
    // Carbon & low-alloy structural steels (~0.4 min/mm, min 15 min)
    soakingMinutes = Math.max(15, Math.round(thickness * 0.4 * shapeFactor));
  }

  // Preheat determination
  const isThick = thickness > 50;
  const defaultStages = getDefaultPreheatStages(steel);
  let preheatLevel: PreheatLevel = 'none';
  let preheatReason: HeatingCalcResult['preheatReason'] = 'none';

  if (defaultStages === 2) {
    preheatLevel = 'double';
    preheatReason = thermalClass === 'high_speed' ? 'hss' : isThick ? 'both' : 'high_alloy';
  } else if ((defaultStages === 1 || thermalClass === 'high_alloy_tool') && isThick) {
    preheatLevel = 'single';
    preheatReason = 'both';
  } else if (defaultStages === 1 || thermalClass === 'high_alloy_tool') {
    preheatLevel = 'single';
    preheatReason = 'high_alloy';
  } else if (isThick) {
    preheatLevel = 'single';
    preheatReason = 'thick_section';
  }

  const decarburizationWarning = needsDecarburizationProtection(steel, furnace);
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
    decarburizationWarning,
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
