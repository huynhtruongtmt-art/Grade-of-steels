import type { ChemicalElementRange, SteelCategory, SteelGrade } from '../types/steel';

/**
 * Strip Vietnamese diacritics and normalize spaces/symbols for cross-standard & bilingual search.
 */
export function normalizeQuery(input: string): string {
  return input
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Extract alphanumeric-only tokens so punctuation-only input like "(", ")", "-", "/"
 * never accidentally matches parentheses or slashes in DIN/AISI designations.
 */
function extractSearchTokens(input: string): string[] {
  return normalizeQuery(input)
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .split(' ')
    .filter(Boolean);
}

export function filterSteels(
  steels: SteelGrade[],
  query: string,
  category: SteelCategory | 'all'
): SteelGrade[] {
  const trimmed = query.trim();
  const tokens = extractSearchTokens(trimmed);

  // If the user typed only punctuation/special symbols with no letters or digits, return no matches.
  if (trimmed.length > 0 && tokens.length === 0) {
    return [];
  }

  const normalizedQueryClean = tokens.join(' ');
  const compactQueryClean = tokens.join('');

  const matched = steels
    .filter((steel) => category === 'all' || steel.category === category)
    .map((steel) => {
      if (tokens.length === 0) {
        return { steel, score: 1 };
      }

      const primaryFields = normalizeQuery(
        [
          steel.id,
          steel.primaryName,
          steel.standards.jis,
          steel.standards.aisi,
          steel.standards.din,
          steel.standards.tcvn,
          steel.standards.gost ?? '',
          ...steel.aliases,
        ].join(' ')
      ).replace(/[^\p{L}\p{N}\s]/gu, ' ');
      const compactPrimary = primaryFields.replace(/\s+/g, '');

      const secondaryFields = normalizeQuery(
        [
          steel.description.vi,
          steel.description.en,
          ...steel.applications.flatMap((a) => [a.vi, a.en]),
          steel.recommendedProcess.summary.vi,
          steel.recommendedProcess.summary.en,
        ].join(' ')
      ).replace(/[^\p{L}\p{N}\s]/gu, ' ');

      const combined = `${primaryFields} ${secondaryFields}`;
      const compactCombined = combined.replace(/\s+/g, '');

      const allMatch =
        tokens.every((token) => combined.includes(token)) ||
        (compactQueryClean.length >= 2 && compactCombined.includes(compactQueryClean));

      if (!allMatch) return null;

      let score = 1;
      const cleanPrimaryName = extractSearchTokens(steel.primaryName).join(' ');
      const cleanTcvn = extractSearchTokens(steel.standards.tcvn).join(' ');
      const cleanJis = extractSearchTokens(steel.standards.jis).join(' ');
      const cleanAisi = extractSearchTokens(steel.standards.aisi).join(' ');
      const cleanDin = extractSearchTokens(steel.standards.din).join(' ');
      const cleanGost = extractSearchTokens(steel.standards.gost ?? '').join(' ');

      if (
        cleanPrimaryName === normalizedQueryClean ||
        cleanTcvn === normalizedQueryClean ||
        cleanJis === normalizedQueryClean
      ) {
        score += 200;
      }

      for (const token of tokens) {
        if (
          cleanPrimaryName === token ||
          cleanTcvn === token ||
          cleanJis === token
        ) {
          score += 150;
        } else if (
          cleanAisi.includes(token) ||
          cleanDin.includes(token) ||
          cleanTcvn.includes(token) ||
          cleanGost.includes(token)
        ) {
          score += 100;
        } else if (primaryFields.includes(token) || compactPrimary.includes(token)) {
          score += 40;
        } else {
          score += 10;
        }
      }

      return { steel, score };
    })
    .filter((entry): entry is { steel: SteelGrade; score: number } => entry !== null);

  if (tokens.length > 0) {
    matched.sort((a, b) => b.score - a.score);
  }

  return matched.map((m) => m.steel);
}

export function formatElementRange(el: ChemicalElementRange): string {
  const places = (v: number) => String(v).split('.')[1]?.length ?? 0;
  const decimals = Math.max(2, places(el.max), places(el.min ?? 0));
  if (el.min !== undefined && el.min > 0) {
    return `${el.min.toFixed(decimals)}–${el.max.toFixed(decimals)}%`;
  }
  return `≤ ${el.max.toFixed(decimals)}%`;
}

export function getCarbonSummary(steel: SteelGrade): string {
  const carbon = steel.composition.find((c) => c.symbol === 'C');
  if (!carbon) return '—';
  return formatElementRange(carbon);
}

export function getKeyAlloysSummary(steel: SteelGrade): string {
  const alloys = steel.composition.filter(
    (el) =>
      (!['C', 'P', 'S', 'Si', 'Mn'].includes(el.symbol) && (el.max >= 0.08 || el.symbol === 'B')) ||
      (el.symbol === 'Si' && el.max >= 1.2) ||
      (el.symbol === 'Mn' && el.max >= 1.0)
  );
  if (alloys.length === 0) {
    const mn = steel.composition.find((el) => el.symbol === 'Mn');
    return mn ? `Mn ${formatElementRange(mn)}` : 'Plain C-Mn';
  }
  return alloys
    .map((a) =>
      a.min !== undefined
        ? `${a.symbol} ${a.min}–${a.max}%`
        : `${a.symbol} ≤${a.max}%`
    )
    .join(', ');
}
