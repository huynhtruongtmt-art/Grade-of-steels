import { useCallback, useState } from 'react';
import { SteelDatabaseView } from './components/database/SteelDatabaseView';
import { Topbar, type ActiveTab } from './components/layout/Topbar';
import { SimulatorPlaceholder } from './components/simulator/SimulatorPlaceholder';
import { ToolsModal, type ToolsTab } from './components/tools/ToolsModal';
import { LanguageProvider } from './context/LanguageContext';
import { ThemeProvider } from './context/ThemeContext';
import rawSteels from './data/steels.json';
import type { SteelGrade } from './types/steel';
import type { AppliedHeatingPlan } from './utils/heatingCalculator';

const ALL_STEELS = rawSteels as SteelGrade[];

function AppShell() {
  const [activeTab, setActiveTab] = useState<ActiveTab>('database');
  const [activeSteelId, setActiveSteelId] = useState<string | null>(ALL_STEELS[0]?.id ?? null);
  const [toolsOpen, setToolsOpen] = useState(false);
  const [toolsTab, setToolsTab] = useState<ToolsTab>('hardness');
  const [heatingSteelId, setHeatingSteelId] = useState<string | null>(null);
  const [appliedHeatingPlans, setAppliedHeatingPlans] = useState<
    Record<string, AppliedHeatingPlan>
  >({});
  const [previewSheetRequest, setPreviewSheetRequest] = useState<{
    steelId: string;
    nonce: number;
  } | null>(null);

  const handleOpenToolsFromTopbar = useCallback(() => {
    setHeatingSteelId(activeSteelId);
    setToolsOpen(true);
  }, [activeSteelId]);

  const handleOpenHeatingCalc = useCallback((steelId: string) => {
    setHeatingSteelId(steelId);
    setToolsTab('heating');
    setToolsOpen(true);
  }, []);

  const handleApplyHeatingPlan = useCallback((plan: AppliedHeatingPlan) => {
    setAppliedHeatingPlans((prev) => ({
      ...prev,
      [plan.steelId]: plan,
    }));
  }, []);

  const handleApplyAndPreviewA4 = useCallback((plan: AppliedHeatingPlan) => {
    setAppliedHeatingPlans((prev) => ({
      ...prev,
      [plan.steelId]: plan,
    }));
    setToolsOpen(false);
    setActiveTab('database');
    setActiveSteelId(plan.steelId);
    setPreviewSheetRequest({ steelId: plan.steelId, nonce: Date.now() });
  }, []);

  const handleClearHeatingPlan = useCallback((steelId: string) => {
    setAppliedHeatingPlans((prev) => {
      if (!(steelId in prev)) return prev;
      const next = { ...prev };
      delete next[steelId];
      return next;
    });
  }, []);

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 transition-colors dark:bg-slate-950 dark:text-slate-100">
      <Topbar
        activeTab={activeTab}
        onTabChange={setActiveTab}
        onOpenTools={handleOpenToolsFromTopbar}
      />

      {activeTab === 'database' ? (
        <SteelDatabaseView
          steels={ALL_STEELS}
          onActiveSteelChange={setActiveSteelId}
          onOpenHeatingCalc={handleOpenHeatingCalc}
          appliedHeatingPlans={appliedHeatingPlans}
          onClearHeatingPlan={handleClearHeatingPlan}
          previewSheetRequest={previewSheetRequest}
        />
      ) : (
        <SimulatorPlaceholder onBackToDatabase={() => setActiveTab('database')} />
      )}

      <ToolsModal
        isOpen={toolsOpen}
        activeTab={toolsTab}
        onTabChange={setToolsTab}
        onClose={() => setToolsOpen(false)}
        steels={ALL_STEELS}
        activeSteelId={heatingSteelId ?? activeSteelId}
        appliedHeatingPlans={appliedHeatingPlans}
        onApplyHeatingPlan={handleApplyHeatingPlan}
        onApplyAndPreviewA4={handleApplyAndPreviewA4}
      />
    </div>
  );
}

export function App() {
  return (
    <ThemeProvider>
      <LanguageProvider>
        <AppShell />
      </LanguageProvider>
    </ThemeProvider>
  );
}

export default App;
