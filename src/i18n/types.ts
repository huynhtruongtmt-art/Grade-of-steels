import type { HeatTreatmentProcessType, SteelCategory } from '../types/steel';

export interface Translations {
  app: {
    title: string;
    subtitle: string;
    phase1Badge: string;
    phase2Badge: string;
  };
  nav: {
    database: string;
    simulator: string;
  };
  theme: {
    switchToLight: string;
    switchToDark: string;
  };
  search: {
    placeholder: string;
    clear: string;
    resultsCount: string;
    noResultsTitle: string;
    noResultsHint: string;
    resetFilters: string;
    allCategories: string;
  };
  categories: Record<SteelCategory, string>;
  list: {
    carbonLabel: string;
    compareAdd: string;
    compareAdded: string;
    compareLimitTooltip: string;
  };
  detail: {
    standardsTitle: string;
    standardsSubtitle: string;
    copy: string;
    copied: string;
    compositionTitle: string;
    compositionSubtitle: string;
    compositionBalance: string;
    criticalTempsTitle: string;
    criticalTempsSubtitle: string;
    criticalDesc: {
      ac1: string;
      ac3: string;
      acm: string;
      ms: string;
      mf: string;
      austeniticNA: string;
    };
    mechanicalTitle: string;
    mechanicalSubtitle: string;
    mechFields: {
      tensile: string;
      yield: string;
      elongation: string;
      annealedHardness: string;
      quenchedHardness: string;
    };
    heatTreatmentTitle: string;
    heatTreatmentSubtitle: string;
    temperature: string;
    coolingMedium: string;
    targetHardness: string;
    processes: Record<HeatTreatmentProcessType, string>;
    applicationsTitle: string;
    technicalNotesTitle: string;
    sourceRefTitle: string;
    sourceRefSubtitle: string;
    sourcePages: string;
    sourceMappedGrade: string;
  };
  compare: {
    dockTitle: string;
    dockHint: string;
    compareNow: string;
    clearAll: string;
    modalTitle: string;
    modalSubtitle: string;
    close: string;
    remove: string;
    parameterHeader: string;
    swipeHint: string;
    rows: {
      category: string;
      aisi: string;
      din: string;
      tcvn: string;
      gost: string;
      carbon: string;
      keyAlloys: string;
      ac1: string;
      ac3: string;
      ms: string;
      mf: string;
      quenchingTemp: string;
      coolingMedium: string;
      temperedHardness: string;
      tensileStrength: string;
      applications: string;
    };
    notApplicable: string;
  };
  simulator: {
    badge: string;
    title: string;
    description: string;
    featuresTitle: string;
    features: {
      title: string;
      desc: string;
    }[];
    backToDatabase: string;
  };
}
