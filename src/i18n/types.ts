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
    tools: string;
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
    copyLink: string;
    linkCopied: string;
    calcHeatingTime: string;
    exportPdf: string;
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
  tools: {
    modalTitle: string;
    modalSubtitle: string;
    tabHardness: string;
    tabHeating: string;
    hardness: {
      subtitle: string;
      presetsLabel: string;
      hrcLabel: string;
      hbLabel: string;
      hvLabel: string;
      rmLabel: string;
      outOfRangeWarning: string;
      scaleUnavailable: string;
      disclaimer: string;
    };
    heating: {
      subtitle: string;
      steelLabel: string;
      steelClassLabel: string;
      classes: {
        carbon_low_alloy: string;
        high_alloy_tool: string;
        high_speed: string;
      };
      shapeLabel: string;
      shapeRound: string;
      shapeFlat: string;
      thicknessLabelRound: string;
      thicknessLabelFlat: string;
      furnaceLabel: string;
      furnaces: {
        box: string;
        salt: string;
        vacuum: string;
      };
      targetTempLabel: string;
      targetTempSolutionLabel: string;
      targetTempReferenceLabel: string;
      heatingTimeLabel: string;
      soakingTimeLabel: string;
      soakingNote: string;
      soakingNoteSkd11: string;
      totalTimeLabel: string;
      totalTimeSubnote: string;
      rateLabel: string;
      minutesUnit: string;
      preheatTitleSingle: string;
      preheatDescSingle: string;
      preheatTitleDouble: string;
      preheatDescDouble: string;
      preheatReasons: {
        high_alloy: string;
        thick_section: string;
        both: string;
        hss: string;
      };
      decarbTitle: string;
      decarbDesc: string;
      hssSoakNote: string;
      lowCarbonInfo: string;
      austeniticInfo: string;
      applyToSheet: string;
      appliedFeedback: string;
      applyAndPreviewA4: string;
      disclaimer: string;
    };
  };
  cycleChart: {
    title: string;
    subtitle: string;
    yAxisTemp: string;
    xAxisTime: string;
    roomTemp: string;
    modes: {
      quench_temper: string;
      carburizing_quench: string;
      normalizing: string;
      annealing: string;
      solution_annealing: string;
    };
    stages: {
      preheat: string;
      preheat1: string;
      preheat2: string;
      austenitize: string;
      carburize: string;
      soak: string;
      temper: string;
      lowTemper: string;
      highTemper: string;
      mediumTemper: string;
      orAltPrefix: string;
      doubleTemper: string;
      tripleTemper: string;
      solution: string;
    };
    cooling: {
      water: string;
      oil: string;
      air: string;
      furnace: string;
      rapidWater: string;
      salt: string;
    };
    sensitizationBand: string;
  };
  processSheet: {
    documentTitle: string;
    documentCode: string;
    generatedDate: string;
    steelGradeLabel: string;
    categoryLabel: string;
    standardsLabel: string;
    compositionSection: string;
    criticalAndMechSection: string;
    cycleSection: string;
    processTableSection: string;
    notesAndSourceSection: string;
    colProcess: string;
    colTemp: string;
    colCooling: string;
    colHardness: string;
    appliedPlanTitle: string;
    appliedPlanBadgePrefix: string;
    removeAppliedPlan: string;
    colPartSize: string;
    colFurnace: string;
    colHeatingTime: string;
    colSoakingTime: string;
    colTotalTime: string;
    colTotalTimeSubnote: string;
    preheatNoteLabel: string;
    preheatSingleShort: string;
    preheatDoubleShort: string;
    decarbNoteLabel: string;
    decarbShort: string;
    qcLabel: string;
    qcText: string;
    signPrepared: string;
    signChecked: string;
    signApproved: string;
    signHint: string;
  };
}
