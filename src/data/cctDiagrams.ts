import type { Language, LocalizedText, SteelGrade } from '../types/steel';
import { convertHardness } from '../utils/hardnessConverter';
import { detectNonHardenableNote } from '../utils/heatingCalculator';

export type QuenchMediumKey = 'water' | 'oil' | 'air' | 'furnace';

export type CctPhaseKey = 'ferrite' | 'pearlite' | 'bainite';

export interface CctPhaseRegion {
  key: CctPhaseKey;
  label: LocalizedText;
  /** Left (start ~1%) boundary points: [timeSec, tempC] ordered top -> bottom */
  startBoundary: [number, number][];
  /** Right (finish ~99%) boundary points: [timeSec, tempC] ordered top -> bottom */
  finishBoundary: [number, number][];
  /** Label anchor point inside the region: [timeSec, tempC] */
  labelPos: [number, number];
}

export interface CctReferenceCurve {
  rateCPerSec: number;
  label: string;
}

export interface CctDiagramSpec {
  steelId: string;
  displayLabel: string;
  applicable: boolean;
  nonApplicableReason?: LocalizedText;
  sourceType: 'verified' | 'estimated';
  sourceNote: LocalizedText;
  yMax: number;
  austenitizeTempC: number;
  ac1: number;
  ac3: number;
  ac3Label: 'Ac3' | 'Acm';
  ms: number;
  m50: number;
  mf: number;
  regions: CctPhaseRegion[];
  referenceCurves: CctReferenceCurve[];
}

export interface CoolingCurveSample {
  tSec: number;
  logT: number;
  tempC: number;
  inPhase: CctPhaseKey | 'martensite' | null;
}

export interface HighlightSegment {
  kind: CctPhaseKey | 'martensite';
  points: [number, number][]; // [tSec, tempC]
}

export interface PhaseFractions {
  martensite: number;
  bainite: number;
  pearliteFerrite: number;
  retainedAustenite: number;
}

export interface SimulationOutcome {
  samples: CoolingCurveSample[];
  highlights: HighlightSegment[];
  phases: PhaseFractions;
  microstructureLabel: LocalizedText;
  asQuenchedHrc: number | null;
  asQuenchedHb: number | null;
  temperedHrc: number | null;
  temperedHb: number | null;
  remarks: { level: 'info' | 'warning' | 'danger' | 'success'; text: LocalizedText }[];
}

export const VERIFIED_CCT_IDS = ['c80', 's45c', 'scm440', 'suj2', 'skd11'] as const;

export const VERIFIED_CCT_DISPLAY_LABELS: Record<string, string> = {
  c80: 'SK85 (1080 / C80)',
  s45c: 'S45C (AISI 1045)',
  scm440: 'SCM440 (AISI 4140)',
  suj2: 'SUJ2 (AISI 52100)',
  skd11: 'SKD11 (AISI D2)',
};

const AMBIENT_ASYMPTOTE_C = 20;
const ROOM_TEMP_C = 22;

/**
 * 5 Reference CCT Diagrams calibrated to published ASM / Atlas CCT curves:
 * 1. SK85 (1080 / C80) — eutectoid 0.80% C
 * 2. S45C (AISI 1045) — hypoeutectoid 0.45% C
 * 3. SCM440 (AISI 4140) — Cr-Mo structural alloy with distinct Bainite bay
 * 4. SUJ2 (AISI 52100) — high-C Cr bearing steel
 * 5. SKD11 (AISI D2) — 12% Cr air-hardening cold-work tool steel
 */
const VERIFIED_CCT_SPECS: Record<string, CctDiagramSpec> = {
  c80: {
    steelId: 'c80',
    displayLabel: 'SK85 (1080 / C80)',
    applicable: true,
    sourceType: 'verified',
    sourceNote: {
      vi: 'Giản đồ CCT tham chiếu cho thép cùng tích ~0.80% C (AISI 1080 / SK85 — ASM Atlas of Isothermal & Cooling Transformation Diagrams).',
      en: 'Reference CCT diagram for eutectoid ~0.80% C steel (AISI 1080 / SK85 — ASM Atlas of Isothermal & Cooling Transformation Diagrams).',
    },
    yMax: 900,
    austenitizeTempC: 800,
    ac1: 727,
    ac3: 735,
    ac3Label: 'Ac3',
    ms: 225,
    m50: 140,
    mf: 10,
    regions: [
      {
        key: 'pearlite',
        label: { vi: 'Peclit (Pearlite)', en: 'Pearlite' },
        startBoundary: [
          [120, 718],
          [22, 680],
          [5.5, 625],
          [2.2, 560],
          [3.6, 485],
          [14, 410],
        ],
        finishBoundary: [
          [2800, 718],
          [420, 680],
          [58, 625],
          [17, 560],
          [26, 485],
          [110, 410],
        ],
        labelPos: [14, 575],
      },
    ],
    referenceCurves: [
      { rateCPerSec: 200, label: '200 °C/s' },
      { rateCPerSec: 50, label: '50 °C/s' },
      { rateCPerSec: 10, label: '10 °C/s' },
    ],
  },
  s45c: {
    steelId: 's45c',
    displayLabel: 'S45C (AISI 1045)',
    applicable: true,
    sourceType: 'verified',
    sourceNote: {
      vi: 'Giản đồ CCT tham chiếu cho thép carbon trung bình 0.45% C (JIS S45C / AISI 1045 — mũi Ferit–Peclit sát trái, cần nguội rất nhanh để đạt Mactenxit).',
      en: 'Reference CCT diagram for 0.45% C steel (JIS S45C / AISI 1045 — fast Ferrite–Pearlite nose requiring rapid quenching for martensite).',
    },
    yMax: 900,
    austenitizeTempC: 845,
    ac1: 727,
    ac3: 780,
    ac3Label: 'Ac3',
    ms: 330,
    m50: 250,
    mf: 120,
    regions: [
      {
        key: 'ferrite',
        label: { vi: 'Ferit (Ferrite)', en: 'Ferrite' },
        startBoundary: [
          [45, 765],
          [6.5, 720],
          [1.6, 665],
          [1.2, 610],
          [2.0, 560],
        ],
        finishBoundary: [
          [360, 765],
          [65, 720],
          [18, 665],
          [8, 610],
          [6, 560],
        ],
        labelPos: [9, 685],
      },
      {
        key: 'pearlite',
        label: { vi: 'Peclit (Pearlite)', en: 'Pearlite' },
        startBoundary: [
          [75, 710],
          [12, 660],
          [3.2, 595],
          [2.4, 540],
          [4.2, 470],
          [14, 420],
        ],
        finishBoundary: [
          [1600, 710],
          [240, 660],
          [42, 595],
          [18, 540],
          [24, 470],
          [80, 420],
        ],
        labelPos: [18, 565],
      },
    ],
    referenceCurves: [
      { rateCPerSec: 180, label: '180 °C/s' },
      { rateCPerSec: 45, label: '45 °C/s' },
      { rateCPerSec: 8, label: '8 °C/s' },
    ],
  },
  scm440: {
    steelId: 'scm440',
    displayLabel: 'SCM440 (AISI 4140)',
    applicable: true,
    sourceType: 'verified',
    sourceNote: {
      vi: 'Giản đồ CCT tham chiếu cho thép hợp kim Cr–Mo (JIS SCM440 / AISI 4140 — Cr và Mo đẩy mũi Peclit sang phải và tạo rõ vùng chuyển biến Bainit).',
      en: 'Reference CCT diagram for Cr–Mo alloy steel (JIS SCM440 / AISI 4140 — Cr and Mo delay pearlite and create a distinct bainite shelf).',
    },
    yMax: 900,
    austenitizeTempC: 850,
    ac1: 757,
    ac3: 805,
    ac3Label: 'Ac3',
    ms: 340,
    m50: 270,
    mf: 140,
    regions: [
      {
        key: 'ferrite',
        label: { vi: 'Ferit', en: 'Ferrite' },
        startBoundary: [
          [260, 785],
          [65, 735],
          [24, 675],
          [28, 620],
        ],
        finishBoundary: [
          [2800, 785],
          [620, 735],
          [220, 675],
          [180, 620],
        ],
        labelPos: [110, 715],
      },
      {
        key: 'pearlite',
        label: { vi: 'Peclit (Pearlite)', en: 'Pearlite' },
        startBoundary: [
          [480, 735],
          [120, 690],
          [55, 645],
          [75, 595],
          [160, 560],
        ],
        finishBoundary: [
          [18000, 735],
          [4200, 690],
          [1800, 645],
          [1600, 595],
          [2400, 560],
        ],
        labelPos: [550, 650],
      },
      {
        key: 'bainite',
        label: { vi: 'Bainit (Bainite)', en: 'Bainite' },
        startBoundary: [
          [26, 540],
          [10, 495],
          [8.5, 445],
          [13, 390],
          [24, 345],
        ],
        finishBoundary: [
          [750, 540],
          [320, 495],
          [220, 445],
          [280, 390],
          [480, 345],
        ],
        labelPos: [58, 445],
      },
    ],
    referenceCurves: [
      { rateCPerSec: 60, label: '60 °C/s' },
      { rateCPerSec: 12, label: '12 °C/s' },
      { rateCPerSec: 1.0, label: '1 °C/s' },
    ],
  },
  suj2: {
    steelId: 'suj2',
    displayLabel: 'SUJ2 (AISI 52100)',
    applicable: true,
    sourceType: 'verified',
    sourceNote: {
      vi: 'Giản đồ CCT tham chiếu cho thép ổ lăn 1% C – 1.5% Cr (JIS SUJ2 / AISI 52100 — tôi dầu dễ vượt qua mũi Peclit & Bainit).',
      en: 'Reference CCT diagram for 1% C – 1.5% Cr bearing steel (JIS SUJ2 / AISI 52100 — oil quenching readily clears pearlite and bainite noses).',
    },
    yMax: 950,
    austenitizeTempC: 845,
    ac1: 745,
    ac3: 890,
    ac3Label: 'Acm',
    ms: 215,
    m50: 125,
    mf: -30,
    regions: [
      {
        key: 'pearlite',
        label: { vi: 'Peclit (Pearlite)', en: 'Pearlite' },
        startBoundary: [
          [180, 725],
          [32, 675],
          [12, 620],
          [14, 560],
          [35, 505],
        ],
        finishBoundary: [
          [5200, 725],
          [850, 675],
          [240, 620],
          [220, 560],
          [480, 505],
        ],
        labelPos: [65, 620],
      },
      {
        key: 'bainite',
        label: { vi: 'Bainit (Bainite)', en: 'Bainite' },
        startBoundary: [
          [48, 490],
          [26, 430],
          [24, 365],
          [36, 295],
          [68, 230],
        ],
        finishBoundary: [
          [1200, 490],
          [620, 430],
          [560, 365],
          [820, 295],
          [1500, 230],
        ],
        labelPos: [155, 375],
      },
    ],
    referenceCurves: [
      { rateCPerSec: 65, label: '65 °C/s' },
      { rateCPerSec: 15, label: '15 °C/s' },
      { rateCPerSec: 1.5, label: '1.5 °C/s' },
    ],
  },
  skd11: {
    steelId: 'skd11',
    displayLabel: 'SKD11 (AISI D2)',
    applicable: true,
    sourceType: 'verified',
    sourceNote: {
      vi: 'Giản đồ CCT tham chiếu cho thép dụng cụ 1.5% C – 12% Cr (JIS SKD11 / AISI D2 — mũi Peclit/Bainit dịch rất xa sang phải, tôi không khí vẫn đạt tổ chức Mactenxit).',
      en: 'Reference CCT diagram for 1.5% C – 12% Cr tool steel (JIS SKD11 / AISI D2 — deep hardenability shifts pearlite/bainite far right, enabling full air hardening).',
    },
    yMax: 1100,
    austenitizeTempC: 1020,
    ac1: 793,
    ac3: 860,
    ac3Label: 'Acm',
    ms: 210,
    m50: 100,
    mf: -70,
    regions: [
      {
        key: 'pearlite',
        label: { vi: 'Peclit + Cacbit', en: 'Pearlite + Carbides' },
        startBoundary: [
          [5500, 780],
          [1600, 745],
          [900, 705],
          [1300, 650],
          [3200, 600],
        ],
        finishBoundary: [
          [180000, 780],
          [55000, 745],
          [26000, 705],
          [32000, 650],
          [75000, 600],
        ],
        labelPos: [5500, 700],
      },
      {
        key: 'bainite',
        label: { vi: 'Bainit (Bainite)', en: 'Bainite' },
        startBoundary: [
          [3600, 440],
          [1900, 395],
          [1750, 345],
          [2600, 290],
          [5200, 235],
        ],
        finishBoundary: [
          [95000, 440],
          [52000, 395],
          [48000, 345],
          [68000, 290],
          [120000, 235],
        ],
        labelPos: [11000, 355],
      },
    ],
    referenceCurves: [
      { rateCPerSec: 25, label: '25 °C/s' },
      { rateCPerSec: 1.5, label: '1.5 °C/s' },
      { rateCPerSec: 0.08, label: '0.08 °C/s' },
    ],
  },
};

function getElMid(steel: SteelGrade, symbol: string): number {
  const el = steel.composition.find((c) => c.symbol === symbol);
  if (!el) return 0;
  if (el.typical !== undefined) return el.typical;
  if (el.min !== undefined) return (el.min + el.max) / 2;
  return el.max * 0.6;
}

/**
 * Resolve CCT Diagram specification for any of the 60 steel grades:
 * - Returns calibrated reference spec for the 5 featured grades.
 * - Returns non-applicable flag for austenitic or non-hardenable low-carbon steels.
 * - Generates an illustrative alloy-shifted CCT diagram for other hardenable steels.
 */
export function getCctDiagramForSteel(steel: SteelGrade): CctDiagramSpec {
  if (VERIFIED_CCT_SPECS[steel.id]) {
    return VERIFIED_CCT_SPECS[steel.id];
  }

  const nonHard = detectNonHardenableNote(steel);
  const hasQuench = steel.recommendedProcess.steps.some((s) => s.process === 'quenching');

  if (nonHard === 'austenitic') {
    return {
      steelId: steel.id,
      displayLabel: steel.primaryName,
      applicable: false,
      nonApplicableReason: {
        vi: `${steel.primaryName} thuộc nhóm thép tổ chức Austenit ổn định ở nhiệt độ phòng — không xảy ra chuyển biến Mactenxit khi nguội liên tục, do đó không áp dụng giản đồ CCT để tôi cứng.`,
        en: `${steel.primaryName} is an austenitic steel that remains austenitic at room temperature — no martensitic transformation occurs during continuous cooling, so a hardening CCT diagram does not apply.`,
      },
      sourceType: 'estimated',
      sourceNote: { vi: '', en: '' },
      yMax: 1100,
      austenitizeTempC: 1050,
      ac1: 727,
      ac3: 800,
      ac3Label: 'Ac3',
      ms: 0,
      m50: 0,
      mf: 0,
      regions: [],
      referenceCurves: [],
    };
  }

  if (nonHard === 'low_carbon' || !hasQuench) {
    return {
      steelId: steel.id,
      displayLabel: steel.primaryName,
      applicable: false,
      nonApplicableReason: {
        vi: `${steel.primaryName} có hàm lượng carbon thấp hoặc không áp dụng quy trình tôi cứng Mactenxit trực tiếp — không sử dụng giản đồ CCT tôi cứng (chỉ dùng cho Ủ, Thường hóa hoặc Thấm carbon bề mặt).`,
        en: `${steel.primaryName} is a low-carbon / non-through-hardenable steel — a martensitic hardening CCT diagram does not apply (used only for Annealing, Normalizing, or Surface Carburizing).`,
      },
      sourceType: 'estimated',
      sourceNote: { vi: '', en: '' },
      yMax: 900,
      austenitizeTempC: 880,
      ac1: steel.criticalTemperatures.ac1 ?? 727,
      ac3: steel.criticalTemperatures.ac3 ?? 850,
      ac3Label: 'Ac3',
      ms: 400,
      m50: 320,
      mf: 200,
      regions: [],
      referenceCurves: [],
    };
  }

  // Illustrative alloy-shifted CCT estimation for other hardenable grades
  const c = getElMid(steel, 'C');
  const mn = getElMid(steel, 'Mn');
  const cr = getElMid(steel, 'Cr');
  const mo = getElMid(steel, 'Mo');
  const ni = getElMid(steel, 'Ni');
  const w = getElMid(steel, 'W');

  // Empirical log10 time shift based on hardenability multiplying elements
  const logShift = Math.min(
    2.9,
    Math.max(
      0,
      (mn - 0.5) * 0.45 +
        cr * 0.24 +
        mo * 0.75 +
        ni * 0.22 +
        w * 0.14 +
        Math.max(0, c - 0.4) * 0.35
    )
  );
  const shiftFactor = Math.pow(10, logShift);

  const ac1 = steel.criticalTemperatures.ac1 ?? 735;
  const ac3 = steel.criticalTemperatures.ac3 ?? 800;
  const ac3Label = steel.criticalTemperatures.ac3Label ?? 'Ac3';
  const ms = steel.criticalTemperatures.ms ?? Math.max(150, Math.round(539 - 423 * c - 30.4 * mn - 17.7 * ni - 12.1 * cr - 7.5 * mo));
  const mf = steel.criticalTemperatures.mf ?? Math.round(ms - 210);
  const m50 = Math.round((ms + Math.max(0, mf)) / 2);

  const qStep = steel.recommendedProcess.steps.find((s) => s.process === 'quenching');
  const austenitizeTempC = qStep ? Math.round((qStep.tempRangeC[0] + qStep.tempRangeC[1]) / 2) : Math.max(ac3 + 40, 840);
  const yMax = austenitizeTempC > 1100 ? 1300 : austenitizeTempC > 900 ? 1100 : 900;

  const scalePts = (pts: [number, number][], factor: number, tCap: number): [number, number][] =>
    pts.map(([t, temp]) => [
      Math.min(850000, Math.max(0.6, Math.round(t * factor * 10) / 10)),
      Math.min(tCap, temp),
    ]);

  const regions: CctPhaseRegion[] = [];

  // Hypoeutectoid ferrite if C < 0.72%
  if (c < 0.72) {
    const fCap = Math.max(ac1 + 15, ac3 - 12);
    regions.push({
      key: 'ferrite',
      label: { vi: 'Ferit', en: 'Ferrite' },
      startBoundary: scalePts(
        [
          [32, fCap],
          [7, Math.round((ac1 + fCap) / 2)],
          [2.0, ac1 - 45],
          [2.5, ac1 - 95],
        ],
        shiftFactor,
        fCap
      ),
      finishBoundary: scalePts(
        [
          [280, fCap],
          [60, Math.round((ac1 + fCap) / 2)],
          [18, ac1 - 45],
          [14, ac1 - 95],
        ],
        shiftFactor,
        fCap
      ),
      labelPos: [Math.min(250000, Math.round(12 * shiftFactor)), Math.round(ac1 - 15)],
    });
  }

  // Pearlite region
  const pTop = ac1 - 10;
  const pNoseT = Math.max(ms + 130, pTop - 135);
  regions.push({
    key: 'pearlite',
    label: { vi: 'Peclit (Pearlite)', en: 'Pearlite' },
    startBoundary: scalePts(
      [
        [95, pTop],
        [18, pTop - 55],
        [3.4, pNoseT],
        [5.2, pNoseT - 65],
        [16, pNoseT - 115],
      ],
      shiftFactor,
      pTop
    ),
    finishBoundary: scalePts(
      [
        [2400, pTop],
        [380, pTop - 55],
        [38, pNoseT],
        [52, pNoseT - 65],
        [140, pNoseT - 115],
      ],
      shiftFactor,
      pTop
    ),
    labelPos: [Math.min(350000, Math.round(24 * shiftFactor)), pNoseT + 10],
  });

  // Bainite bay for alloy steels (Cr + Mo + Ni >= 0.8%)
  if (cr + mo + ni >= 0.8) {
    const bTop = Math.min(540, pNoseT - 55);
    const bBot = Math.max(ms + 10, 230);
    const bMid = Math.round((bTop + bBot) / 2);
    const bShift = Math.pow(10, logShift * 0.78);
    regions.push({
      key: 'bainite',
      label: { vi: 'Bainit (Bainite)', en: 'Bainite' },
      startBoundary: scalePts(
        [
          [12, bTop],
          [5.5, bMid + 30],
          [4.8, bMid - 10],
          [7.5, bBot + 35],
          [14, bBot],
        ],
        bShift,
        bTop
      ),
      finishBoundary: scalePts(
        [
          [320, bTop],
          [150, bMid + 30],
          [120, bMid - 10],
          [170, bBot + 35],
          [300, bBot],
        ],
        bShift,
        bTop
      ),
      labelPos: [Math.min(350000, Math.round(32 * bShift)), bMid],
    });
  }

  const refRates =
    logShift > 1.8
      ? [
          { rateCPerSec: 30, label: '30 °C/s' },
          { rateCPerSec: 2.0, label: '2 °C/s' },
          { rateCPerSec: 0.1, label: '0.1 °C/s' },
        ]
      : logShift > 0.7
        ? [
            { rateCPerSec: 80, label: '80 °C/s' },
            { rateCPerSec: 15, label: '15 °C/s' },
            { rateCPerSec: 1.5, label: '1.5 °C/s' },
          ]
        : [
            { rateCPerSec: 180, label: '180 °C/s' },
            { rateCPerSec: 45, label: '45 °C/s' },
            { rateCPerSec: 8, label: '8 °C/s' },
          ];

  return {
    steelId: steel.id,
    displayLabel: steel.primaryName,
    applicable: true,
    sourceType: 'estimated',
    sourceNote: {
      vi: 'Giản đồ ước lượng minh họa dựa trên hàm lượng C và hệ số hợp kim (Mn, Cr, Mo, Ni) — không dùng để lập quy trình sản xuất.',
      en: 'Estimated illustrative diagram generated from C and alloying elements (Mn, Cr, Mo, Ni) — not for production use.',
    },
    yMax,
    austenitizeTempC,
    ac1,
    ac3,
    ac3Label,
    ms,
    m50,
    mf,
    regions,
    referenceCurves: refRates,
  };
}

/**
 * Estimates nominal 800->500 °C cooling rate (°C/s) from quench medium & effective section size (mm).
 */
export function estimateCoolingRateFromMedium(
  medium: QuenchMediumKey,
  dimensionMm: number
): number {
  const d = Math.max(5, Math.min(250, dimensionMm));
  // Reference rates at Ø20 mm bar center/mid-radius
  const baseAt20mm: Record<QuenchMediumKey, number> = {
    water: 200,
    oil: 50,
    air: 1.5,
    furnace: 0.06,
  };
  const scale = Math.pow(20 / d, medium === 'furnace' ? 0.35 : 0.78);
  const raw = baseAt20mm[medium] * scale;
  const clamped = Math.max(0.05, Math.min(300, raw));
  return clamped >= 10 ? Math.round(clamped) : Math.round(clamped * 100) / 100;
}

/**
 * Compute Newtonian exponential time constant tau (s) so that cooling from T_ref_hi -> T_ref_lo
 * has exact average cooling rate R (°C/s).
 */
function computeCoolingTau(austenitizeTempC: number, rateCPerSec: number): number {
  const safeRate = Math.max(0.02, rateCPerSec);
  const tHi = Math.min(austenitizeTempC, 800);
  const tLo = 500;
  // T(t) = Tamb + (Taus - Tamb) * exp(-t / tau)
  // deltaT_500 = tau * ln((tHi - Tamb) / (tLo - Tamb)) = (tHi - tLo) / safeRate
  const lnRatio = Math.log((tHi - ROOM_TEMP_C) / (tLo - ROOM_TEMP_C));
  return (tHi - tLo) / (safeRate * lnRatio);
}

export function sampleCoolingCurve(
  austenitizeTempC: number,
  rateCPerSec: number,
  numPoints = 180
): { tSec: number; logT: number; tempC: number }[] {
  const tau = computeCoolingTau(austenitizeTempC, rateCPerSec);
  // Stop sampling exactly where the cooling curve reaches room temperature (~22 °C)
  // so neither the dashed curve nor the Ms->Mf glow ever drags horizontally to 10^6 s.
  const tStop = tau * Math.log((austenitizeTempC - AMBIENT_ASYMPTOTE_C) / (ROOM_TEMP_C - AMBIENT_ASYMPTOTE_C));
  const maxLogT = Math.min(6, Math.max(0.05, Math.log10(Math.max(1.1, tStop))));
  const pts: { tSec: number; logT: number; tempC: number }[] = [];

  for (let i = 0; i <= numPoints; i++) {
    const logT = (i / numPoints) * maxLogT;
    const tSec = Math.pow(10, logT);
    const tempC =
      AMBIENT_ASYMPTOTE_C + (austenitizeTempC - AMBIENT_ASYMPTOTE_C) * Math.exp(-tSec / tau);
    if (tempC < ROOM_TEMP_C) {
      pts.push({ tSec, logT, tempC: ROOM_TEMP_C });
      break;
    }
    pts.push({ tSec, logT, tempC });
  }
  return pts;
}

/**
 * Interpolate boundary log10(t) at a given temperature T for a region boundary polyline
 * (points ordered top -> bottom by descending tempC). Returns null if T is outside boundary span.
 */
function interpolateLogTimeAtTemp(boundary: [number, number][], tempC: number): number | null {
  if (boundary.length < 2) return null;
  const topT = boundary[0][1];
  const botT = boundary[boundary.length - 1][1];
  if (tempC > topT || tempC < botT) return null;

  for (let i = 0; i < boundary.length - 1; i++) {
    const [t1, y1] = boundary[i];
    const [t2, y2] = boundary[i + 1];
    if (tempC <= y1 && tempC >= y2) {
      if (y1 === y2) return Math.log10(t1);
      const frac = (y1 - tempC) / (y1 - y2);
      const lt1 = Math.log10(t1);
      const lt2 = Math.log10(t2);
      return lt1 + frac * (lt2 - lt1);
    }
  }
  return null;
}

function getRegionProgressAtPoint(
  region: CctPhaseRegion,
  logT: number,
  tempC: number
): { inside: boolean; progress: number } {
  const startLogT = interpolateLogTimeAtTemp(region.startBoundary, tempC);
  const finishLogT = interpolateLogTimeAtTemp(region.finishBoundary, tempC);
  if (startLogT === null || finishLogT === null) {
    return { inside: false, progress: 0 };
  }
  if (logT < startLogT) {
    return { inside: false, progress: 0 };
  }
  if (logT >= finishLogT) {
    return { inside: false, progress: 1 };
  }
  const span = Math.max(0.05, finishLogT - startLogT);
  const linear = (logT - startLogT) / span;
  // Smooth sigmoidal JMAK-like transformation fraction across log-time width
  const progress = Math.max(0.04, Math.min(0.98, Math.pow(linear, 1.05)));
  return { inside: true, progress };
}

/**
 * Predict as-quenched & tempered HRC hardness and phase fractions for a given cooling rate.
 */
export function runCctSimulation(
  steel: SteelGrade,
  spec: CctDiagramSpec,
  coolingRateCPerSec: number,
  temperEnabled: boolean,
  temperTempC: number
): SimulationOutcome {
  const rawPts = sampleCoolingCurve(spec.austenitizeTempC, coolingRateCPerSec, 180);

  // Track max diffusional transformation progress through each phase region
  let maxFerriteProg = 0;
  let maxPearliteProg = 0;
  let maxBainiteProg = 0;

  // Evaluate raw curve against diffusional regions first
  for (const pt of rawPts) {
    for (const reg of spec.regions) {
      const { progress } = getRegionProgressAtPoint(reg, pt.logT, pt.tempC);
      if (reg.key === 'ferrite' && progress > maxFerriteProg) maxFerriteProg = progress;
      if (reg.key === 'pearlite' && progress > maxPearliteProg) maxPearliteProg = progress;
      if (reg.key === 'bainite' && progress > maxBainiteProg) maxBainiteProg = progress;
    }
  }

  // Combine diffusional fractions sequentially from remaining austenite
  let remaining = 1.0;
  const ferriteFrac = Math.min(remaining * 0.42, maxFerriteProg * 0.42);
  remaining = Math.max(0, remaining - ferriteFrac);

  const pearliteFrac = Math.min(remaining, maxPearliteProg * remaining);
  remaining = Math.max(0, remaining - pearliteFrac);

  // If ferrite already formed and curve fully finished pearlite, absorb remaining into pearlite+ferrite
  const pearliteFerriteRaw =
    maxPearliteProg >= 0.98 ? 1.0 : Math.min(1.0, ferriteFrac + pearliteFrac);
  remaining = Math.max(0, 1.0 - pearliteFerriteRaw);

  const bainiteRaw = Math.min(remaining, maxBainiteProg * remaining);
  remaining = Math.max(0, remaining - bainiteRaw);

  // Koistinen-Marburger transformation for remaining austenite reaching Ms -> Room Temp
  let martensiteRaw = 0;
  let retainedAusteniteRaw = 0;
  if (remaining > 0.005) {
    const deltaT = Math.max(0, spec.ms - ROOM_TEMP_C);
    // Slightly tune KM alpha for high-alloy Cr12 steels with sub-zero Mf
    const alpha = spec.mf < -40 ? 0.0082 : spec.mf < 0 ? 0.0105 : 0.0135;
    const kmFraction = Math.min(0.99, Math.max(0, 1 - Math.exp(-alpha * deltaT)));
    martensiteRaw = remaining * kmFraction;
    retainedAusteniteRaw = remaining * (1 - kmFraction);
  }

  // Convert to clean integer percentages summing to 100
  let martensite = Math.round(martensiteRaw * 100);
  let bainite = Math.round(bainiteRaw * 100);
  let pearliteFerrite = Math.round(pearliteFerriteRaw * 100);
  let retainedAustenite = Math.round(retainedAusteniteRaw * 100);

  const sum = martensite + bainite + pearliteFerrite + retainedAustenite;
  if (sum !== 100) {
    const diff = 100 - sum;
    if (martensite >= pearliteFerrite && martensite >= bainite) martensite += diff;
    else if (pearliteFerrite >= bainite) pearliteFerrite += diff;
    else bainite += diff;
  }

  // Tag curve points with active phase crossing for SVG glow highlighting
  const hasMartensite = martensite >= 2;
  const samples: CoolingCurveSample[] = rawPts.map((pt) => {
    let inPhase: CoolingCurveSample['inPhase'] = null;
    for (const reg of spec.regions) {
      if (getRegionProgressAtPoint(reg, pt.logT, pt.tempC).inside) {
        inPhase = reg.key;
        break;
      }
    }
    if (
      inPhase === null &&
      hasMartensite &&
      pt.tempC <= spec.ms &&
      pt.tempC >= Math.max(ROOM_TEMP_C, spec.mf)
    ) {
      inPhase = 'martensite';
    }
    return { ...pt, inPhase };
  });

  // Group contiguous highlighted segments
  const highlights: HighlightSegment[] = [];
  let currentKind: HighlightSegment['kind'] | null = null;
  let currentPts: [number, number][] = [];

  for (const s of samples) {
    if (s.inPhase !== currentKind) {
      if (currentKind && currentPts.length >= 2) {
        highlights.push({ kind: currentKind, points: currentPts });
      }
      currentKind = s.inPhase;
      currentPts = s.inPhase ? [[s.tSec, s.tempC]] : [];
    } else if (s.inPhase) {
      currentPts.push([s.tSec, s.tempC]);
    }
  }
  if (currentKind && currentPts.length >= 2) {
    highlights.push({ kind: currentKind, points: currentPts });
  }

  // Build concise microstructure label for curve footer
  const partsVi: string[] = [];
  const partsEn: string[] = [];
  if (martensite >= 10) {
    partsVi.push('Mactenxit');
    partsEn.push('Martensite');
  }
  if (bainite >= 10) {
    partsVi.push('Bainit');
    partsEn.push('Bainite');
  }
  if (pearliteFerrite >= 10) {
    const hasFerrite = spec.regions.some((r) => r.key === 'ferrite');
    partsVi.push(hasFerrite ? 'Peclit / Ferit' : 'Peclit');
    partsEn.push(hasFerrite ? 'Pearlite / Ferrite' : 'Pearlite');
  }
  if (partsEn.length === 0) {
    partsVi.push('Mactenxit');
    partsEn.push('Martensite');
  }
  const microstructureLabel: LocalizedText = {
    vi: partsVi.join(' & '),
    en: partsEn.join(' & '),
  };

  // Hardness prediction (Carbon-dependent martensite hardness + phase rule of mixtures)
  const c = getElMid(steel, 'C');
  const cr = getElMid(steel, 'Cr');
  const mo = getElMid(steel, 'Mo');
  const v = getElMid(steel, 'V');
  const w = getElMid(steel, 'W');

  const hrcMartensite =
    c >= 0.8
      ? Math.min(65.5, 63.5 + (c - 0.8) * 2.5)
      : Math.min(64.5, 34 + 62 * c - 29 * c * c);
  const hrcBainite = Math.max(32, hrcMartensite - 16);
  const hrcPearlite = Math.min(31, Math.max(14, 12 + 20 * c + cr * 0.4));
  // High-carbon, high-chromium tool steels (e.g. SKD11/D2) contain dense hard M7C3 carbides
  // so 15-20% retained austenite still measures ~62-63 HRC as-quenched.
  const hrcRA = cr >= 4.0 && c >= 0.9 ? 52 : 24;

  const rawAsQuenchedHrc =
    (martensite / 100) * hrcMartensite +
    (bainite / 100) * hrcBainite +
    (pearliteFerrite / 100) * hrcPearlite +
    (retainedAustenite / 100) * hrcRA;

  const roundedAqHrc = Math.round(rawAsQuenchedHrc * 10) / 10;
  const aqConv =
    roundedAqHrc >= 20
      ? convertHardness('hrc', Math.min(68, roundedAqHrc))
      : convertHardness('hb', Math.round(140 + roundedAqHrc * 4.5));

  const asQuenchedHrc = roundedAqHrc >= 20 ? roundedAqHrc : null;
  const asQuenchedHb =
    roundedAqHrc >= 20 ? aqConv.hb : Math.round(140 + roundedAqHrc * 4.5);

  // Tempered hardness estimation (if enabled)
  let temperedHrc: number | null = null;
  let temperedHb: number | null = null;

  if (temperEnabled) {
    const alloyResist = cr * 0.6 + mo * 2.5 + v * 3.0 + w * 0.5;
    const secondaryHardening = cr >= 4.5 || mo >= 1.0 || w >= 2.0;

    // Softening only acts strongly on martensite/bainite
    const hardPhaseRatio = (martensite + bainite) / 100;
    const tEff = Math.max(150, Math.min(650, temperTempC));

    let drop = 0;
    if (tEff <= 200) {
      drop = ((tEff - 150) / 50) * 2.2;
    } else if (tEff <= 500) {
      const baseDrop = 2.2 + ((tEff - 200) / 300) * (24 - Math.min(14, alloyResist));
      drop = baseDrop;
    } else {
      const dropAt500 = 2.2 + (24 - Math.min(14, alloyResist));
      if (secondaryHardening && tEff <= 550) {
        // Secondary carbide precipitation peak (e.g. SKD11 / SKD61 / HSS)
        drop = Math.max(3.5, dropAt500 - 4.5);
      } else {
        drop = dropAt500 + ((tEff - 500) / 150) * 14;
      }
    }

    const rawTempHrc = Math.max(
      hrcPearlite,
      rawAsQuenchedHrc - drop * Math.max(0.2, hardPhaseRatio)
    );
    const rTempHrc = Math.round(rawTempHrc * 10) / 10;
    if (rTempHrc >= 20) {
      temperedHrc = rTempHrc;
      temperedHb = convertHardness('hrc', Math.min(68, rTempHrc)).hb;
    } else {
      temperedHrc = null;
      temperedHb = Math.round(140 + rTempHrc * 4.5);
    }
  }

  // Contextual metallurgical remarks
  const remarks: SimulationOutcome['remarks'] = [];

  if (pearliteFerrite >= 85) {
    remarks.push({
      level: 'warning',
      text: {
        vi: 'Đường nguội đi xuyên hoàn toàn qua vùng Peclit/Ferit — không tạo được Mactenxit (tổ chức mềm như ủ/thường hóa, không đạt độ cứng tôi).',
        en: 'Cooling path fully traverses the Pearlite/Ferrite nose — no martensite forms (soft annealed/normalized structure, will not reach quench hardness).',
      },
    });
  } else if (pearliteFerrite >= 10) {
    remarks.push({
      level: 'warning',
      text: {
        vi: `Đường nguội cắt vào mũi Peclit (${pearliteFerrite}%) — chi tiết không đạt độ cứng tối đa; cần tăng tốc độ nguội hoặc giảm tiết diện.`,
        en: `Cooling curve intersects the Pearlite nose (${pearliteFerrite}%) — maximum hardness will not be achieved; increase cooling rate or reduce section size.`,
      },
    });
  } else if (bainite >= 15) {
    remarks.push({
      level: 'info',
      text: {
        vi: `Tổ chức hỗn hợp Mactenxit + Bainit (${bainite}% Bainit) — độ dai va đập tốt hơn nhưng độ cứng thấp hơn tôi Mactenxit hoàn toàn.`,
        en: `Mixed Martensite + Bainite (${bainite}% Bainite) — improved toughness with slightly lower peak hardness than full martensite.`,
      },
    });
  } else if (martensite >= 75) {
    remarks.push({
      level: 'success',
      text: {
        vi: `Đường nguội vượt sạch mũi chuyển biến khuếch tán — đạt tổ chức chủ yếu Mactenxit (${martensite}%). Bắt buộc ram ngay sau khi tôi để khử ứng suất.`,
        en: `Cooling curve clears the diffusional transformation nose — predominantly Martensite (${martensite}%). Temper immediately after quenching to relieve stress.`,
      },
    });
  }

  if (coolingRateCPerSec >= 120 && (c >= 0.55 || cr >= 1.0)) {
    remarks.push({
      level: 'danger',
      text: {
        vi: `Cảnh báo nứt tôi: tốc độ nguội rất cao (${coolingRateCPerSec} °C/s) trên thép carbon/hợp kim cao gây ứng suất nhiệt & ứng suất tổ chức lớn — tránh góc sắc hoặc cân nhắc tôi dầu.`,
        en: `Quench-cracking risk: very high cooling rate (${coolingRateCPerSec} °C/s) on high-C/alloy steel generates severe thermal/transformation stress — avoid sharp corners or consider oil quenching.`,
      },
    });
  }

  if (retainedAustenite >= 8) {
    remarks.push({
      level: 'warning',
      text: {
        vi: `Hàm lượng Austenit dư dự đoán cao (~${retainedAustenite}% do Mf thấp: ${spec.mf} °C) — khuyến nghị ram kép (2–3 lần) hoặc xử lý lạnh âm sâu để ổn định kích thước.`,
        en: `High predicted retained austenite (~${retainedAustenite}% due to low Mf: ${spec.mf} °C) — double/triple tempering or sub-zero treatment recommended for dimensional stability.`,
      },
    });
  }

  if (
    temperEnabled &&
    steel.category !== 'spring_steel' &&
    temperTempC >= 270 &&
    temperTempC <= 400
  ) {
    remarks.push({
      level: 'danger',
      text: {
        vi: `Cảnh báo vùng giòn ram (${temperTempC} °C nằm trong dải 270–400 °C) — độ dai va đập giảm mạnh; nên chọn ram thấp (≤ 240 °C) hoặc ram cao (≥ 480 °C).`,
        en: `Temper embrittlement warning (${temperTempC} °C lies in 270–400 °C) — sharp drop in impact toughness; select low temper (≤ 240 °C) or high temper (≥ 480 °C).`,
      },
    });
  }

  return {
    samples,
    highlights,
    phases: {
      martensite,
      bainite,
      pearliteFerrite,
      retainedAustenite,
    },
    microstructureLabel,
    asQuenchedHrc,
    asQuenchedHb,
    temperedHrc,
    temperedHb,
    remarks,
  };
}

export function formatCoolingRate(rate: number): string {
  if (rate >= 10) return `${Math.round(rate)} °C/s`;
  if (rate >= 1) return `${rate.toFixed(1)} °C/s`;
  return `${rate.toFixed(2)} °C/s`;
}

export function getCctDisplayLabel(steel: SteelGrade, lang: Language): string {
  if (VERIFIED_CCT_DISPLAY_LABELS[steel.id]) {
    return VERIFIED_CCT_DISPLAY_LABELS[steel.id];
  }
  return lang === 'vi'
    ? `${steel.primaryName} (${steel.standards.aisi})`
    : `${steel.primaryName} (${steel.standards.aisi})`;
}
