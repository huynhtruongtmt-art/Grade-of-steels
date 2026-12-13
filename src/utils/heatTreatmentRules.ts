import type {
  HeatTreatmentRegime,
  Language,
  LocalizedText,
  MetallurgicalGroup,
  SteelGrade,
} from '../types/steel';
import { convertHardness } from './hardnessConverter';
import {
  detectNonHardenableNote,
  needsDecarburizationProtection,
  type FurnaceType,
  type PartShape,
} from './heatingCalculator';

export const METALLURGICAL_GROUP_GUIDELINES: Record<MetallurgicalGroup, LocalizedText> = {
  carbon: {
    vi: 'Nhóm thép Carbon: độ thấm tôi thấp, chỉ thấm cứng hiệu quả ở tiết diện mỏng; dễ cong vênh/nứt khi tôi nước nếu có góc sắc — bắt buộc ram ngay sau khi tôi.',
    en: 'Carbon steel group: low hardenability limited to thin sections; prone to quench cracking in water near sharp corners — temper immediately after quenching.',
  },
  structural_alloy: {
    vi: 'Nhóm hợp kim kết cấu: thường tôi dầu kết hợp ram cao hóa tốt; chú ý tránh vùng giòn ram (~250–400 °C) và làm nguội nhanh sau ram với mác không chứa Mo.',
    en: 'Structural alloy group: typically oil-quenched and high-tempered (Q&T); avoid 250–400 °C temper embrittlement and cool rapidly after temper for Mo-free grades.',
  },
  carburizing: {
    vi: 'Nhóm thấm carbon: bắt buộc chỉ định chiều sâu lớp thấm hiệu dụng (CHD) trên bản vẽ; kiểm soát khí quyển thấm (900–930 °C), tôi dầu và ram thấp 160–200 °C.',
    en: 'Carburizing group: specify effective case depth (CHD) on drawings; control carburizing atmosphere (900–930 °C), oil quench, and low-temper at 160–200 °C.',
  },
  cold_work_tool: {
    vi: 'Nhóm dụng cụ làm việc nguội: ủ khử ứng suất sau gia công thô, nung phân cấp để tránh sốc nhiệt, chuyển ram ngay ở 50–70 °C và ram nhiều lần (nguội về nhiệt độ phòng giữa các lần).',
    en: 'Cold-work tool group: stress-relieve after roughing, preheat in stages against thermal shock, transfer to temper at 50–70 °C, and double-temper with room-temp cool between cycles.',
  },
  hot_work_hss: {
    vi: 'Nhóm dụng cụ nóng & Thép gió: nhiệt độ Austenit hóa cao, bắt buộc nung phân cấp 2 bậc (600–650 °C & 800–850 °C) và ram cao 2–3 lần để hoàn tất hóa bền thứ cấp.',
    en: 'Hot-work & HSS group: high austenitizing temperatures require mandatory 2-stage preheat (600–650 °C & 800–850 °C) and 2–3× high tempering for complete secondary hardening.',
  },
  stainless_special: {
    vi: 'Nhóm không gỉ & đặc biệt: bảo vệ bề mặt chống oxy hóa khi nung; nguội nhanh qua vùng tiết cacbit (450–850 °C) với thép Austenit và tránh vùng ram làm giảm khả năng chống gỉ.',
    en: 'Stainless & special group: protect surfaces from oxidation during heating; quench rapidly through 450–850 °C sensitization band (austenitic) and avoid corrosion-degrading temper bands.',
  },
};

export interface VacuumCheckResult {
  blocked: boolean;
  reason: LocalizedText | null;
}

/**
 * Checks whether Vacuum N2 Gas Quenching furnace is metallurgically incompatible
 * for the given steel grade and selected regime.
 */
export function checkVacuumFurnaceCompatibility(
  steel: SteelGrade,
  regime?: HeatTreatmentRegime | null
): VacuumCheckResult {
  // Bright annealing / normalizing in vacuum (non-hardening) is technically permissible
  if (regime && !regime.isHardening && regime.kind !== 'solution_annealing') {
    return { blocked: false, reason: null };
  }

  // Plain low-carbon steels without a hardening regime (only annealing/normalizing)
  if (!regime && detectNonHardenableNote(steel) === 'low_carbon') {
    return { blocked: false, reason: null };
  }

  if (!steel.allowVacuumGasQuench) {
    if (detectNonHardenableNote(steel) === 'austenitic') {
      return {
        blocked: true,
        reason: {
          vi: `${steel.primaryName} cần nguội cực nhanh trong nước để vượt vùng tiết cacbit 450–850 °C; tốc độ nguội khí N2 lò chân không không đủ nhanh.`,
          en: `${steel.primaryName} requires rapid water quenching through the 450–850 °C sensitization band; vacuum N2 gas cooling is too slow.`,
        },
      };
    }

    return {
      blocked: true,
      reason: {
        vi: `Không tương thích: ${steel.primaryName} có độ thấm tôi thấp / yêu cầu tôi nước hoặc dầu; tốc độ nguội khí N2 lò chân không không đủ để đạt tổ chức Mactenxit cứng.`,
        en: `Incompatible furnace: ${steel.primaryName} has low hardenability requiring water/oil quenching; vacuum N2 gas cooling rate is insufficient to harden.`,
      },
    };
  }

  return { blocked: false, reason: null };
}

export interface HardenabilityCheckResult {
  exceeded: boolean;
  maxMm: number | null;
  hideMaxHardness: boolean;
  warning: LocalizedText | null;
}

/**
 * Checks whether the effective part section exceeds the grade's through-hardenability limit.
 */
export function checkHardenabilityLimit(
  steel: SteelGrade,
  dimensionMm: number,
  regime?: HeatTreatmentRegime | null
): HardenabilityCheckResult {
  const isHardeningContext = regime ? regime.isHardening : steel.maxHardenableMm !== null;
  if (!isHardeningContext || steel.maxHardenableMm === null) {
    return {
      exceeded: false,
      maxMm: steel.maxHardenableMm,
      hideMaxHardness: false,
      warning: null,
    };
  }

  const limit = steel.maxHardenableMm;
  if (dimensionMm > limit) {
    return {
      exceeded: true,
      maxMm: limit,
      hideMaxHardness: true,
      warning: {
        vi: `Cảnh báo vượt khả năng thấm tôi: Tiết diện ${dimensionMm} mm vượt giới hạn thấm tôi tiêu chuẩn của ${steel.primaryName} (≤ ${limit} mm). Độ cứng lõi sẽ giảm mạnh — không đảm bảo độ cứng tối đa trên toàn tiết diện.`,
        en: `Hardenability limit exceeded: ${dimensionMm} mm section exceeds ${steel.primaryName} through-hardening limit (≤ ${limit} mm). Core hardness will drop — maximum hardness cannot be guaranteed across the section.`,
      },
    };
  }

  return {
    exceeded: false,
    maxMm: limit,
    hideMaxHardness: false,
    warning: null,
  };
}

/**
 * Formats a regime's target hardness with automatic ASTM E140 HRC <-> HB verification,
 * or replaces max hardness with a core-hardness drop warning when hardenability is exceeded.
 */
/**
 * Strips parenthetical max-HRC tag from regime name when hardenability is exceeded,
 * ensuring maximum hardness is never displayed anywhere on the configurator or A4 sheet.
 */
export function formatRegimeDisplayName(
  regime: HeatTreatmentRegime,
  lang: Language,
  hideMaxHardness: boolean
): string {
  const raw = regime.name[lang];
  if (!hideMaxHardness || !regime.isHardening) return raw;
  return raw.replace(/\s*\([^)]*HRC[^)]*\)/gi, '').trim();
}

export function formatSyncedRegimeHardness(
  regime: HeatTreatmentRegime,
  lang: Language,
  hardenability: HardenabilityCheckResult
): string {
  if (hardenability.hideMaxHardness && regime.isHardening) {
    const lim = hardenability.maxMm;
    return lang === 'vi'
      ? `Độ cứng lõi sẽ giảm do vượt giới hạn thấm tôi (> ${lim} mm)`
      : `Core hardness will drop — exceeds hardenability limit (> ${lim} mm)`;
  }

  if (regime.targetHardnessHRC) {
    const [hrcMin, hrcMax] = regime.targetHardnessHRC;
    const hrcStr = `${hrcMin}–${hrcMax} HRC`;

    // Whenever HB is paired with HRC, compute exact ASTM E140 equivalents via hardnessConverter.ts
    if (regime.targetHardnessHB) {
      const convMin = convertHardness('hrc', hrcMin);
      const convMax = convertHardness('hrc', hrcMax);
      if (convMin.hb !== null && convMax.hb !== null) {
        return `${hrcStr} (≈ ${convMin.hb}–${convMax.hb} HB, ASTM E140)`;
      }
    }

    if (regime.kind === 'carburizing_quench') {
      return lang === 'vi' ? `${hrcStr} (bề mặt thấm)` : `${hrcStr} (carburized case)`;
    }
    return hrcStr;
  }

  if (regime.targetHardnessText) {
    return regime.targetHardnessText[lang];
  }

  return '—';
}

export interface GuardrailEvaluationInput {
  steel: SteelGrade;
  regime: HeatTreatmentRegime;
  geometry: PartShape;
  dimensionMm: number;
  furnace: FurnaceType;
}

export interface GuardrailEvaluation {
  vacuumCheck: VacuumCheckResult;
  hardenabilityCheck: HardenabilityCheckResult;
  decarburizationRequired: boolean;
  groupGuideline: LocalizedText;
  canExport: boolean;
}

export function evaluateHeatTreatmentGuardrails(
  input: GuardrailEvaluationInput
): GuardrailEvaluation {
  const { steel, regime, dimensionMm, furnace } = input;
  const vacuumCheck =
    furnace === 'vacuum'
      ? checkVacuumFurnaceCompatibility(steel, regime)
      : { blocked: false, reason: null };
  const hardenabilityCheck = checkHardenabilityLimit(steel, dimensionMm, regime);
  const decarburizationRequired = needsDecarburizationProtection(steel, furnace);
  const groupGuideline = METALLURGICAL_GROUP_GUIDELINES[steel.metallurgicalGroup];

  return {
    vacuumCheck,
    hardenabilityCheck,
    decarburizationRequired,
    groupGuideline,
    canExport: !vacuumCheck.blocked,
  };
}
