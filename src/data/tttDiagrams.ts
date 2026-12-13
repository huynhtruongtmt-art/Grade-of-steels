import type { LocalizedText, SteelGrade } from '../types/steel';
import { convertHardness } from '../utils/hardnessConverter';
import { detectNonHardenableNote } from '../utils/heatingCalculator';
import { VERIFIED_CCT_DISPLAY_LABELS } from './cctDiagrams';

export type TttPresetKey =
  | 'isothermal_annealing'
  | 'austempering'
  | 'martempering'
  | 'direct_quench';

export type MicrostructureCardKey =
  | 'coarse_pearlite'
  | 'fine_pearlite'
  | 'upper_bainite'
  | 'lower_bainite';

export interface TttDiagramSpec {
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
  noseTempC: number; // Pearlite / Bainite horizontal divider (~540-550 °C)
  ms: number;
  mf: number;
  /** C-curve transformation start (~1%) points: [timeSec, tempC] ordered top -> bottom */
  startCurve: [number, number][];
  /** C-curve transformation finish (~99%) points: [timeSec, tempC] ordered top -> bottom */
  finishCurve: [number, number][];
  /** Anchor temperatures (°C) for the 4 microstructure leader lines */
  microstructureAnchors: Record<MicrostructureCardKey, number>;
}

export interface TttPhaseFractions {
  coarsePearlite: number;
  finePearlite: number;
  upperBainite: number;
  lowerBainite: number;
  martensite: number;
  retainedAustenite: number;
}

export interface TttSimulationOutcome {
  holdTempC: number;
  holdTimeSec: number;
  tStartAtHold: number | null;
  tFinishAtHold: number | null;
  isothermalFraction: number; // 0..1 transformed during isothermal hold
  isothermalProductKey: MicrostructureCardKey | null;
  phases: TttPhaseFractions;
  resultLabel: LocalizedText;
  predictedHrc: number | null;
  predictedHb: number | null;
  remarks: { level: 'info' | 'warning' | 'danger' | 'success'; text: LocalizedText }[];
}

const VERIFIED_TTT_SPECS: Record<string, TttDiagramSpec> = {
  c80: {
    steelId: 'c80',
    displayLabel: 'SK85 (1080 / C80)',
    applicable: true,
    sourceType: 'verified',
    sourceNote: {
      vi: 'Giản đồ TTT (chuyển biến đẳng nhiệt) tham chiếu cho thép cùng tích ~0.80% C (AISI 1080 / SK85 — Callister & ASM Atlas).',
      en: 'Reference isothermal TTT diagram for eutectoid ~0.80% C steel (AISI 1080 / SK85 — Callister & ASM Atlas).',
    },
    yMax: 900,
    austenitizeTempC: 800,
    ac1: 727,
    ac3: 735,
    ac3Label: 'Ac3',
    noseTempC: 545,
    ms: 225,
    mf: 10,
    startCurve: [
      [1400, 710],
      [90, 680],
      [8.0, 645],
      [1.8, 595],
      [0.85, 550],
      [1.7, 495],
      [4.5, 445],
      [16, 385],
      [55, 320],
      [140, 265],
      [260, 230],
    ],
    finishCurve: [
      [14000, 710],
      [950, 680],
      [62, 645],
      [14, 595],
      [6.5, 550],
      [16, 495],
      [48, 445],
      [220, 385],
      [1050, 320],
      [3400, 265],
      [7500, 230],
    ],
    microstructureAnchors: {
      coarse_pearlite: 655,
      fine_pearlite: 575,
      upper_bainite: 455,
      lower_bainite: 300,
    },
  },
  s45c: {
    steelId: 's45c',
    displayLabel: 'S45C (AISI 1045)',
    applicable: true,
    sourceType: 'verified',
    sourceNote: {
      vi: 'Giản đồ TTT tham chiếu cho thép carbon trung bình 0.45% C (JIS S45C / AISI 1045 — mũi chữ C sát trục 1 s).',
      en: 'Reference isothermal TTT diagram for 0.45% C steel (JIS S45C / AISI 1045 — fast nose near 1 s).',
    },
    yMax: 900,
    austenitizeTempC: 845,
    ac1: 727,
    ac3: 780,
    ac3Label: 'Ac3',
    noseTempC: 545,
    ms: 330,
    mf: 120,
    startCurve: [
      [220, 745],
      [14, 700],
      [2.8, 650],
      [1.0, 595],
      [0.7, 545],
      [1.3, 490],
      [3.0, 440],
      [7.5, 390],
      [18, 340],
    ],
    finishCurve: [
      [2600, 745],
      [180, 700],
      [26, 650],
      [9.5, 595],
      [5.5, 545],
      [12, 490],
      [32, 440],
      [95, 390],
      [240, 340],
    ],
    microstructureAnchors: {
      coarse_pearlite: 660,
      fine_pearlite: 575,
      upper_bainite: 465,
      lower_bainite: 365,
    },
  },
  scm440: {
    steelId: 'scm440',
    displayLabel: 'SCM440 (AISI 4140)',
    applicable: true,
    sourceType: 'verified',
    sourceNote: {
      vi: 'Giản đồ TTT tham chiếu cho thép hợp kim Cr–Mo (JIS SCM440 / AISI 4140 — mũi kép Peclit ~640 °C và mũi Bainit rõ nét ~470 °C, rất thích hợp tôi đẳng nhiệt Austempering).',
      en: 'Reference isothermal TTT diagram for Cr–Mo alloy steel (JIS SCM440 / AISI 4140 — dual pearlite/bainite bays ideal for austempering).',
    },
    yMax: 900,
    austenitizeTempC: 850,
    ac1: 757,
    ac3: 805,
    ac3Label: 'Ac3',
    noseTempC: 540,
    ms: 340,
    mf: 140,
    startCurve: [
      [1200, 750],
      [140, 700],
      [24, 650],
      [48, 600],
      [130, 555],
      [16, 500],
      [5.5, 460],
      [9.0, 415],
      [26, 365],
      [45, 345],
    ],
    finishCurve: [
      [48000, 750],
      [4500, 700],
      [750, 650],
      [1600, 600],
      [3800, 555],
      [450, 500],
      [160, 460],
      [290, 415],
      [820, 365],
      [1400, 345],
    ],
    microstructureAnchors: {
      coarse_pearlite: 685,
      fine_pearlite: 615,
      upper_bainite: 475,
      lower_bainite: 375,
    },
  },
  suj2: {
    steelId: 'suj2',
    displayLabel: 'SUJ2 (AISI 52100)',
    applicable: true,
    sourceType: 'verified',
    sourceNote: {
      vi: 'Giản đồ TTT tham chiếu cho thép ổ lăn 1% C – 1.5% Cr (JIS SUJ2 / AISI 52100 — cho phép tôi phân cấp Martempering và tôi đẳng nhiệt Bainit dưới ~240–260 °C).',
      en: 'Reference isothermal TTT diagram for 1% C – 1.5% Cr bearing steel (JIS SUJ2 / AISI 52100 — supports martempering and lower-bainite austempering).',
    },
    yMax: 950,
    austenitizeTempC: 845,
    ac1: 745,
    ac3: 890,
    ac3Label: 'Acm',
    noseTempC: 525,
    ms: 215,
    mf: -30,
    startCurve: [
      [1800, 730],
      [140, 690],
      [18, 645],
      [6.5, 600],
      [12, 545],
      [34, 485],
      [18, 420],
      [28, 355],
      [85, 290],
      [260, 235],
    ],
    finishCurve: [
      [45000, 730],
      [3200, 690],
      [360, 645],
      [120, 600],
      [220, 545],
      [850, 485],
      [520, 420],
      [950, 355],
      [3800, 290],
      [12000, 235],
    ],
    microstructureAnchors: {
      coarse_pearlite: 675,
      fine_pearlite: 585,
      upper_bainite: 430,
      lower_bainite: 280,
    },
  },
  skd11: {
    steelId: 'skd11',
    displayLabel: 'SKD11 (AISI D2)',
    applicable: true,
    sourceType: 'verified',
    sourceNote: {
      vi: 'Giản đồ TTT tham chiếu cho thép dụng cụ 1.5% C – 12% Cr (JIS SKD11 / AISI D2 — vùng Austenit không ổn định rất rộng đến hàng nghìn giây, thuận lợi cho tôi phân cấp Martempering).',
      en: 'Reference isothermal TTT diagram for 1.5% C – 12% Cr tool steel (JIS SKD11 / AISI D2 — very wide metastable austenite bay supporting martempering).',
    },
    yMax: 1100,
    austenitizeTempC: 1020,
    ac1: 793,
    ac3: 860,
    ac3Label: 'Acm',
    noseTempC: 520,
    ms: 210,
    mf: -70,
    startCurve: [
      [28000, 775],
      [3200, 740],
      [650, 700],
      [1400, 650],
      [9500, 585],
      [24000, 515],
      [3800, 435],
      [1400, 360],
      [2200, 290],
      [4500, 230],
    ],
    finishCurve: [
      [420000, 775],
      [75000, 740],
      [18000, 700],
      [42000, 650],
      [240000, 585],
      [500000, 515],
      [110000, 435],
      [42000, 360],
      [75000, 290],
      [160000, 230],
    ],
    microstructureAnchors: {
      coarse_pearlite: 735,
      fine_pearlite: 660,
      upper_bainite: 430,
      lower_bainite: 295,
    },
  },
};

function getElMid(steel: SteelGrade, symbol: string): number {
  const el = steel.composition.find((c) => c.symbol === symbol);
  if (!el) return 0;
  if (el.typical !== undefined) return el.typical;
  if (el.min !== undefined) return (el.min + el.max) / 2;
  return el.max * 0.6;
}

export function getTttDiagramForSteel(steel: SteelGrade): TttDiagramSpec {
  if (VERIFIED_TTT_SPECS[steel.id]) {
    return VERIFIED_TTT_SPECS[steel.id];
  }

  const nonHard = detectNonHardenableNote(steel);
  const hasQuench = steel.recommendedProcess.steps.some((s) => s.process === 'quenching');

  if (nonHard === 'austenitic' || nonHard === 'low_carbon' || !hasQuench) {
    return {
      steelId: steel.id,
      displayLabel: steel.primaryName,
      applicable: false,
      nonApplicableReason:
        nonHard === 'austenitic'
          ? {
              vi: `${steel.primaryName} là thép Austenit ổn định — không có chuyển biến đẳng nhiệt Peclit/Bainit/Mactenxit nên không áp dụng giản đồ TTT.`,
              en: `${steel.primaryName} is an austenitic steel — no isothermal pearlite/bainite/martensite transformation occurs, so a TTT diagram does not apply.`,
            }
          : {
              vi: `${steel.primaryName} thuộc nhóm carbon thấp hoặc không tôi cứng trực tiếp — không áp dụng giản đồ TTT cho chu trình tôi đẳng nhiệt/phân cấp.`,
              en: `${steel.primaryName} is a low-carbon / non-through-hardenable grade — isothermal hardening TTT diagram does not apply.`,
            },
      sourceType: 'estimated',
      sourceNote: { vi: '', en: '' },
      yMax: 900,
      austenitizeTempC: 880,
      ac1: steel.criticalTemperatures.ac1 ?? 727,
      ac3: steel.criticalTemperatures.ac3 ?? 850,
      ac3Label: 'Ac3',
      noseTempC: 545,
      ms: 350,
      mf: 150,
      startCurve: [],
      finishCurve: [],
      microstructureAnchors: {
        coarse_pearlite: 650,
        fine_pearlite: 575,
        upper_bainite: 460,
        lower_bainite: 320,
      },
    };
  }

  const c = getElMid(steel, 'C');
  const mn = getElMid(steel, 'Mn');
  const cr = getElMid(steel, 'Cr');
  const mo = getElMid(steel, 'Mo');
  const ni = getElMid(steel, 'Ni');
  const w = getElMid(steel, 'W');

  const logShift = Math.min(
    2.9,
    Math.max(
      0,
      (mn - 0.5) * 0.45 +
        cr * 0.24 +
        mo * 0.72 +
        ni * 0.22 +
        w * 0.14 +
        Math.max(0, c - 0.4) * 0.32
    )
  );
  const shift = Math.pow(10, logShift);

  const ac1 = steel.criticalTemperatures.ac1 ?? 735;
  const ac3 = steel.criticalTemperatures.ac3 ?? 800;
  const ac3Label = steel.criticalTemperatures.ac3Label ?? 'Ac3';
  const ms =
    steel.criticalTemperatures.ms ??
    Math.max(150, Math.round(539 - 423 * c - 30.4 * mn - 17.7 * ni - 12.1 * cr - 7.5 * mo));
  const mf = steel.criticalTemperatures.mf ?? Math.round(ms - 210);
  const qStep = steel.recommendedProcess.steps.find((s) => s.process === 'quenching');
  const austenitizeTempC = qStep
    ? Math.round((qStep.tempRangeC[0] + qStep.tempRangeC[1]) / 2)
    : Math.max(ac3 + 40, 840);
  const yMax = austenitizeTempC > 1100 ? 1300 : austenitizeTempC > 900 ? 1100 : 900;
  const noseTempC = Math.max(ms + 110, Math.min(555, Math.round(ac1 - 185)));

  const topT = ac1 - 15;
  const botT = Math.max(ms + 10, 225);
  const midUpper = Math.round((topT + noseTempC) / 2);
  const midLower = Math.round((noseTempC + botT) / 2);

  const clampT = (val: number) => Math.min(750000, Math.max(0.6, Math.round(val * 10) / 10));

  const startCurve: [number, number][] = [
    [clampT(900 * shift), topT],
    [clampT(35 * shift), Math.round(topT - (topT - noseTempC) * 0.35)],
    [clampT(4.5 * shift), midUpper],
    [clampT(0.95 * shift), noseTempC],
    [clampT(2.6 * shift), Math.round(noseTempC - (noseTempC - botT) * 0.28)],
    [clampT(7.5 * shift), midLower],
    [clampT(28 * shift), Math.round(botT + (noseTempC - botT) * 0.22)],
    [clampT(85 * shift), botT],
  ];

  const finishCurve: [number, number][] = startCurve.map(([t, temp], idx) => {
    const mult = idx <= 1 ? 14 : idx === 3 ? 9 : idx >= 6 ? 26 : 14;
    return [clampT(t * mult), temp];
  });

  return {
    steelId: steel.id,
    displayLabel: VERIFIED_CCT_DISPLAY_LABELS[steel.id] ?? steel.primaryName,
    applicable: true,
    sourceType: 'estimated',
    sourceNote: {
      vi: 'Giản đồ ước lượng minh họa dựa trên %C và hệ số hợp kim (Mn, Cr, Mo, Ni) — không dùng để lập quy trình sản xuất.',
      en: 'Estimated illustrative TTT diagram generated from %C and alloying elements — not for production use.',
    },
    yMax,
    austenitizeTempC,
    ac1,
    ac3,
    ac3Label,
    noseTempC,
    ms,
    mf,
    startCurve,
    finishCurve,
    microstructureAnchors: {
      coarse_pearlite: Math.round(topT - (topT - noseTempC) * 0.25),
      fine_pearlite: Math.round(noseTempC + (topT - noseTempC) * 0.25),
      upper_bainite: Math.round(noseTempC - (noseTempC - botT) * 0.32),
      lower_bainite: Math.round(botT + (noseTempC - botT) * 0.28),
    },
  };
}

export function getPresetParameters(
  spec: TttDiagramSpec,
  preset: TttPresetKey
): { holdTempC: number; holdTimeSec: number } {
  if (preset === 'isothermal_annealing') {
    const tHold = Math.min(spec.ac1 - 45, Math.max(spec.noseTempC + 85, spec.microstructureAnchors.coarse_pearlite));
    const tFin = interpolateCurveTimeAtTemp(spec.finishCurve, tHold) ?? 300;
    return {
      holdTempC: Math.round(tHold / 5) * 5,
      holdTimeSec: Math.min(100000, Math.max(60, Math.round(tFin * 2.5))),
    };
  }
  if (preset === 'austempering') {
    const tHold = Math.max(spec.ms + 55, Math.min(spec.noseTempC - 110, spec.microstructureAnchors.lower_bainite));
    const tFin = interpolateCurveTimeAtTemp(spec.finishCurve, tHold) ?? 1800;
    return {
      holdTempC: Math.round(tHold / 5) * 5,
      holdTimeSec: Math.min(200000, Math.max(300, Math.round(tFin * 2.2))),
    };
  }
  if (preset === 'martempering') {
    const tHold = Math.min(spec.noseTempC - 60, spec.ms + 25);
    const tStart = interpolateCurveTimeAtTemp(spec.startCurve, tHold) ?? 60;
    return {
      holdTempC: Math.round(tHold / 5) * 5,
      holdTimeSec: Math.max(5, Math.min(600, Math.round(tStart * 0.4))),
    };
  }
  // direct_quench
  return {
    holdTempC: 25,
    holdTimeSec: 2,
  };
}

export function interpolateCurveTimeAtTemp(
  curve: [number, number][],
  tempC: number
): number | null {
  if (curve.length < 2) return null;
  const topT = curve[0][1];
  const botT = curve[curve.length - 1][1];
  if (tempC > topT || tempC < botT) return null;

  for (let i = 0; i < curve.length - 1; i++) {
    const [t1, y1] = curve[i];
    const [t2, y2] = curve[i + 1];
    if (tempC <= y1 && tempC >= y2) {
      if (y1 === y2) return t1;
      const frac = (y1 - tempC) / (y1 - y2);
      const logT = Math.log10(t1) + frac * (Math.log10(t2) - Math.log10(t1));
      return Math.pow(10, logT);
    }
  }
  return null;
}

export function runTttSimulation(
  steel: SteelGrade,
  spec: TttDiagramSpec,
  holdTempC: number,
  holdTimeSec: number
): TttSimulationOutcome {
  const safeTime = Math.max(1, Math.min(1000000, holdTimeSec));
  const tStart = interpolateCurveTimeAtTemp(spec.startCurve, holdTempC);
  const tFinish = interpolateCurveTimeAtTemp(spec.finishCurve, holdTempC);

  let isoFrac = 0;
  let productKey: MicrostructureCardKey | null = null;

  if (holdTempC < spec.ac1 && holdTempC > spec.ms && tStart !== null && tFinish !== null) {
    if (safeTime >= tFinish) {
      isoFrac = 1;
    } else if (safeTime > tStart) {
      const logSpan = Math.max(0.05, Math.log10(tFinish) - Math.log10(tStart));
      const linear = (Math.log10(safeTime) - Math.log10(tStart)) / logSpan;
      // Smooth Avrami S-curve
      isoFrac = Math.max(0.02, Math.min(0.99, 1 - Math.exp(-3.6 * Math.pow(linear, 1.8))));
    }

    if (holdTempC > spec.noseTempC) {
      const pearliteMid = (spec.noseTempC + spec.ac1) / 2;
      productKey = holdTempC >= pearliteMid ? 'coarse_pearlite' : 'fine_pearlite';
    } else {
      const bainiteMid = (spec.ms + spec.noseTempC) / 2;
      productKey = holdTempC >= bainiteMid ? 'upper_bainite' : 'lower_bainite';
    }
  }

  const remainingAustenite = Math.max(0, 1 - isoFrac);
  let martensiteRaw = 0;
  let retainedAusteniteRaw = 0;

  if (remainingAustenite > 0.005) {
    const deltaT = Math.max(0, spec.ms - 22);
    const alpha = spec.mf < -40 ? 0.0082 : spec.mf < 0 ? 0.0105 : 0.0135;
    const km = Math.min(0.99, Math.max(0, 1 - Math.exp(-alpha * deltaT)));
    martensiteRaw = remainingAustenite * km;
    retainedAusteniteRaw = remainingAustenite * (1 - km);
  }

  const phases: TttPhaseFractions = {
    coarsePearlite: productKey === 'coarse_pearlite' ? Math.round(isoFrac * 100) : 0,
    finePearlite: productKey === 'fine_pearlite' ? Math.round(isoFrac * 100) : 0,
    upperBainite: productKey === 'upper_bainite' ? Math.round(isoFrac * 100) : 0,
    lowerBainite: productKey === 'lower_bainite' ? Math.round(isoFrac * 100) : 0,
    martensite: Math.round(martensiteRaw * 100),
    retainedAustenite: Math.round(retainedAusteniteRaw * 100),
  };

  // Normalize to 100%
  const total =
    phases.coarsePearlite +
    phases.finePearlite +
    phases.upperBainite +
    phases.lowerBainite +
    phases.martensite +
    phases.retainedAustenite;
  if (total !== 100) {
    const diff = 100 - total;
    if (isoFrac >= 0.5 && productKey) {
      if (productKey === 'coarse_pearlite') phases.coarsePearlite += diff;
      else if (productKey === 'fine_pearlite') phases.finePearlite += diff;
      else if (productKey === 'upper_bainite') phases.upperBainite += diff;
      else phases.lowerBainite += diff;
    } else {
      phases.martensite += diff;
    }
  }

  const productNames: Record<MicrostructureCardKey, LocalizedText> = {
    coarse_pearlite: { vi: 'Peclit thô', en: 'Coarse Pearlite' },
    fine_pearlite: { vi: 'Peclit mịn', en: 'Fine Pearlite' },
    upper_bainite: { vi: 'Bainit trên', en: 'Upper Bainite' },
    lower_bainite: { vi: 'Bainit dưới', en: 'Lower Bainite' },
  };

  let resultLabel: LocalizedText;
  if (isoFrac >= 0.98 && productKey) {
    const suffixVi =
      productKey === 'lower_bainite'
        ? ' — Austempering'
        : productKey === 'coarse_pearlite'
          ? ' — Ủ đẳng nhiệt'
          : '';
    const suffixEn =
      productKey === 'lower_bainite'
        ? ' — Austempering'
        : productKey === 'coarse_pearlite'
          ? ' — Isothermal Annealing'
          : '';
    resultLabel = {
      vi: `100% ${productNames[productKey].vi}${suffixVi}`,
      en: `100% ${productNames[productKey].en}${suffixEn}`,
    };
  } else if (isoFrac <= 0.02) {
    const isMartemper = holdTempC > spec.ms && holdTempC <= spec.ms + 80;
    resultLabel = isMartemper
      ? {
          vi: `Mactenxit (${phases.martensite}%) — Tôi phân cấp (Martempering)`,
          en: `Martensite (${phases.martensite}%) — Martempering`,
        }
      : {
          vi: `Mactenxit (${phases.martensite}%) — Tôi trực tiếp`,
          en: `Martensite (${phases.martensite}%) — Direct Quench`,
        };
  } else if (productKey) {
    resultLabel = {
      vi: `${Math.round(isoFrac * 100)}% ${productNames[productKey].vi} + ${phases.martensite}% Mactenxit`,
      en: `${Math.round(isoFrac * 100)}% ${productNames[productKey].en} + ${phases.martensite}% Martensite`,
    };
  } else {
    resultLabel = { vi: 'Mactenxit', en: 'Martensite' };
  }

  // Hardness prediction by transformed microstructure
  const c = getElMid(steel, 'C');
  const cr = getElMid(steel, 'Cr');
  const hrcM = c >= 0.8 ? Math.min(65.5, 63.5 + (c - 0.8) * 2.5) : Math.min(64.5, 34 + 62 * c - 29 * c * c);
  const hrcLB = Math.max(44, hrcM - 10); // Lower Bainite: high toughness & ~50-55 HRC on 0.8% C
  const hrcUB = Math.max(34, hrcM - 21); // Upper Bainite: ~40-44 HRC
  const hrcFP = Math.min(36, Math.max(22, 16 + 22 * c)); // Fine Pearlite
  const hrcCP = Math.min(24, Math.max(12, 8 + 16 * c)); // Coarse Pearlite
  const hrcRA = cr >= 4.0 && c >= 0.9 ? 52 : 24;

  const rawHrc =
    (phases.coarsePearlite / 100) * hrcCP +
    (phases.finePearlite / 100) * hrcFP +
    (phases.upperBainite / 100) * hrcUB +
    (phases.lowerBainite / 100) * hrcLB +
    (phases.martensite / 100) * hrcM +
    (phases.retainedAustenite / 100) * hrcRA;

  const roundedHrc = Math.round(rawHrc * 10) / 10;
  let predictedHrc: number | null = null;
  let predictedHb: number | null = null;

  if (roundedHrc >= 20) {
    predictedHrc = roundedHrc;
    predictedHb = convertHardness('hrc', Math.min(68, roundedHrc)).hb;
  } else {
    predictedHrc = null;
    predictedHb = Math.round(135 + roundedHrc * 4.6);
  }

  const remarks: TttSimulationOutcome['remarks'] = [];

  if (holdTempC >= spec.ac1) {
    remarks.push({
      level: 'info',
      text: {
        vi: `Nhiệt độ giữ (${holdTempC} °C) ≥ Ac1 (${spec.ac1} °C): thép giữ nguyên pha Austenit ổn định trong suốt thời gian giữ, chỉ chuyển biến khi làm nguội cuối.`,
        en: `Holding temperature (${holdTempC} °C) ≥ Ac1 (${spec.ac1} °C): steel remains stable austenite during hold and only transforms upon final cooling.`,
      },
    });
  } else if (phases.lowerBainite >= 90) {
    remarks.push({
      level: 'success',
      text: {
        vi: 'Chu trình Austempering hoàn tất (Bainit dưới): đạt sự kết hợp tuyệt vời giữa độ cứng cao và độ dai va đập, hầu như không bị cong vênh/nứt tôi và không cần ram lại.',
        en: 'Complete Austempering (Lower Bainite): delivers an outstanding combination of high hardness and impact toughness with minimal distortion and no post-temper required.',
      },
    });
  } else if (phases.coarsePearlite >= 90) {
    remarks.push({
      level: 'info',
      text: {
        vi: 'Ủ đẳng nhiệt tạo 100% Peclit thô: độ cứng thấp, đồng đều tổ chức và rất thuận lợi cho gia công cắt gọt cơ khí.',
        en: 'Isothermal annealing yields 100% Coarse Pearlite: low hardness, uniform microstructure, and excellent machinability.',
      },
    });
  } else if (phases.finePearlite >= 90) {
    remarks.push({
      level: 'info',
      text: {
        vi: 'Chuyển biến hoàn toàn sang Peclit mịn (Troostit/Sorbit): độ bền kéo và độ cứng cao hơn Peclit thô nhưng vẫn mềm hơn nhiều so với Bainit dưới và Mactenxit.',
        en: 'Full transformation to Fine Pearlite: higher tensile strength and hardness than coarse pearlite, while still softer than lower bainite or martensite.',
      },
    });
  } else if (phases.upperBainite >= 50) {
    remarks.push({
      level: 'warning',
      text: {
        vi: 'Bainit trên thường có độ dai va đập kém hơn Bainit dưới do các dải cacbit phân bố dọc biên tấm Ferit — nên hạ nhiệt độ bể muối xuống gần Ms + 60 °C để thu được Bainit dưới.',
        en: 'Upper Bainite typically exhibits lower impact toughness than Lower Bainite due to coarse interlath carbides — lower the bath temperature closer to Ms + 60 °C for Lower Bainite.',
      },
    });
  } else if (isoFrac > 0.02 && isoFrac < 0.98) {
    remarks.push({
      level: 'warning',
      text: {
        vi: `Chuyển biến đẳng nhiệt chưa hoàn tất (${Math.round(isoFrac * 100)}%) — phần Austenit còn lại chuyển thành Mactenxit khi làm nguội cuối. Tăng thời gian giữ vượt quá ${formatHoldDuration(tFinish ?? safeTime, 'vi')} để chuyển biến hoàn toàn.`,
        en: `Incomplete isothermal transformation (${Math.round(isoFrac * 100)}%) — remaining austenite transforms to martensite on final cooling. Extend hold time past ${formatHoldDuration(tFinish ?? safeTime, 'en')} for 100% completion.`,
      },
    });
  } else if (holdTempC > spec.ms && holdTempC <= spec.ms + 80) {
    remarks.push({
      level: 'success',
      text: {
        vi: 'Tôi phân cấp (Martempering): giữ đều nhiệt trên Ms trước khi cắt mũi chữ C giúp giảm tối đa chênh lệch nhiệt lõi–bề mặt và hạn chế biến dạng/nứt tôi. Bắt buộc ram sau khi nguội về nhiệt độ phòng.',
        en: 'Martempering: equalizing just above Ms before the C-curve nose minimizes core-to-surface thermal gradients and quench distortion. Temper immediately after reaching room temperature.',
      },
    });
  } else {
    remarks.push({
      level: 'warning',
      text: {
        vi: 'Tôi trực tiếp tạo Mactenxit cứng giòn — bắt buộc chuyển sang ram ngay khi chi tiết nguội còn 50–70 °C để tránh nứt tôi.',
        en: 'Direct quenching forms hard, brittle untempered martensite — transfer to tempering immediately at 50–70 °C to prevent cracking.',
      },
    });
  }

  return {
    holdTempC,
    holdTimeSec: safeTime,
    tStartAtHold: tStart,
    tFinishAtHold: tFinish,
    isothermalFraction: isoFrac,
    isothermalProductKey: productKey,
    phases,
    resultLabel,
    predictedHrc,
    predictedHb,
    remarks,
  };
}

export function formatHoldDuration(sec: number, lang: 'vi' | 'en'): string {
  if (sec < 60) {
    const s = sec >= 10 ? Math.round(sec) : Math.round(sec * 10) / 10;
    return lang === 'vi' ? `${s} giây` : `${s} s`;
  }
  if (sec < 3600) {
    const m = Math.round((sec / 60) * 10) / 10;
    return lang === 'vi' ? `${m} phút` : `${m} min`;
  }
  if (sec < 86400) {
    const h = Math.round((sec / 3600) * 10) / 10;
    return lang === 'vi' ? `${h} giờ` : `${h} hr`;
  }
  const d = Math.round((sec / 86400) * 10) / 10;
  return lang === 'vi' ? `${d} ngày` : `${d} d`;
}
