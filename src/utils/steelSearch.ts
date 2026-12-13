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

export function filterSteels(
  steels: SteelGrade[],
  query: string,
  category: SteelCategory | 'all'
): SteelGrade[] {
  const normalized = normalizeQuery(query);
  const tokens = normalized ? normalized.split(' ').filter(Boolean) : [];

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
      );
      const compactPrimary = primaryFields.replace(/[-.\s/()]/g, '');

      const secondaryFields = normalizeQuery(
        [
          steel.description.vi,
          steel.description.en,
          ...steel.applications.flatMap((a) => [a.vi, a.en]),
          steel.recommendedProcess.summary.vi,
          steel.recommendedProcess.summary.en,
        ].join(' ')
      );

      const combined = `${primaryFields} ${secondaryFields}`;
      const compactCombined = combined.replace(/[-.\s/()]/g, '');

      const allMatch = tokens.every((token) => {
        const compactTok = token.replace(/[-.\s/()]/g, '');
        return combined.includes(token) || compactCombined.includes(compactTok);
      });

      if (!allMatch) return null;

      let score = 1;
      for (const token of tokens) {
        const compactTok = token.replace(/[-.\s/()]/g, '');
        if (
          normalizeQuery(steel.primaryName) === token ||
          normalizeQuery(steel.standards.tcvn) === token ||
          normalizeQuery(steel.standards.jis) === token
        ) {
          score += 150;
        } else if (
          normalizeQuery(steel.standards.aisi).includes(token) ||
          normalizeQuery(steel.standards.din).includes(token) ||
          normalizeQuery(steel.standards.tcvn).includes(token) ||
          normalizeQuery(steel.standards.gost ?? '').includes(token)
        ) {
          score += 100;
        } else if (primaryFields.includes(token) || compactPrimary.includes(compactTok)) {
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
  const decimals = el.max < 0.01 ? 4 : el.max < 0.06 && (el.min ?? 0) > 0 ? 3 : 2;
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
