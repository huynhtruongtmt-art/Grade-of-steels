import { Check, Copy, Globe2 } from 'lucide-react';
import { useState } from 'react';
import { useLanguage } from '../../context/LanguageContext';
import type { SteelStandards } from '../../types/steel';

interface StandardsCardProps {
  standards: SteelStandards;
}

const STANDARD_LABELS: { key: keyof SteelStandards; label: string; region: string }[] = [
  { key: 'jis', label: 'JIS', region: 'Japan' },
  { key: 'aisi', label: 'AISI / ASTM', region: 'USA' },
  { key: 'din', label: 'DIN / EN', region: 'Europe' },
  { key: 'tcvn', label: 'TCVN', region: 'Vietnam' },
  { key: 'gost', label: 'GOST', region: 'Russia / CIS' },
];

export function StandardsCard({ standards }: StandardsCardProps) {
  const { t } = useLanguage();
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const handleCopy = async (key: string, value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedKey(key);
      window.setTimeout(() => {
        setCopiedKey((curr) => (curr === key ? null : curr));
      }, 1500);
    } catch {
      // fallback for restricted clipboard
      const ta = document.createElement('textarea');
      ta.value = value;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
      setCopiedKey(key);
      window.setTimeout(() => setCopiedKey(null), 1500);
    }
  };

  return (
    <section className="rounded-xl border border-slate-200/90 bg-white p-4 sm:p-5 dark:border-slate-800/90 dark:bg-slate-900/70">
      <div className="mb-3.5 flex items-center justify-between gap-2">
        <div>
          <h3 className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-slate-100">
            <Globe2 className="h-4 w-4 text-orange-500" />
            {t.detail.standardsTitle}
          </h3>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
            {t.detail.standardsSubtitle}
          </p>
        </div>
      </div>

      <div
        className={`grid grid-cols-1 gap-2.5 sm:grid-cols-2 ${
          standards.gost ? 'lg:grid-cols-3 xl:grid-cols-5' : 'xl:grid-cols-4'
        }`}
      >
        {STANDARD_LABELS.filter(({ key }) => Boolean(standards[key])).map(({ key, label, region }) => {
          const val = standards[key]!;
          const isCopied = copiedKey === key;

          return (
            <div
              key={key}
              className="flex items-center justify-between gap-2 rounded-lg border border-slate-200/80 bg-slate-50/80 px-3 py-2.5 transition-colors hover:border-orange-500/40 dark:border-slate-800 dark:bg-slate-950/80"
            >
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <span className="font-mono text-[10px] font-semibold uppercase tracking-wider text-orange-600 dark:text-orange-400">
                    {label}
                  </span>
                  <span className="text-[10px] text-slate-400 dark:text-slate-500">
                    {region}
                  </span>
                </div>
                <p className="mt-0.5 truncate font-mono text-sm font-semibold text-slate-900 dark:text-slate-100">
                  {val}
                </p>
              </div>

              <button
                type="button"
                onClick={() => handleCopy(key, val)}
                title={isCopied ? t.detail.copied : t.detail.copy}
                aria-label={`${t.detail.copy} ${val}`}
                className={`inline-flex shrink-0 items-center gap-1 rounded-md border px-2 py-1 text-[11px] font-medium transition-colors ${
                  isCopied
                    ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'
                    : 'border-slate-200 bg-white text-slate-500 hover:border-orange-500/50 hover:text-orange-600 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400 dark:hover:border-orange-500/50 dark:hover:text-orange-400'
                }`}
              >
                {isCopied ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
                <span className="hidden sm:inline">{isCopied ? t.detail.copied : t.detail.copy}</span>
              </button>
            </div>
          );
        })}
      </div>
    </section>
  );
}
