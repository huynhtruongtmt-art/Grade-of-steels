export type Language = 'vi' | 'en';

export type Theme = 'dark' | 'light';

export type VerificationStatus = 'verified' | 'unverified';

export type MetallurgicalGroup =
  | 'carbon'
  | 'structural_alloy'
  | 'carburizing'
  | 'cold_work_tool'
  | 'hot_work_hss'
  | 'stainless_special';

export type RegimeKind =
  | 'annealing'
  | 'normalizing'
  | 'solution_annealing'
  | 'carburizing_quench'
  | 'quench_low_temper'
  | 'quench_medium_temper'
  | 'quench_high_temper';

export interface LocalizedText {
  vi: string;
  en: string;
}

export type SteelCategory =
  | 'carbon_structural'
  | 'alloy_structural'
  | 'carburizing'
  | 'spring_steel'
  | 'tool_steel'
  | 'bearing_steel'
  | 'special_steel';

export type ElementSymbol =
  | 'C'
  | 'Si'
  | 'Mn'
  | 'P'
  | 'S'
  | 'Cr'
  | 'Mo'
  | 'Ni'
  | 'V'
  | 'W'
  | 'Ti'
  | 'B'
  | 'Co';

export interface ChemicalElementRange {
  symbol: ElementSymbol;
  min?: number;
  max: number;
  typical?: number;
}

export interface CriticalTemperatures {
  ac1: number | null;
  ac3: number | null;
  ac3Label?: 'Ac3' | 'Acm';
  ms: number | null;
  mf: number | null;
}

export type HeatTreatmentProcessType =
  | 'annealing'
  | 'normalizing'
  | 'carburizing'
  | 'quenching'
  | 'tempering';

export type LocalizedOrPlain = string | LocalizedText;

export interface HeatTreatmentStep {
  process: HeatTreatmentProcessType;
  stepLabel?: LocalizedText;
  tempRangeC: [number, number];
  coolingMedium: LocalizedText;
  targetHardness?: LocalizedOrPlain;
  notes?: LocalizedText;
}

export interface HeatTreatmentRegime {
  id: string;
  kind: RegimeKind;
  name: LocalizedText;
  austenitizeTempC: [number, number];
  coolingMedium: LocalizedText;
  temperTempC?: [number, number];
  temperCycles?: number;
  temperHoldingNote?: LocalizedText;
  carburizeTempC?: [number, number];
  caseDepthNote?: LocalizedText;
  targetHardnessHRC?: [number, number];
  targetHardnessHB?: [number, number];
  targetHardnessText?: LocalizedText;
  isHardening: boolean;
  notes?: LocalizedText;
}

export interface MechanicalProperties {
  tensileStrengthMPa: LocalizedOrPlain;
  yieldStrengthMPa: LocalizedOrPlain;
  elongationPercent: LocalizedOrPlain;
  annealedHardnessHB: LocalizedOrPlain;
  quenchedTemperedHRC: LocalizedOrPlain;
}

export interface SourceReference {
  bookTitle: string;
  pages?: string;
  mappedAisiGrade?: string;
  note: LocalizedText;
}

export interface SteelStandards {
  jis: string;
  aisi: string;
  din: string;
  tcvn: string;
  gost?: string;
}

export interface SteelGrade {
  id: string;
  primaryName: string;
  category: SteelCategory;
  verificationStatus: VerificationStatus;
  primaryStandard: string;
  metallurgicalGroup: MetallurgicalGroup;
  mechanicalContext: LocalizedText;
  maxHardenableMm: number | null;
  allowVacuumGasQuench: boolean;
  standards: SteelStandards;
  aliases: string[];
  composition: ChemicalElementRange[];
  criticalTemperatures: CriticalTemperatures;
  mechanicalProperties: MechanicalProperties;
  recommendedProcess: {
    summary: LocalizedText;
    steps: HeatTreatmentStep[];
  };
  regimes: HeatTreatmentRegime[];
  description: LocalizedText;
  applications: LocalizedText[];
  notes: LocalizedText;
  sourceRef: SourceReference[];
}
