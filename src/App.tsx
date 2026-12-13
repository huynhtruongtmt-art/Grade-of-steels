import { useState } from 'react';
import { SteelDatabaseView } from './components/database/SteelDatabaseView';
import { Topbar, type ActiveTab } from './components/layout/Topbar';
import { SimulatorPlaceholder } from './components/simulator/SimulatorPlaceholder';
import { LanguageProvider } from './context/LanguageContext';
import { ThemeProvider } from './context/ThemeContext';

function AppShell() {
  const [activeTab, setActiveTab] = useState<ActiveTab>('database');

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 transition-colors dark:bg-slate-950 dark:text-slate-100">
      <Topbar activeTab={activeTab} onTabChange={setActiveTab} />
      {activeTab === 'database' ? (
        <SteelDatabaseView />
      ) : (
        <SimulatorPlaceholder onBackToDatabase={() => setActiveTab('database')} />
      )}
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
