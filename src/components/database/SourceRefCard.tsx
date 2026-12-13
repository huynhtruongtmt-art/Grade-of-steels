import { BookOpen, Bookmark } from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';
import type { SourceReference } from '../../types/steel';

interface SourceRefCardProps {
  sources: SourceReference[];
}

export function SourceRefCard({ sources }: SourceRefCardProps) {
  const { t, localize } = useLanguage();

  return (
    <section className="rounded-xl border border-slate-200/90 bg-white p-4 sm:p-5 dark:border-slate-800/90 dark:bg-slate-900/70">
      <div className="mb-3.5">
        <h3 className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-slate-100">
          <BookOpen className="h-4 w-4 text-orange-500" />
          {t.detail.sourceRefTitle}
        </h3>
        <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
          {t.detail.sourceRefSubtitle}
        </p>
      </div>

      <div className="space-y-2.5">
        {sources.map((src, idx) => (
          <div
            key={`${src.bookTitle}-${idx}`}
            className="rounded-lg border border-slate-200/80 bg-slate-50/75 p-3.5 dark:border-slate-800 dark:bg-slate-950/75"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs font-semibold text-slate-900 dark:text-slate-100">
                <Bookmark className="h-3.5 w-3.5 shrink-0 text-orange-500" />
                <span>{src.bookTitle}</span>
              </div>

              <div className="flex flex-wrap items-center gap-1.5 font-mono text-[11px]">
                {src.mappedAisiGrade && (
                  <span className="rounded border border-orange-500/30 bg-orange-500/10 px-2 py-0.5 text-orange-600 dark:text-orange-400">
                    {t.detail.sourceMappedGrade}: {src.mappedAisiGrade}
                  </span>
                )}
                {src.pages && (
                  <span className="rounded border border-slate-200 bg-white px-2 py-0.5 text-slate-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300">
                    {t.detail.sourcePages}: {src.pages}
                  </span>
                )}
              </div>
            </div>

            <p className="mt-2 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
              {localize(src.note)}
            </p>
          </div>
        ))}
      </div>
    </section>
  );
}
