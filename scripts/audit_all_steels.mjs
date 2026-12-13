import fs from 'node:fs';

const steels = JSON.parse(fs.readFileSync('src/data/steels.json', 'utf8'));

// Exact mirror of src/utils/steelSearch.ts -> formatElementRange
function formatElementRange(el) {
  const places = (v) => String(v).split('.')[1]?.length ?? 0;
  const decimals = Math.max(2, places(el.max), places(el.min ?? 0));
  if (el.min !== undefined && el.min > 0) {
    return `${el.min.toFixed(decimals)}–${el.max.toFixed(decimals)}%`;
  }
  return `≤ ${el.max.toFixed(decimals)}%`;
}

// ASTM E140 / ISO 18265 HRC -> approximate Rm (MPa)
const E140_RM = [
  [20, 760], [23, 810], [26, 865], [29.5, 945], [32.2, 1020],
  [35.5, 1115], [38, 1190], [40, 1255], [42, 1320], [45, 1430],
  [48, 1555], [50, 1650], [52, 1755], [55, 1930], [57, 2020],
  [60, 2140], [65, 2200],
];
function hrcToRm(hrc) {
  if (hrc < 20 || hrc > 65) return null;
  for (let i = 0; i < E140_RM.length - 1; i++) {
    const [x1, y1] = E140_RM[i];
    const [x2, y2] = E140_RM[i + 1];
    if (hrc >= x1 && hrc <= x2) {
      return Math.round(y1 + ((hrc - x1) / (x2 - x1)) * (y2 - y1));
    }
  }
  return null;
}

const locEn = (v) => (typeof v === 'string' ? v : v?.en ?? '');

const roundingIssues = [];
const vacuumIssues = [];
const hrcRmConflicts = [];
const regimeSummaryConflicts = [];
const brittleZoneIssues = [];

for (const s of steels) {
  // 1. Chemistry rounding preservation
  for (const el of s.composition) {
    const formatted = formatElementRange(el);
    const maxStr = String(el.max);
    const dec = maxStr.split('.')[1]?.length ?? 0;
    if (dec > 2 && !formatted.includes(el.max.toFixed(dec))) {
      roundingIssues.push(`${s.id} ${el.symbol}: ${el.max} -> ${formatted}`);
    }
  }

  // 2. Vacuum gas quench vs cooling medium
  if (s.allowVacuumGasQuench) {
    const qStep = s.recommendedProcess.steps.find((st) => st.process === 'quenching');
    const med = (qStep?.coolingMedium?.en ?? '').toLowerCase();
    const supportsGas = med.includes('vacuum') || med.includes('air');
    if (!supportsGas) {
      vacuumIssues.push(`${s.id}: allowVacuumGasQuench=true but cooling="${qStep?.coolingMedium?.en}"`);
    }
  }

  // 3. Parse summary Rm max & summary HRC range
  const rmText = locEn(s.mechanicalProperties.tensileStrengthMPa);
  const rmNums = [...rmText.matchAll(/\d{3,4}/g)].map((m) => Number(m[0]));
  const hasMinOnlyRm = rmText.includes('≥') && !rmText.includes('–') && !rmText.includes('-');
  const maxRm = !hasMinOnlyRm && rmNums.length > 0 ? Math.max(...rmNums) : null;

  const sumHrcText = locEn(s.mechanicalProperties.quenchedTemperedHRC);
  const sumHrcMatches = [...sumHrcText.matchAll(/(\d{2})\s*[–-]\s*(\d{2})\s*HRC/gi)];
  const sumHrcMin = sumHrcMatches.length ? Math.min(...sumHrcMatches.map((m) => Number(m[1]))) : null;
  const sumHrcMax = sumHrcMatches.length ? Math.max(...sumHrcMatches.map((m) => Number(m[2]))) : null;

  for (const r of s.regimes) {
    // High-tempering HRC vs max Rm check
    if (r.kind === 'quench_high_temper' && r.targetHardnessHRC && maxRm !== null) {
      const estRmMin = hrcToRm(r.targetHardnessHRC[0]);
      if (estRmMin !== null && estRmMin > maxRm + 60) {
        hrcRmConflicts.push(
          `${s.id} [${s.verificationStatus}]: regime ${r.id} (${r.targetHardnessHRC[0]}–${r.targetHardnessHRC[1]} HRC ≈ ${estRmMin} MPa min) > Rm max ${maxRm} MPa`
        );
      }
    }

    // Regime HRC vs Summary HRC check
    if (r.targetHardnessHRC && sumHrcMin !== null && sumHrcMax !== null) {
      if (r.targetHardnessHRC[0] < sumHrcMin || r.targetHardnessHRC[1] > sumHrcMax) {
        regimeSummaryConflicts.push(
          `${s.id} [${s.verificationStatus}]: regime ${r.id} (${r.targetHardnessHRC[0]}–${r.targetHardnessHRC[1]} HRC) outside summary (${sumHrcMin}–${sumHrcMax} HRC)`
        );
      }
    }

    // Temper embrittlement check (non-spring steels)
    if (r.temperTempC && s.category !== 'spring_steel') {
      const [lo, hi] = r.temperTempC;
      if ((lo >= 270 && lo <= 380) || (hi > 270 && hi <= 380) || (lo < 270 && hi > 380)) {
        brittleZoneIssues.push(`${s.id}: regime ${r.id} temper ${lo}–${hi} °C touches 270–380 °C brittle zone`);
      }
    }
  }
}

// Explicit S45C & SUJ2 rounding spot-checks
const s45cS = steels.find((x) => x.id === 's45c').composition.find((c) => c.symbol === 'S');
const suj2P = steels.find((x) => x.id === 'suj2').composition.find((c) => c.symbol === 'P');
const suj2S = steels.find((x) => x.id === 'suj2').composition.find((c) => c.symbol === 'S');

console.log(`=== 60-STEEL AUDIT SUMMARY ===`);
console.log(`Total steels audited: ${steels.length}`);
console.log(`Spot-check S45C S: ${formatElementRange(s45cS)} | SUJ2 P: ${formatElementRange(suj2P)}, S: ${formatElementRange(suj2S)}`);
console.log(`1. Rounding issues: ${roundingIssues.length}`, roundingIssues);
console.log(`2. Vacuum vs Oil quench issues: ${vacuumIssues.length}`, vacuumIssues);
console.log(`3. High-temper HRC vs Rm conflicts (unverified legacy): ${hrcRmConflicts.length}`);
hrcRmConflicts.forEach((x) => console.log('   -', x));
console.log(`4. Regime HRC vs Summary HRC conflicts (unverified legacy): ${regimeSummaryConflicts.length}`);
regimeSummaryConflicts.forEach((x) => console.log('   -', x));
console.log(`5. Brittle-zone tempering issues: ${brittleZoneIssues.length}`, brittleZoneIssues);
