import type { SteelGrade } from '../types/steel';

/**
 * Derive a clean, human-readable URL hash slug for a steel grade (e.g. "SKD11", "S45C", "40CrNiMo", "CT38").
 */
export function getSteelHashSlug(steel: SteelGrade): string {
  if (steel.primaryName.includes('/')) {
    return steel.primaryName.split('/')[0].trim();
  }
  return steel.primaryName.trim();
}

/**
 * Resolve a raw window.location.hash string (e.g. "#SKD11", "#skd11", "#SS400") to a matching steel grade.
 */
export function findSteelByHash(steels: SteelGrade[], rawHash: string): SteelGrade | null {
  const cleaned = rawHash.replace(/^#/, '').trim();
  if (!cleaned) return null;

  let decoded = cleaned;
  try {
    decoded = decodeURIComponent(cleaned).trim();
  } catch {
    decoded = cleaned;
  }

  const target = decoded.toLowerCase();
  const compactTarget = target.replace(/[\s/()_-]/g, '');

  return (
    steels.find((s) => {
      const slug = getSteelHashSlug(s).toLowerCase();
      return (
        slug === target ||
        s.id.toLowerCase() === target ||
        s.primaryName.toLowerCase() === target ||
        s.standards.tcvn.toLowerCase() === target ||
        s.standards.jis.toLowerCase() === target ||
        slug.replace(/[\s/()_-]/g, '') === compactTarget
      );
    }) ?? null
  );
}
