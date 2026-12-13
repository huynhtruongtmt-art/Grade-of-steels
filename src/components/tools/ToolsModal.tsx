import { Calculator, Flame, Gauge, X } from 'lucide-react';
import { useEffect } from 'react';
import { useLanguage } from '../../context/LanguageContext';
import type { SteelGrade } from '../../types/steel';
import type { AppliedHeatingPlan } from '../../utils/heatingCalculator';
import { HardnessConverterTab } from './HardnessConverterTab';
import { HeatingCalculatorTab } from './HeatingCalculatorTab';

export type ToolsTab = 'hardness' | 'heating';

interface ToolsModalProps {
  isOpen: boolean;
  activeTab: ToolsTab;
  onTabChange: (tab: ToolsTab) => void;
  onClose: () => void;
  steels: SteelGrade[];
  activeSteelId?: string | null;
  appliedHeatingPlans: Record<string, AppliedHeatingPlan>;
  onApplyHeatingPlan: (plan: AppliedHeatingPlan) => void;
  onApplyAndPreviewA4: (plan: AppliedHeatingPlan) => void;
}

export function ToolsModal({
  isOpen,
  activeTab,
  onTabChange,
  onClose,
  steels,
  activeSteelId,
  appliedHeatingPlans,
  onApplyHeatingPlan,
  onApplyAndPreviewA4,
}: ToolsModalProps) {
  const { t } = useLanguage();

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="tools-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-xs print:hidden"
      onClick={onClose}
    >
      <div
        className="flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl dark:border-slate-800 dark:bg-slate-900"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div className="flex items-start justify-between gap-4 border-b border-slate-200 px-5 py-4 dark:border-slate-800">
          <div>
            <h2
              id="tools-modal-title"
              className="flex items-center gap-2 text-base font-semibold text-slate-950 dark:text-white"
            >
              <Calculator className="h-4 w-4 text-orange-500" />
              {t.tools.modalTitle}
            </h2>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              {activeTab === 'hardness'
                ? t.tools.modalSubtitleHardness
                : t.tools.modalSubtitleHeating}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.compare.close}
            className="rounded-lg border border-slate-200 p-1.5 text-slate-500 transition-colors hover:border-slate-300 hover:text-slate-900 dark:border-slate-700 dark:text-slate-400 dark:hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Sub-Tabs */}
        <div className="border-b border-slate-200 bg-slate-50/80 px-5 py-2.5 dark:border-slate-800 dark:bg-slate-950/60">
          <div className="grid grid-cols-2 gap-1.5 rounded-lg border border-slate-200 bg-white p-1 dark:border-slate-800 dark:bg-slate-900">
            <button
              type="button"
              onClick={() => onTabChange('hardness')}
              className={`flex items-center justify-center gap-2 rounded-md px-3 py-1.5 text-xs font-semibold transition-all ${
                activeTab === 'hardness'
                  ? 'bg-orange-500 text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
              }`}
            >
              <Gauge className="h-3.5 w-3.5" />
              <span>{t.tools.tabHardness}</span>
            </button>

            <button
              type="button"
              onClick={() => onTabChange('heating')}
              className={`flex items-center justify-center gap-2 rounded-md px-3 py-1.5 text-xs font-semibold transition-all ${
                activeTab === 'heating'
                  ? 'bg-orange-500 text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
              }`}
            >
              <Flame className="h-3.5 w-3.5" />
              <span>{t.tools.tabHeating}</span>
            </button>
          </div>
        </div>

        {/* Active Calculator Content */}
        <div className="overflow-y-auto px-5 py-4">
          {activeTab === 'hardness' ? (
            <HardnessConverterTab />
          ) : (
            <HeatingCalculatorTab
              steels={steels}
              initialSteelId={activeSteelId}
              appliedHeatingPlans={appliedHeatingPlans}
              onApplyHeatingPlan={onApplyHeatingPlan}
              onApplyAndPreviewA4={onApplyAndPreviewA4}
            />
          )}
        </div>
      </div>
    </div>
  );
}
