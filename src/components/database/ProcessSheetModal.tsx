import { Flame, Printer, X } from 'lucide-react';
import { useEffect } from 'react';
import { useLanguage } from '../../context/LanguageContext';
import type { SteelGrade } from '../../types/steel';
import type { CycleMode } from '../../utils/cycleChartBuilder';
import { formatPartDimensionShort, type AppliedHeatingPlan } from '../../utils/heatingCalculator';
import { ProcessSheetPrintView } from './ProcessSheetPrintView';

interface ProcessSheetModalProps {
  steel: SteelGrade;
  cycleMode: CycleMode;
  appliedHeatingPlan?: AppliedHeatingPlan | null;
  onClearHeatingPlan?: () => void;
  isOpen: boolean;
  onClose: () => void;
}

export function ProcessSheetModal({
  steel,
  cycleMode,
  appliedHeatingPlan,
  onClearHeatingPlan,
  isOpen,
  onClose,
}: ProcessSheetModalProps) {
  const { lang, t } = useLanguage();

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handlePrintNow = () => {
    window.print();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="process-sheet-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-3 backdrop-blur-xs sm:p-5 print:hidden"
      onClick={onClose}
    >
      <div
        className="flex max-h-[92vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-slate-100 shadow-2xl dark:border-slate-800 dark:bg-slate-900"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Action Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-white px-5 py-3.5 dark:border-slate-800 dark:bg-slate-950">
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h2
                id="process-sheet-modal-title"
                className="flex items-center gap-2 text-sm font-semibold text-slate-950 sm:text-base dark:text-white"
              >
                <Printer className="h-4 w-4 text-orange-500" />
                <span>
                  {lang === 'vi'
                    ? `Xem trước Phiếu công nghệ A4 — ${steel.primaryName}`
                    : `A4 Process Sheet Preview — ${steel.primaryName}`}
                </span>
              </h2>

              {appliedHeatingPlan && (
                <div className="inline-flex items-center gap-1.5 rounded-full border border-orange-500/40 bg-orange-500/10 py-0.5 pr-1.5 pl-2.5 text-[11px] font-medium text-orange-700 dark:text-orange-300">
                  <Flame className="h-3 w-3 shrink-0 text-orange-500" />
                  <span>
                    {t.processSheet.appliedPlanBadgePrefix} (
                    <span className="font-mono font-semibold">
                      {formatPartDimensionShort(
                        appliedHeatingPlan.geometry,
                        appliedHeatingPlan.dimensionMm
                      )}
                    </span>
                    )
                  </span>
                  {onClearHeatingPlan && (
                    <button
                      type="button"
                      onClick={onClearHeatingPlan}
                      className="ml-1 rounded-full border border-orange-500/40 bg-white/90 px-2 py-0.5 text-[10px] font-semibold text-orange-700 transition-colors hover:bg-orange-500 hover:text-white dark:bg-slate-900 dark:text-orange-300 dark:hover:bg-orange-500 dark:hover:text-white"
                    >
                      {t.processSheet.removeAppliedPlan}
                    </button>
                  )}
                </div>
              )}
            </div>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              {lang === 'vi'
                ? 'Khổ A4 dọc (Portrait) • Chọn "Lưu dưới dạng PDF / Save as PDF" trong hộp thoại in'
                : 'A4 Portrait • Select "Save as PDF" in your browser print dialog'}
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handlePrintNow}
              className="inline-flex items-center gap-1.5 rounded-lg bg-orange-500 px-3.5 py-2 text-xs font-semibold text-white shadow-sm transition-colors hover:bg-orange-600"
            >
              <Printer className="h-3.5 w-3.5" />
              <span>{lang === 'vi' ? 'In / Lưu PDF (A4)' : 'Print / Save PDF (A4)'}</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label={t.compare.close}
              className="rounded-lg border border-slate-200 p-2 text-slate-500 transition-colors hover:border-slate-300 hover:text-slate-900 dark:border-slate-700 dark:text-slate-400 dark:hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Scrollable A4 Paper Preview Area */}
        <div className="overflow-y-auto bg-slate-200/80 p-4 sm:p-6 dark:bg-slate-950/80">
          <ProcessSheetPrintView
            steel={steel}
            cycleMode={cycleMode}
            appliedHeatingPlan={appliedHeatingPlan}
            previewMode
          />
        </div>
      </div>
    </div>
  );
}
