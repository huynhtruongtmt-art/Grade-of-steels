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

    if (steel.metallurgicalGroup === 'carbon') {
      return {
        blocked: true,
        reason: {
          vi: `Không tương thích: ${steel.primaryName} là thép carbon có độ thấm tôi thấp, yêu cầu tôi nước/dầu; tốc độ nguội khí N2 lò chân không không đủ để tôi cứng Mactenxit.`,
          en: `Incompatible furnace: ${steel.primaryName} is a low-hardenability carbon steel requiring water/oil quenching; vacuum N2 gas cooling rate is insufficient to harden.`,
        },
      };
    }

    const qStep = steel.recommendedProcess.steps.find((st) => st.process === 'quenching');
    const medVi = qStep ? qStep.coolingMedium.vi : 'dầu tôi';
    const medEn = qStep ? qStep.coolingMedium.en : 'quench oil';

    return {
      blocked: true,
      reason: {
        vi: `Không hỗ trợ tôi khí N2 chân không: môi trường tôi quy định cho ${steel.primaryName} là ${medVi} (chưa có dữ liệu đối chiếu tôi khí áp suất cao; cần lò tôi dầu hoặc lò chân không buồng dầu).`,
        en: `Vacuum N2 gas quench not supported: specified quench medium for ${steel.primaryName} is ${medEn} (no verified high-pressure gas-quench spec; use oil quenching or an oil-quench vacuum furnace).`,
      },
    };
  }

  return { blocked: false, reason: null };
}

export interface HardenabilityCheckResult {
  exceeded: boolean;
  maxMm: number | null;
  warning: LocalizedText | null;
}

/**
 * Checks whether the effective part section exceeds the grade's through-hardenability limit.
 * Never erases the target hardness; instead returns a dedicated warning to display separately.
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
      warning: null,
    };
  }

  const limit = steel.maxHardenableMm;
  if (dimensionMm > limit) {
    return {
      exceeded: true,
      maxMm: limit,
      warning: {
        vi: `Cảnh báo vượt khả năng thấm tôi: Tiết diện ${dimensionMm} mm vượt giới hạn thấm tôi tiêu chuẩn của ${steel.primaryName} (≤ ${limit} mm). Độ cứng lõi sẽ giảm — cần xác nhận độ cứng yêu cầu theo bản vẽ (bề mặt / lõi).`,
        en: `Hardenability limit exceeded: ${dimensionMm} mm section exceeds ${steel.primaryName} through-hardening limit (≤ ${limit} mm). Core hardness will drop — verify drawing-specified surface/core hardness.`,
      },
    };
  }

  return {
    exceeded: false,
    maxMm: limit,
    warning: null,
  };
}

/**
 * Formats a regime's display name (kept intact even when hardenability warning is active).
 */
export function formatRegimeDisplayName(
  regime: HeatTreatmentRegime,
  lang: Language
): string {
  return regime.name[lang];
}

/**
 * Formats a regime's target hardness with automatic ASTM E140 HRC <-> HB verification,
 * supports HB-only targets (< 20 HRC), and honors preparer-entered custom hardness overrides.
 */
export function formatSyncedRegimeHardness(
  regime: HeatTreatmentRegime,
  lang: Language,
  customHardnessOverride?: string
): string {
  if (customHardnessOverride && customHardnessOverride.trim().length > 0) {
    return customHardnessOverride.trim();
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

  if (regime.targetHardnessHB) {
    const [hbMin, hbMax] = regime.targetHardnessHB;
    return `${hbMin}–${hbMax} HB`;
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
  saltBathSafetyRequired: boolean;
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
  const saltBathSafetyRequired = furnace === 'salt';
  const groupGuideline = METALLURGICAL_GROUP_GUIDELINES[steel.metallurgicalGroup];

  return {
    vacuumCheck,
    hardenabilityCheck,
    decarburizationRequired,
    saltBathSafetyRequired,
    groupGuideline,
    canExport: !vacuumCheck.blocked,
  };
}

const HSS_IDS = new Set(['80w18cr4v1', '75w18v', '75w6mo5', '75w12v2co2']);

/**
 * Filters a regime's quenching / cooling medium strictly by the selected furnace type
 * so incompatible cooling methods (e.g., Vacuum N2 gas when using an Electric Box Furnace,
 * or salt-bath martempering when no salt bath is selected) never appear on the A4 sheet.
 */
export function resolveFurnaceCompatibleCoolingMedium(
  steel: SteelGrade,
  regime: HeatTreatmentRegime,
  furnace: FurnaceType | null | undefined,
  lang: Language
): string {
  const raw = regime.coolingMedium[lang];
  if (!furnace || !regime.isHardening) return raw;

  if (furnace === 'box') {
    if (steel.id === 'skd11') {
      return lang === 'vi'
        ? 'Không khí tĩnh / thổi gió cưỡng bức (tiết diện ≤ 100 mm); dầu ấm cho tiết diện > 100 mm'
        : 'Still / forced air (sections ≤ 100 mm); warm oil for sections > 100 mm';
    }
    if (steel.id === 'skd61') {
      return lang === 'vi'
        ? 'Không khí tĩnh hoặc thổi gió cưỡng bức (dầu ấm nếu tiết diện rất lớn)'
        : 'Still or forced air cooling (warm oil for heavy sections)';
    }
    if (HSS_IDS.has(steel.id)) {
      return lang === 'vi'
        ? 'Dầu tôi ấm hoặc thổi gió cưỡng bức (chi tiết mảnh; lò buồng không tôi phân cấp muối hay khí N2 chân không)'
        : 'Warm quench oil or forced air (slender parts; box furnace cannot perform salt-bath martemper or vacuum N2 quench)';
    }
    if (['90crsi', '100crwmn', '30cr2w8v', '120crmnsi'].includes(steel.id)) {
      return lang === 'vi' ? 'Dầu tôi khuấy đều' : 'Agitated quench oil';
    }
    // Generic safety strip of any vacuum N2 wording when using Box Furnace
    return raw
      .replace(/Khí N2 lò chân không\s*\/\s*/gi, '')
      .replace(/Vacuum N2 gas\s*\/\s*/gi, '')
      .replace(/\s*\(hoặc[^)]*chân không[^)]*\)/gi, '')
      .replace(/\s*\(or[^)]*vacuum[^)]*\)/gi, '')
      .trim();
  }

  if (furnace === 'salt') {
    if (steel.id === 'skd11') {
      return lang === 'vi'
        ? 'Tôi phân cấp bể muối (500–540 °C) rồi nguội không khí, hoặc không khí tĩnh (≤ 100 mm); dầu ấm nếu > 100 mm'
        : 'Salt-bath martempering (500–540 °C) then air cool, or still air (≤ 100 mm); warm oil if > 100 mm';
    }
    if (steel.id === 'skd61') {
      return lang === 'vi'
        ? 'Tôi phân cấp bể muối (500–550 °C) rồi nguội không khí, hoặc không khí tĩnh'
        : 'Salt-bath martempering (500–550 °C) then air cool, or still air';
    }
    if (HSS_IDS.has(steel.id)) {
      return raw
        .replace(/\s*\(hoặc[^)]*chân không[^)]*\)/gi, '')
        .replace(/\s*\(or[^)]*vacuum[^)]*\)/gi, '')
        .trim();
    }
    return raw
      .replace(/Khí N2 lò chân không\s*\/\s*/gi, '')
      .replace(/Vacuum N2 gas\s*\/\s*/gi, '')
      .trim();
  }

  // furnace === 'vacuum' (only reachable for allowVacuumGasQuench === true grades)
  if (steel.id === 'skd11') {
    return lang === 'vi'
      ? 'Khí N2 áp suất cao trong lò chân không (tiết diện ≤ 100 mm)'
      : 'High-pressure N2 gas quench in vacuum furnace (sections ≤ 100 mm)';
  }
  if (steel.id === 'skd61') {
    return lang === 'vi'
      ? 'Khí N2 áp suất cao trong lò chân không (tiết diện ≤ 300 mm)'
      : 'High-pressure N2 gas quench in vacuum furnace (sections ≤ 300 mm)';
  }
  if (HSS_IDS.has(steel.id)) {
    return lang === 'vi'
      ? 'Khí N2 áp suất cao trong lò chân không'
      : 'High-pressure N2 gas quench in vacuum furnace';
  }
  return raw;
}
