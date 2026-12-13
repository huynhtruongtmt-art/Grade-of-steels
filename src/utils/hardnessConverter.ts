/**
 * ASTM E140 / ISO 18265 Hardness Conversion for Non-Austenitic Steels
 * Piecewise linear interpolation across standard reference tie points.
 */

export type HardnessField = 'hrc' | 'hb' | 'hv' | 'rm';

interface ConversionPoint {
  hv: number;
  hb: number | null;
  hrc: number | null;
  rm: number | null; // Approximate tensile strength in MPa (ISO 18265 / ASTM A370)
}

export const HARDNESS_BOUNDS: Record<HardnessField, { min: number; max: number; unit: string }> = {
  hrc: { min: 20, max: 68, unit: 'HRC' },
  hb: { min: 80, max: 739, unit: 'HB' },
  hv: { min: 85, max: 940, unit: 'HV' },
  rm: { min: 270, max: 2200, unit: 'MPa' },
};

// Monotonic reference table aligned with ASTM E140 Table 1 (Non-Austenitic Steels) & ISO 18265 Table A.1
const TABLE: ConversionPoint[] = [
  { hv: 85, hb: 80, hrc: null, rm: 270 },
  { hv: 100, hb: 95, hrc: null, rm: 320 },
  { hv: 120, hb: 114, hrc: null, rm: 385 },
  { hv: 140, hb: 133, hrc: null, rm: 450 },
  { hv: 160, hb: 152, hrc: null, rm: 515 },
  { hv: 180, hb: 171, hrc: null, rm: 575 },
  { hv: 200, hb: 190, hrc: null, rm: 640 },
  { hv: 220, hb: 209, hrc: null, rm: 705 },
  { hv: 238, hb: 226, hrc: 20.0, rm: 760 },
  { hv: 254, hb: 242, hrc: 23.0, rm: 810 },
  { hv: 272, hb: 258, hrc: 26.0, rm: 865 },
  { hv: 297, hb: 282, hrc: 29.5, rm: 945 },
  { hv: 320, hb: 304, hrc: 32.2, rm: 1020 },
  { hv: 350, hb: 331, hrc: 35.5, rm: 1115 },
  { hv: 372, hb: 352, hrc: 38.0, rm: 1190 },
  { hv: 392, hb: 371, hrc: 40.0, rm: 1255 },
  { hv: 412, hb: 390, hrc: 42.0, rm: 1320 },
  { hv: 446, hb: 421, hrc: 45.0, rm: 1430 },
  { hv: 484, hb: 455, hrc: 48.0, rm: 1555 },
  { hv: 513, hb: 481, hrc: 50.0, rm: 1650 },
  { hv: 544, hb: 512, hrc: 52.0, rm: 1755 },
  { hv: 595, hb: 560, hrc: 55.0, rm: 1930 },
  { hv: 633, hb: 595, hrc: 57.0, rm: 2020 },
  { hv: 653, hb: 615, hrc: 58.0, rm: 2060 },
  { hv: 674, hb: 634, hrc: 59.0, rm: 2100 },
  { hv: 697, hb: 654, hrc: 60.0, rm: 2140 },
  { hv: 720, hb: 670, hrc: 61.0, rm: 2165 },
  { hv: 746, hb: 688, hrc: 62.0, rm: 2180 },
  { hv: 772, hb: 705, hrc: 63.0, rm: 2190 },
  { hv: 800, hb: 722, hrc: 64.0, rm: 2195 },
  { hv: 832, hb: 739, hrc: 65.0, rm: 2200 },
  { hv: 865, hb: null, hrc: 66.0, rm: null },
  { hv: 900, hb: null, hrc: 67.0, rm: null },
  { hv: 940, hb: null, hrc: 68.0, rm: null },
];

export interface HardnessConversionResult {
  hrc: number | null;
  hb: number | null;
  hv: number | null;
  rm: number | null;
  outOfRange: boolean;
  rangeField: HardnessField;
}

function interpolateByKey(
  sourceField: HardnessField,
  value: number,
  targetField: HardnessField
): number | null {
  if (sourceField === targetField) return value;

  // Build ordered valid points where sourceField is non-null
  const validSource = TABLE.filter((pt) => pt[sourceField] !== null);
  if (validSource.length < 2) return null;

  const firstVal = validSource[0][sourceField] as number;
  const lastVal = validSource[validSource.length - 1][sourceField] as number;

  if (value < firstVal || value > lastVal) {
    return null;
  }

  for (let i = 0; i < validSource.length - 1; i++) {
    const p1 = validSource[i];
    const p2 = validSource[i + 1];
    const x1 = p1[sourceField] as number;
    const x2 = p2[sourceField] as number;

    if (value >= x1 && value <= x2) {
      const y1 = p1[targetField];
      const y2 = p2[targetField];
      if (y1 === null || y2 === null) {
        if (value === x1 && y1 !== null) return y1;
        if (value === x2 && y2 !== null) return y2;
        return null;
      }
      if (x2 === x1) return y1;
      const ratio = (value - x1) / (x2 - x1);
      return y1 + ratio * (y2 - y1);
    }
  }

  return null;
}

export function convertHardness(
  sourceField: HardnessField,
  rawValue: number
): HardnessConversionResult {
  const bounds = HARDNESS_BOUNDS[sourceField];
  const outOfRange = !Number.isFinite(rawValue) || rawValue < bounds.min || rawValue > bounds.max;

  if (outOfRange) {
    return {
      hrc: sourceField === 'hrc' ? rawValue : null,
      hb: sourceField === 'hb' ? rawValue : null,
      hv: sourceField === 'hv' ? rawValue : null,
      rm: sourceField === 'rm' ? rawValue : null,
      outOfRange: true,
      rangeField: sourceField,
    };
  }

  const rawHrc = interpolateByKey(sourceField, rawValue, 'hrc');
  const rawHb = interpolateByKey(sourceField, rawValue, 'hb');
  const rawHv = interpolateByKey(sourceField, rawValue, 'hv');
  const rawRm = interpolateByKey(sourceField, rawValue, 'rm');

  return {
    hrc: rawHrc !== null ? Math.round(rawHrc * 10) / 10 : null,
    hb: rawHb !== null ? Math.round(rawHb) : null,
    hv: rawHv !== null ? Math.round(rawHv) : null,
    rm: rawRm !== null ? Math.round(rawRm / 5) * 5 : null,
    outOfRange: false,
    rangeField: sourceField,
  };
}
