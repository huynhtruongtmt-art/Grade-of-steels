import { Calculator, Database, Flame, HelpCircle, Moon, Sun } from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';
import { useTheme } from '../../context/ThemeContext';

export type ActiveTab = 'database' | 'simulator';

interface TopbarProps {
  activeTab: ActiveTab;
  onTabChange: (tab: ActiveTab) => void;
  onOpenTools: () => void;
  onOpenGuide: () => void;
}

export function Topbar({ activeTab, onTabChange, onOpenTools, onOpenGuide }: TopbarProps) {
  const { lang, setLang, t } = useLanguage();
  const { theme, toggleTheme } = useTheme();

  return (
    <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/90 backdrop-blur-md print:hidden dark:border-slate-800/90 dark:bg-slate-950/90">
      <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
        {/* Brand */}
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-orange-500/30 bg-orange-500/10 text-orange-500 shadow-[0_0_18px_rgba(249,115,22,0.18)]">
            <Flame className="h-5 w-5" />
          </div>
          <div className="leading-tight">
            <div className="flex items-center gap-2">
              <h1 className="text-sm font-semibold tracking-tight text-slate-900 sm:text-base dark:text-slate-100">
                {t.app.title}
              </h1>
              <span className="hidden rounded border border-orange-500/30 bg-orange-500/10 px-1.5 py-0.5 font-mono text-[10px] font-medium tracking-wider text-orange-600 sm:inline-block dark:text-orange-400">
                v2.0
              </span>
            </div>
            <p className="hidden text-xs text-slate-500 md:block dark:text-slate-400">
              {t.app.subtitle}
            </p>
          </div>
        </div>

        {/* Navigation Tabs */}
        <nav
          aria-label="Primary navigation"
          className="order-3 flex w-full items-center gap-1 rounded-lg border border-slate-200 bg-slate-100/80 p-1 sm:order-2 sm:w-auto dark:border-slate-800 dark:bg-slate-900/90"
        >
          <button
            type="button"
            onClick={() => onTabChange('database')}
            className={`flex flex-1 items-center justify-center gap-2 rounded-md px-3 py-1.5 text-xs font-medium transition-all sm:flex-initial sm:text-sm ${
              activeTab === 'database'
                ? 'bg-white text-slate-950 shadow-sm ring-1 ring-slate-200 dark:bg-slate-800 dark:text-white dark:ring-slate-700'
                : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
            }`}
          >
            <Database className="h-3.5 w-3.5 text-orange-500" />
            <span>{t.nav.database}</span>
          </button>

          <button
            type="button"
            onClick={() => onTabChange('simulator')}
            className={`flex flex-1 items-center justify-center gap-2 rounded-md px-3 py-1.5 text-xs font-medium transition-all sm:flex-initial sm:text-sm ${
              activeTab === 'simulator'
                ? 'bg-white text-slate-950 shadow-sm ring-1 ring-slate-200 dark:bg-slate-800 dark:text-white dark:ring-slate-700'
                : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
            }`}
          >
            <Flame
              className={`h-3.5 w-3.5 ${
                activeTab === 'simulator' ? 'text-orange-500' : 'opacity-75'
              }`}
            />
            <span>{t.nav.simulator}</span>
            <span
              className={`rounded border px-1.5 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wide ${
                activeTab === 'simulator'
                  ? 'border-orange-500/40 bg-orange-500/10 text-orange-600 dark:text-orange-400'
                  : 'border-emerald-500/35 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400'
              }`}
            >
              CCT
            </span>
          </button>
        </nav>

        {/* Controls: Tools, VI | EN & Theme Toggle */}
        <div className="order-2 flex items-center gap-2 sm:order-3">
          {/* Quick Engineering Tools Trigger */}
          <button
            type="button"
            onClick={onOpenTools}
            className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-orange-500/35 bg-orange-500/10 px-2.5 text-xs font-semibold text-orange-600 transition-colors hover:border-orange-500 hover:bg-orange-500 hover:text-white dark:text-orange-400 dark:hover:bg-orange-500 dark:hover:text-white"
          >
            <Calculator className="h-3.5 w-3.5" />
            <span className="hidden xs:inline sm:inline">{t.nav.tools}</span>
          </button>

          {/* Welcome & Quick Guide Trigger */}
          <button
            type="button"
            onClick={onOpenGuide}
            title={t.nav.guide}
            aria-label={t.nav.guide}
            className="inline-flex h-8 w-8 items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-white text-xs font-semibold text-slate-600 transition-colors hover:border-orange-500/50 hover:text-orange-500 lg:w-auto lg:px-2.5 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 dark:hover:border-orange-500/50 dark:hover:text-orange-400"
          >
            <HelpCircle className="h-4 w-4 shrink-0" />
            <span className="hidden lg:inline">{t.nav.guide}</span>
          </button>

          {/* Language Switcher */}
          <div
            role="group"
            aria-label="Language switcher"
            className="flex items-center rounded-lg border border-slate-200 bg-slate-100 p-0.5 font-mono text-xs dark:border-slate-800 dark:bg-slate-900"
          >
            <button
              type="button"
              onClick={() => setLang('vi')}
              aria-pressed={lang === 'vi'}
              className={`rounded-md px-2.5 py-1 font-semibold transition-colors ${
                lang === 'vi'
                  ? 'bg-orange-500 text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
              }`}
            >
              VI
            </button>
            <span className="px-0.5 text-slate-300 dark:text-slate-700">|</span>
            <button
              type="button"
              onClick={() => setLang('en')}
              aria-pressed={lang === 'en'}
              className={`rounded-md px-2.5 py-1 font-semibold transition-colors ${
                lang === 'en'
                  ? 'bg-orange-500 text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
              }`}
            >
              EN
            </button>
          </div>

          {/* Theme Toggle */}
          <button
            type="button"
            onClick={toggleTheme}
            title={theme === 'dark' ? t.theme.switchToLight : t.theme.switchToDark}
            aria-label={theme === 'dark' ? t.theme.switchToLight : t.theme.switchToDark}
            className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 transition-colors hover:border-orange-500/50 hover:text-orange-500 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 dark:hover:border-orange-500/50 dark:hover:text-orange-400"
          >
            {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>
        </div>
      </div>
    </header>
  );
}
