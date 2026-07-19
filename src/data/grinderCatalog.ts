export interface GrinderCatalogItem {
  id: string;
  brand: string;
  model: string;
  aliases: string[];
  driveType: 'manual' | 'electric';
  tier: 'entry' | 'mid' | 'upper_mid' | 'premium' | 'endgame';
  supportedUses: string[];
  burr: {
    geometry: 'conical' | 'flat';
    material: string;
    sizeMm: number | null;
  };
  adjustmentType: string;
  settingSchema: {
    grindInput: 'clicks' | 'numeric_dial' | 'stepless_dial' | 'macro_micro' | 'named_steps';
    doseControl: 'manual' | 'timer_seconds' | 'weight_grams' | 'none';
    supportsZeroPoint: boolean;
    supportsRpm: boolean;
    supportsGear: boolean;
    example: string;
  };
  capacityG: number | null;
  singleDose: boolean;
  catalogStatus: string;
  verificationStatus: string;
  notes: string[];
}

export const ELECTRIC_GRINDERS: GrinderCatalogItem[] = [
  {
    id: "electric-wilfa-svart-aroma",
    brand: "Wilfa",
    model: "Svart Aroma",
    aliases: ["Wilfa Svart", "Aroma", "CGWS-130B"],
    driveType: "electric",
    tier: "entry",
    supportedUses: ["filter", "immersion"],
    burr: { geometry: "conical", material: "stainless_steel", sizeMm: null },
    adjustmentType: "stepped",
    settingSchema: {
      grindInput: "named_steps",
      doseControl: "timer_seconds",
      supportsZeroPoint: false,
      supportsRpm: false,
      supportsGear: false,
      example: "AeroPress · 8 seconds"
    },
    capacityG: null,
    singleDose: false,
    catalogStatus: "current",
    verificationStatus: "official_specs_partial",
    notes: ["Filter-oriented electric grinder with timer."]
  },

  {
    id: "electric-breville-smart-grinder-pro",
    brand: "Breville",
    model: "Smart Grinder Pro",
    aliases: ["Sage Smart Grinder Pro", "BCG820"],
    driveType: "electric",
    tier: "entry",
    supportedUses: ["espresso", "filter", "immersion", "all_round"],
    burr: { geometry: "conical", material: "stainless_steel", sizeMm: null },
    adjustmentType: "stepped",
    settingSchema: {
      grindInput: "numeric_dial",
      doseControl: "timer_seconds",
      supportsZeroPoint: false,
      supportsRpm: false,
      supportsGear: false,
      example: "Setting 18 · 12.4 seconds"
    },
    capacityG: null,
    singleDose: false,
    catalogStatus: "current",
    verificationStatus: "official_specs_partial",
    notes: ["Programmable timed dosing and broad grind range."]
  },

  {
    id: "electric-baratza-encore",
    brand: "Baratza",
    model: "Encore",
    aliases: ["Baratza Encore 485"],
    driveType: "electric",
    tier: "entry",
    supportedUses: ["filter", "immersion"],
    burr: { geometry: "conical", material: "stainless_steel", sizeMm: 40 },
    adjustmentType: "stepped",
    settingSchema: {
      grindInput: "numeric_dial",
      doseControl: "manual",
      supportsZeroPoint: false,
      supportsRpm: false,
      supportsGear: false,
      example: "Setting 15"
    },
    capacityG: null,
    singleDose: false,
    catalogStatus: "current",
    verificationStatus: "official_verified",
    notes: ["Entry-level filter-focused Baratza grinder."]
  },

  {
    id: "electric-baratza-encore-esp",
    brand: "Baratza",
    model: "Encore ESP",
    aliases: ["Encore ESP", "Baratza ESP"],
    driveType: "electric",
    tier: "entry",
    supportedUses: ["espresso", "filter", "immersion", "all_round"],
    burr: { geometry: "conical", material: "stainless_steel", sizeMm: 40 },
    adjustmentType: "stepped",
    settingSchema: {
      grindInput: "numeric_dial",
      doseControl: "manual",
      supportsZeroPoint: false,
      supportsRpm: false,
      supportsGear: false,
      example: "Setting 18"
    },
    capacityG: null,
    singleDose: false,
    catalogStatus: "current",
    verificationStatus: "official_verified",
    notes: ["Dual-range adjustment covering espresso and filter."]
  },

  {
    id: "electric-fellow-opus-2",
    brand: "Fellow",
    model: "Opus 2",
    aliases: ["Opus 2 Conical Burr Grinder", "Fellow Opus"],
    driveType: "electric",
    tier: "mid",
    supportedUses: ["espresso", "filter", "immersion", "all_round"],
    burr: { geometry: "conical", material: "stainless_steel", sizeMm: 48 },
    adjustmentType: "external_stepless",
    settingSchema: {
      grindInput: "stepless_dial",
      doseControl: "manual",
      supportsZeroPoint: false,
      supportsRpm: false,
      supportsGear: false,
      example: "Dial 3.5"
    },
    capacityG: null,
    singleDose: true,
    catalogStatus: "current",
    verificationStatus: "official_verified",
    notes: ["Current all-purpose Fellow conical grinder."]
  },

  {
    id: "electric-gaggia-md15",
    brand: "Gaggia",
    model: "MD15",
    aliases: ["Gaggia Grinder MD15"],
    driveType: "electric",
    tier: "entry",
    supportedUses: ["espresso", "filter", "all_round"],
    burr: { geometry: "conical", material: "stainless_steel", sizeMm: null },
    adjustmentType: "stepped",
    settingSchema: {
      grindInput: "numeric_dial",
      doseControl: "timer_seconds",
      supportsZeroPoint: false,
      supportsRpm: false,
      supportsGear: false,
      example: "Setting 5 · 9 seconds"
    },
    capacityG: 300,
    singleDose: false,
    catalogStatus: "current",
    verificationStatus: "official_verified",
    notes: [
      "15 grind settings.",
      "Designed especially for pressurized espresso baskets."
    ]
  },

  {
    id: "electric-baratza-virtuoso-plus",
    brand: "Baratza",
    model: "Virtuoso+",
    aliases: ["Virtuoso Plus", "Baratza Virtuoso"],
    driveType: "electric",
    tier: "mid",
    supportedUses: ["filter", "immersion", "all_round"],
    burr: { geometry: "conical", material: "stainless_steel", sizeMm: 40 },
    adjustmentType: "stepped",
    settingSchema: {
      grindInput: "numeric_dial",
      doseControl: "timer_seconds",
      supportsZeroPoint: false,
      supportsRpm: false,
      supportsGear: false,
      example: "Setting 12 · 14 seconds"
    },
    capacityG: null,
    singleDose: false,
    catalogStatus: "current",
    verificationStatus: "official_verified",
    notes: ["Digital timer and filter-focused grind range."]
  },

  {
    id: "electric-fellow-ode-gen-2",
    brand: "Fellow",
    model: "Ode Brew Grinder Gen 2",
    aliases: ["Ode Gen 2", "Fellow Ode 2"],
    driveType: "electric",
    tier: "upper_mid",
    supportedUses: ["filter", "immersion"],
    burr: { geometry: "flat", material: "stainless_steel", sizeMm: 64 },
    adjustmentType: "stepped",
    settingSchema: {
      grindInput: "numeric_dial",
      doseControl: "manual",
      supportsZeroPoint: false,
      supportsRpm: false,
      supportsGear: false,
      example: "Setting 4.1"
    },
    capacityG: 100,
    singleDose: true,
    catalogStatus: "current",
    verificationStatus: "official_verified",
    notes: [
      "Not designed for espresso.",
      "Allow Gen 2 or SSP burr set as an optional burr configuration."
    ]
  },

  {
    id: "electric-wilfa-uniform-evo",
    brand: "Wilfa",
    model: "Uniform Evo",
    aliases: ["Wilfa Uniform", "Uniform Evo Solo"],
    driveType: "electric",
    tier: "upper_mid",
    supportedUses: ["espresso", "filter", "immersion", "all_round"],
    burr: { geometry: "flat", material: "stainless_steel", sizeMm: 58 },
    adjustmentType: "stepped",
    settingSchema: {
      grindInput: "numeric_dial",
      doseControl: "manual",
      supportsZeroPoint: false,
      supportsRpm: false,
      supportsGear: false,
      example: "Setting 22"
    },
    capacityG: null,
    singleDose: true,
    catalogStatus: "current",
    verificationStatus: "official_specs_partial",
    notes: ["Current evolution of Wilfa's flat-burr Uniform line."]
  },

  {
    id: "electric-gaggia-mdf55",
    brand: "Gaggia",
    model: "MDF55",
    aliases: ["MDF 55", "Gaggia MDF 55"],
    driveType: "electric",
    tier: "upper_mid",
    supportedUses: ["espresso"],
    burr: { geometry: "flat", material: "stainless_steel", sizeMm: 55 },
    adjustmentType: "external_stepless",
    settingSchema: {
      grindInput: "stepless_dial",
      doseControl: "timer_seconds",
      supportsZeroPoint: true,
      supportsRpm: false,
      supportsGear: false,
      example: "Dial 1.8 · 7.6 seconds"
    },
    capacityG: null,
    singleDose: false,
    catalogStatus: "current",
    verificationStatus: "official_specs_partial",
    notes: ["Stepless micrometric adjustment and aluminum body."]
  },

  {
    id: "electric-eureka-mignon-manuale",
    brand: "Eureka",
    model: "Mignon Manuale",
    aliases: ["Eureka Manuale", "Mignon Manual"],
    driveType: "electric",
    tier: "mid",
    supportedUses: ["espresso"],
    burr: { geometry: "flat", material: "hardened_steel", sizeMm: 50 },
    adjustmentType: "external_stepless",
    settingSchema: {
      grindInput: "stepless_dial",
      doseControl: "manual",
      supportsZeroPoint: true,
      supportsRpm: false,
      supportsGear: false,
      example: "Dial 1.4"
    },
    capacityG: null,
    singleDose: false,
    catalogStatus: "current",
    verificationStatus: "official_specs_partial",
    notes: ["Entry model in the Eureka Mignon espresso range."]
  },

  {
    id: "electric-eureka-mignon-silenzio-55",
    brand: "Eureka",
    model: "Mignon Silenzio 55",
    aliases: ["Silenzio 55", "Eureka Silenzio"],
    driveType: "electric",
    tier: "upper_mid",
    supportedUses: ["espresso"],
    burr: { geometry: "flat", material: "hardened_steel", sizeMm: 55 },
    adjustmentType: "external_stepless",
    settingSchema: {
      grindInput: "stepless_dial",
      doseControl: "timer_seconds",
      supportsZeroPoint: true,
      supportsRpm: false,
      supportsGear: false,
      example: "Dial 1.5 · 8.2 seconds"
    },
    capacityG: null,
    singleDose: false,
    catalogStatus: "current",
    verificationStatus: "official_specs_partial",
    notes: ["Quiet timed espresso grinder."]
  },

  {
    id: "electric-eureka-mignon-specialita",
    brand: "Eureka",
    model: "Mignon Specialità",
    aliases: ["Mignon Specialita", "Eureka Specialita", "Specialità"],
    driveType: "electric",
    tier: "premium",
    supportedUses: ["espresso"],
    burr: { geometry: "flat", material: "hardened_steel", sizeMm: 55 },
    adjustmentType: "external_stepless",
    settingSchema: {
      grindInput: "stepless_dial",
      doseControl: "timer_seconds",
      supportsZeroPoint: true,
      supportsRpm: false,
      supportsGear: false,
      example: "Dial 1.4 · 7.8 seconds"
    },
    capacityG: null,
    singleDose: false,
    catalogStatus: "current",
    verificationStatus: "official_specs_partial",
    notes: ["Timed touchscreen espresso grinder."]
  },

  {
    id: "electric-eureka-mignon-zero-65-ap",
    brand: "Eureka",
    model: "Mignon Zero 65 All Purpose",
    aliases: ["Mignon Zero", "Zero 65 AP", "Eureka Zero"],
    driveType: "electric",
    tier: "premium",
    supportedUses: ["espresso", "filter", "immersion", "all_round"],
    burr: { geometry: "flat", material: "hardened_steel", sizeMm: 65 },
    adjustmentType: "external_stepless",
    settingSchema: {
      grindInput: "stepless_dial",
      doseControl: "manual",
      supportsZeroPoint: true,
      supportsRpm: false,
      supportsGear: false,
      example: "Dial 2.1"
    },
    capacityG: null,
    singleDose: true,
    catalogStatus: "current",
    verificationStatus: "official_specs_partial",
    notes: ["Single-dose all-purpose member of the Mignon range."]
  },

  {
    id: "electric-eureka-mignon-libra",
    brand: "Eureka",
    model: "Mignon Libra",
    aliases: ["Eureka Libra", "Mignon Libra 55"],
    driveType: "electric",
    tier: "premium",
    supportedUses: ["espresso"],
    burr: { geometry: "flat", material: "hardened_steel", sizeMm: 55 },
    adjustmentType: "external_stepless",
    settingSchema: {
      grindInput: "stepless_dial",
      doseControl: "weight_grams",
      supportsZeroPoint: true,
      supportsRpm: false,
      supportsGear: false,
      example: "Dial 1.5 · 18.0 g"
    },
    capacityG: null,
    singleDose: false,
    catalogStatus: "current",
    verificationStatus: "official_specs_partial",
    notes: ["Grind-by-weight espresso grinder."]
  },

  {
    id: "electric-baratza-sette-270",
    brand: "Baratza",
    model: "Sette 270",
    aliases: ["Sette270", "Baratza Sette"],
    driveType: "electric",
    tier: "upper_mid",
    supportedUses: ["espresso"],
    burr: { geometry: "conical", material: "stainless_steel", sizeMm: 40 },
    adjustmentType: "macro_micro",
    settingSchema: {
      grindInput: "macro_micro",
      doseControl: "timer_seconds",
      supportsZeroPoint: false,
      supportsRpm: false,
      supportsGear: false,
      example: "13E · 8.4 seconds"
    },
    capacityG: null,
    singleDose: false,
    catalogStatus: "current",
    verificationStatus: "official_verified",
    notes: ["Macro and micro espresso adjustment."]
  },

  {
    id: "electric-baratza-vario-w-plus",
    brand: "Baratza",
    model: "Vario W+",
    aliases: ["Vario-W Plus", "Vario W Plus"],
    driveType: "electric",
    tier: "premium",
    supportedUses: ["espresso", "filter", "immersion", "all_round"],
    burr: { geometry: "flat", material: "stainless_steel", sizeMm: 54 },
    adjustmentType: "macro_micro",
    settingSchema: {
      grindInput: "macro_micro",
      doseControl: "weight_grams",
      supportsZeroPoint: false,
      supportsRpm: false,
      supportsGear: false,
      example: "4M · 18.0 g"
    },
    capacityG: null,
    singleDose: false,
    catalogStatus: "current",
    verificationStatus: "official_specs_partial",
    notes: ["Flat-burr grind-by-weight grinder."]
  },

  {
    id: "electric-baratza-forte-ap",
    brand: "Baratza",
    model: "Forté AP",
    aliases: ["Forte AP", "Baratza Forté"],
    driveType: "electric",
    tier: "premium",
    supportedUses: ["espresso", "filter", "immersion", "all_round"],
    burr: { geometry: "flat", material: "ceramic", sizeMm: 54 },
    adjustmentType: "macro_micro",
    settingSchema: {
      grindInput: "macro_micro",
      doseControl: "weight_grams",
      supportsZeroPoint: false,
      supportsRpm: false,
      supportsGear: false,
      example: "3M · 18.0 g"
    },
    capacityG: null,
    singleDose: false,
    catalogStatus: "current",
    verificationStatus: "official_specs_partial",
    notes: ["Commercial-grade all-purpose Baratza grinder."]
  },

  {
    id: "electric-mahlkonig-x54",
    brand: "Mahlkönig",
    model: "X54 Allround Home Grinder",
    aliases: ["Mahlkonig X54", "X54"],
    driveType: "electric",
    tier: "premium",
    supportedUses: ["espresso", "filter", "immersion", "all_round"],
    burr: { geometry: "flat", material: "special_steel", sizeMm: 54 },
    adjustmentType: "external_stepless",
    settingSchema: {
      grindInput: "stepless_dial",
      doseControl: "timer_seconds",
      supportsZeroPoint: true,
      supportsRpm: false,
      supportsGear: false,
      example: "Dial 5.2 · 8.0 seconds"
    },
    capacityG: null,
    singleDose: false,
    catalogStatus: "current",
    verificationStatus: "official_specs_partial",
    notes: ["All-round home grinder from Mahlkönig."]
  },

  {
    id: "electric-mahlkonig-x64-sd",
    brand: "Mahlkönig",
    model: "X64 SD",
    aliases: ["X64 Single Dose", "Mahlkonig X64"],
    driveType: "electric",
    tier: "premium",
    supportedUses: ["espresso", "filter", "immersion", "all_round"],
    burr: { geometry: "flat", material: "special_steel", sizeMm: 64 },
    adjustmentType: "external_stepless",
    settingSchema: {
      grindInput: "stepless_dial",
      doseControl: "manual",
      supportsZeroPoint: true,
      supportsRpm: false,
      supportsGear: false,
      example: "Dial 4.3"
    },
    capacityG: null,
    singleDose: true,
    catalogStatus: "current",
    verificationStatus: "official_specs_partial",
    notes: ["Current single-dose home grinder from Mahlkönig."]
  },

  {
    id: "electric-mahlkonig-e65w-gbs",
    brand: "Mahlkönig",
    model: "E65W GbS",
    aliases: ["E65W Grind by Sync", "E65W", "Mahlkonig E65W"],
    driveType: "electric",
    tier: "endgame",
    supportedUses: ["commercial_espresso", "espresso"],
    burr: { geometry: "flat", material: "special_steel", sizeMm: 65 },
    adjustmentType: "external_stepless",
    settingSchema: {
      grindInput: "stepless_dial",
      doseControl: "weight_grams",
      supportsZeroPoint: true,
      supportsRpm: false,
      supportsGear: false,
      example: "Dial 2.3 · 18.0 g"
    },
    capacityG: null,
    singleDose: false,
    catalogStatus: "current",
    verificationStatus: "official_specs_partial",
    notes: [
      "Commercial Grind-by-Weight and Grind-by-Sync grinder.",
      "Do not treat automatic Sync adjustments as universal settings."
    ]
  },

  {
    id: "electric-niche-zero",
    brand: "Niche",
    model: "Niche Zero",
    aliases: ["Zero", "Niche Grinder"],
    driveType: "electric",
    tier: "premium",
    supportedUses: ["espresso", "filter", "immersion", "all_round"],
    burr: { geometry: "conical", material: "hardened_steel", sizeMm: 63 },
    adjustmentType: "external_stepless",
    settingSchema: {
      grindInput: "stepless_dial",
      doseControl: "manual",
      supportsZeroPoint: true,
      supportsRpm: false,
      supportsGear: false,
      example: "Dial 18"
    },
    capacityG: null,
    singleDose: true,
    catalogStatus: "current",
    verificationStatus: "official_verified",
    notes: ["63 mm conical single-dose grinder."]
  },

  {
    id: "electric-niche-duo",
    brand: "Niche",
    model: "Niche Duo",
    aliases: ["Duo", "Niche Duo Espresso", "Niche Duo Filter"],
    driveType: "electric",
    tier: "endgame",
    supportedUses: ["espresso", "filter", "immersion", "all_round"],
    burr: { geometry: "flat", material: "hardened_steel", sizeMm: 83 },
    adjustmentType: "external_stepless",
    settingSchema: {
      grindInput: "stepless_dial",
      doseControl: "manual",
      supportsZeroPoint: true,
      supportsRpm: false,
      supportsGear: false,
      example: "Dial 12"
    },
    capacityG: null,
    singleDose: true,
    catalogStatus: "current",
    verificationStatus: "official_verified",
    notes: [
      "Supports dedicated espresso and filter burr sets.",
      "Store the installed burr set as equipment metadata."
    ]
  },

  {
    id: "electric-df54",
    brand: "DF Grinders",
    model: "DF54",
    aliases: ["Turin DF54", "MiiCoffee DF54"],
    driveType: "electric",
    tier: "mid",
    supportedUses: ["espresso", "filter", "immersion", "all_round"],
    burr: { geometry: "flat", material: "stainless_steel", sizeMm: 54 },
    adjustmentType: "external_stepless",
    settingSchema: {
      grindInput: "stepless_dial",
      doseControl: "manual",
      supportsZeroPoint: true,
      supportsRpm: false,
      supportsGear: false,
      example: "Dial 18"
    },
    capacityG: null,
    singleDose: true,
    catalogStatus: "current",
    verificationStatus: "secondary_verified",
    notes: ["Compact single-dose flat-burr grinder."]
  },

  {
    id: "electric-df64-gen-2",
    brand: "DF Grinders",
    model: "DF64 Gen 2",
    aliases: ["DF64 II", "DF64 Gen2", "Turin DF64"],
    driveType: "electric",
    tier: "upper_mid",
    supportedUses: ["espresso", "filter", "immersion", "all_round"],
    burr: { geometry: "flat", material: "stainless_steel", sizeMm: 64 },
    adjustmentType: "external_stepless",
    settingSchema: {
      grindInput: "stepless_dial",
      doseControl: "manual",
      supportsZeroPoint: true,
      supportsRpm: false,
      supportsGear: false,
      example: "Dial 15"
    },
    capacityG: null,
    singleDose: true,
    catalogStatus: "current",
    verificationStatus: "secondary_verified",
    notes: [
      "Supports several aftermarket 64 mm burr options.",
      "Store installed burrs as optional equipment metadata."
    ]
  },

  {
    id: "electric-df83v",
    brand: "DF Grinders",
    model: "DF83V",
    aliases: ["DF83 V", "Turin DF83V"],
    driveType: "electric",
    tier: "premium",
    supportedUses: ["espresso", "filter", "immersion", "all_round"],
    burr: { geometry: "flat", material: "stainless_steel", sizeMm: 83 },
    adjustmentType: "external_stepless",
    settingSchema: {
      grindInput: "stepless_dial",
      doseControl: "manual",
      supportsZeroPoint: true,
      supportsRpm: true,
      supportsGear: false,
      example: "Dial 14 · 900 RPM"
    },
    capacityG: null,
    singleDose: true,
    catalogStatus: "current",
    verificationStatus: "secondary_verified",
    notes: ["Variable-RPM single-dose grinder."]
  },

  {
    id: "electric-option-o-lagom-mini-2",
    brand: "Option-O",
    model: "LAGOM mini 2",
    aliases: ["Lagom Mini", "Mini 2"],
    driveType: "electric",
    tier: "upper_mid",
    supportedUses: ["espresso", "filter", "immersion", "all_round"],
    burr: { geometry: "conical", material: "stainless_steel", sizeMm: 48 },
    adjustmentType: "external_stepless",
    settingSchema: {
      grindInput: "stepless_dial",
      doseControl: "manual",
      supportsZeroPoint: true,
      supportsRpm: false,
      supportsGear: false,
      example: "Dial 1.4"
    },
    capacityG: null,
    singleDose: true,
    catalogStatus: "current",
    verificationStatus: "official_specs_partial",
    notes: ["Compact single-dose electric grinder."]
  },

  {
    id: "electric-option-o-lagom-p64",
    brand: "Option-O",
    model: "LAGOM P64",
    aliases: ["Lagom P64", "P64"],
    driveType: "electric",
    tier: "endgame",
    supportedUses: ["espresso", "filter", "immersion", "all_round"],
    burr: { geometry: "flat", material: "varies_by_burr_set", sizeMm: 64 },
    adjustmentType: "external_stepless",
    settingSchema: {
      grindInput: "stepless_dial",
      doseControl: "manual",
      supportsZeroPoint: true,
      supportsRpm: true,
      supportsGear: false,
      example: "Dial 1.8 · 900 RPM"
    },
    capacityG: null,
    singleDose: true,
    catalogStatus: "current",
    verificationStatus: "official_verified",
    notes: [
      "Variable-RPM premium single-dose grinder.",
      "Store the installed 64 mm burr set as metadata."
    ]
  },

  {
    id: "electric-mazzer-philos",
    brand: "Mazzer",
    model: "Philos",
    aliases: ["Mazzer Philos I189D", "Mazzer Philos I200D"],
    driveType: "electric",
    tier: "endgame",
    supportedUses: ["espresso", "filter", "immersion", "all_round"],
    burr: { geometry: "flat", material: "stainless_steel", sizeMm: 64 },
    adjustmentType: "external_stepped",
    settingSchema: {
      grindInput: "numeric_dial",
      doseControl: "manual",
      supportsZeroPoint: true,
      supportsRpm: false,
      supportsGear: false,
      example: "Setting 32"
    },
    capacityG: null,
    singleDose: true,
    catalogStatus: "current",
    verificationStatus: "official_verified",
    notes: [
      "Available with I189D or I200D burrs.",
      "Store installed burr geometry as equipment metadata."
    ]
  },

  {
    id: "electric-weber-eg-1",
    brand: "Weber Workshops",
    model: "EG-1 MK3",
    aliases: ["EG-1", "Weber EG1", "EG1"],
    driveType: "electric",
    tier: "endgame",
    supportedUses: ["espresso", "filter", "immersion", "all_round"],
    burr: { geometry: "flat", material: "varies_by_burr_set", sizeMm: 80 },
    adjustmentType: "external_stepped",
    settingSchema: {
      grindInput: "numeric_dial",
      doseControl: "manual",
      supportsZeroPoint: true,
      supportsRpm: true,
      supportsGear: false,
      example: "Setting 42 · 800 RPM"
    },
    capacityG: null,
    singleDose: true,
    catalogStatus: "current",
    verificationStatus: "official_verified",
    notes: [
      "5-micron stepped adjustment.",
      "Variable RPM.",
      "Allow Core or Ultra burr selection."
    ]
  }
];

export const MANUAL_GRINDERS: GrinderCatalogItem[] = [
  {
    id: "manual-hario-mini-slim-plus",
    brand: "Hario",
    model: "Mini-Slim+",
    aliases: ["Mini Slim Plus", "MSS-1DTB"],
    driveType: "manual",
    tier: "entry",
    supportedUses: ["filter", "immersion"],
    burr: { geometry: "conical", material: "ceramic", sizeMm: null },
    adjustmentType: "internal_stepped",
    settingSchema: {
      grindInput: "clicks",
      doseControl: "manual",
      supportsZeroPoint: true,
      supportsRpm: false,
      supportsGear: false,
      example: "8 clicks"
    },
    capacityG: 24,
    singleDose: true,
    catalogStatus: "current",
    verificationStatus: "official_verified",
    notes: ["Compact entry-level ceramic-burr grinder."]
  },

  {
    id: "manual-hario-skerton-n",
    brand: "Hario",
    model: "Skerton N",
    aliases: ["Ceramic Coffee Mill Skerton N", "MSCSN-2-B"],
    driveType: "manual",
    tier: "entry",
    supportedUses: ["filter", "immersion"],
    burr: { geometry: "conical", material: "ceramic", sizeMm: null },
    adjustmentType: "internal_stepped",
    settingSchema: {
      grindInput: "clicks",
      doseControl: "manual",
      supportsZeroPoint: true,
      supportsRpm: false,
      supportsGear: false,
      example: "6 clicks"
    },
    capacityG: 100,
    singleDose: true,
    catalogStatus: "current",
    verificationStatus: "official_verified",
    notes: ["Large-capacity ceramic-burr hand grinder."]
  },

  {
    id: "manual-porlex-mini-ii",
    brand: "Porlex",
    model: "Mini II",
    aliases: ["Porlex Mini Grinder II", "Mini Grinder II"],
    driveType: "manual",
    tier: "entry",
    supportedUses: ["filter", "immersion"],
    burr: { geometry: "conical", material: "ceramic", sizeMm: null },
    adjustmentType: "internal_stepped",
    settingSchema: {
      grindInput: "clicks",
      doseControl: "manual",
      supportsZeroPoint: true,
      supportsRpm: false,
      supportsGear: false,
      example: "7 clicks"
    },
    capacityG: null,
    singleDose: true,
    catalogStatus: "current",
    verificationStatus: "official_specs_partial",
    notes: ["Compact travel-oriented grinder made in Japan."]
  },

  {
    id: "manual-porlex-tall-ii",
    brand: "Porlex",
    model: "Tall II",
    aliases: ["Porlex Tall Grinder II", "Tall Grinder II"],
    driveType: "manual",
    tier: "entry",
    supportedUses: ["filter", "immersion"],
    burr: { geometry: "conical", material: "ceramic", sizeMm: null },
    adjustmentType: "internal_stepped",
    settingSchema: {
      grindInput: "clicks",
      doseControl: "manual",
      supportsZeroPoint: true,
      supportsRpm: false,
      supportsGear: false,
      example: "7 clicks"
    },
    capacityG: null,
    singleDose: true,
    catalogStatus: "current",
    verificationStatus: "official_specs_partial",
    notes: ["Higher-capacity version of the Porlex Mini II."]
  },

  {
    id: "manual-timemore-c2s",
    brand: "Timemore",
    model: "Chestnut C2S",
    aliases: ["C2S", "Timemore C2"],
    driveType: "manual",
    tier: "entry",
    supportedUses: ["filter", "immersion"],
    burr: { geometry: "conical", material: "stainless_steel", sizeMm: 38 },
    adjustmentType: "internal_stepped",
    settingSchema: {
      grindInput: "clicks",
      doseControl: "manual",
      supportsZeroPoint: true,
      supportsRpm: false,
      supportsGear: false,
      example: "16 clicks"
    },
    capacityG: null,
    singleDose: true,
    catalogStatus: "current",
    verificationStatus: "official_specs_partial",
    notes: ["Entry-level steel-burr grinder focused on filter brewing."]
  },

  {
    id: "manual-timemore-c3s",
    brand: "Timemore",
    model: "Chestnut C3S",
    aliases: ["C3S", "C3", "C3 Pro"],
    driveType: "manual",
    tier: "entry",
    supportedUses: ["filter", "immersion", "all_round"],
    burr: { geometry: "conical", material: "stainless_steel", sizeMm: 38 },
    adjustmentType: "internal_stepped",
    settingSchema: {
      grindInput: "clicks",
      doseControl: "manual",
      supportsZeroPoint: true,
      supportsRpm: false,
      supportsGear: false,
      example: "14 clicks"
    },
    capacityG: 20,
    singleDose: true,
    catalogStatus: "current",
    verificationStatus: "official_verified",
    notes: ["Uses Timemore S2C660 conical burrs."]
  },

  {
    id: "manual-timemore-c3-esp-pro",
    brand: "Timemore",
    model: "Chestnut C3 ESP Pro",
    aliases: ["C3 ESP Pro", "C3ESP Pro"],
    driveType: "manual",
    tier: "mid",
    supportedUses: ["espresso", "filter", "immersion", "all_round"],
    burr: { geometry: "conical", material: "stainless_steel", sizeMm: 38 },
    adjustmentType: "internal_stepped",
    settingSchema: {
      grindInput: "clicks",
      doseControl: "manual",
      supportsZeroPoint: true,
      supportsRpm: false,
      supportsGear: false,
      example: "1 rotation + 4 clicks"
    },
    capacityG: 20,
    singleDose: true,
    catalogStatus: "current",
    verificationStatus: "official_verified",
    notes: ["Fine adjustment range intended to support espresso."]
  },

  {
    id: "manual-timemore-c5-pro",
    brand: "Timemore",
    model: "Chestnut C5 Pro",
    aliases: ["C5 Pro", "Timemore C5"],
    driveType: "manual",
    tier: "mid",
    supportedUses: ["filter", "immersion", "all_round"],
    burr: { geometry: "conical", material: "stainless_steel", sizeMm: 42 },
    adjustmentType: "stepped",
    settingSchema: {
      grindInput: "clicks",
      doseControl: "manual",
      supportsZeroPoint: true,
      supportsRpm: false,
      supportsGear: false,
      example: "18 clicks"
    },
    capacityG: null,
    singleDose: true,
    catalogStatus: "current",
    verificationStatus: "official_verified",
    notes: ["Uses Timemore 42 mm S2C-042-III conical burrs."]
  },

  {
    id: "manual-timemore-s3",
    brand: "Timemore",
    model: "Chestnut S3",
    aliases: ["S3", "Timemore S3"],
    driveType: "manual",
    tier: "upper_mid",
    supportedUses: ["filter", "immersion", "all_round"],
    burr: { geometry: "conical", material: "stainless_steel", sizeMm: null },
    adjustmentType: "external_stepped",
    settingSchema: {
      grindInput: "numeric_dial",
      doseControl: "manual",
      supportsZeroPoint: true,
      supportsRpm: false,
      supportsGear: false,
      example: "Dial 3.2"
    },
    capacityG: null,
    singleDose: true,
    catalogStatus: "current",
    verificationStatus: "official_specs_partial",
    notes: ["External numbered adjustment system."]
  },

  {
    id: "manual-kingrinder-k1",
    brand: "KINGrinder",
    model: "K1",
    aliases: ["Kingrinder K1", "K-1"],
    driveType: "manual",
    tier: "entry",
    supportedUses: ["filter", "immersion", "all_round"],
    burr: { geometry: "conical", material: "stainless_steel", sizeMm: 38 },
    adjustmentType: "internal_stepped",
    settingSchema: {
      grindInput: "clicks",
      doseControl: "manual",
      supportsZeroPoint: true,
      supportsRpm: false,
      supportsGear: false,
      example: "55 clicks"
    },
    capacityG: null,
    singleDose: true,
    catalogStatus: "current_or_recent",
    verificationStatus: "official_specs_partial",
    notes: ["Budget-oriented stainless-steel conical grinder."]
  },

  {
    id: "manual-kingrinder-k2",
    brand: "KINGrinder",
    model: "K2",
    aliases: ["Kingrinder K2", "K-2"],
    driveType: "manual",
    tier: "entry",
    supportedUses: ["espresso", "filter", "immersion", "all_round"],
    burr: { geometry: "conical", material: "stainless_steel", sizeMm: 48 },
    adjustmentType: "internal_stepped",
    settingSchema: {
      grindInput: "clicks",
      doseControl: "manual",
      supportsZeroPoint: true,
      supportsRpm: false,
      supportsGear: false,
      example: "45 clicks"
    },
    capacityG: null,
    singleDose: true,
    catalogStatus: "current_or_recent",
    verificationStatus: "official_specs_partial",
    notes: ["Large conical burr set and broad brewing range."]
  },

  {
    id: "manual-kingrinder-k4",
    brand: "KINGrinder",
    model: "K4",
    aliases: ["Kingrinder K4", "K-4"],
    driveType: "manual",
    tier: "mid",
    supportedUses: ["espresso", "all_round"],
    burr: { geometry: "conical", material: "coated_stainless_steel", sizeMm: 48 },
    adjustmentType: "external_stepped",
    settingSchema: {
      grindInput: "clicks",
      doseControl: "manual",
      supportsZeroPoint: true,
      supportsRpm: false,
      supportsGear: false,
      example: "62 clicks"
    },
    capacityG: null,
    singleDose: true,
    catalogStatus: "current_or_recent",
    verificationStatus: "official_specs_partial",
    notes: ["Espresso-oriented external adjustment."]
  },

  {
    id: "manual-kingrinder-k6",
    brand: "KINGrinder",
    model: "K6",
    aliases: ["Kingrinder K6", "K-6"],
    driveType: "manual",
    tier: "mid",
    supportedUses: ["espresso", "filter", "immersion", "all_round"],
    burr: { geometry: "conical", material: "stainless_steel", sizeMm: 48 },
    adjustmentType: "external_stepped",
    settingSchema: {
      grindInput: "clicks",
      doseControl: "manual",
      supportsZeroPoint: true,
      supportsRpm: false,
      supportsGear: false,
      example: "90 clicks"
    },
    capacityG: null,
    singleDose: true,
    catalogStatus: "current",
    verificationStatus: "official_specs_partial",
    notes: ["All-purpose external-adjustment grinder."]
  },

  {
    id: "manual-kingrinder-k7",
    brand: "KINGrinder",
    model: "K7",
    aliases: ["KINGrinder K7", "K-7"],
    driveType: "manual",
    tier: "upper_mid",
    supportedUses: ["espresso", "filter", "immersion", "all_round"],
    burr: { geometry: "conical", material: "stainless_steel", sizeMm: 48 },
    adjustmentType: "external_stepped",
    settingSchema: {
      grindInput: "clicks",
      doseControl: "manual",
      supportsZeroPoint: true,
      supportsRpm: false,
      supportsGear: false,
      example: "Dial 2.4"
    },
    capacityG: null,
    singleDose: true,
    catalogStatus: "current",
    verificationStatus: "official_specs_partial",
    notes: ["Premium member of the KINGrinder K-series."]
  },

  {
    id: "manual-1zpresso-q-air",
    brand: "1Zpresso",
    model: "Q Air",
    aliases: ["Q-Air", "Q Series Air"],
    driveType: "manual",
    tier: "entry",
    supportedUses: ["filter", "immersion"],
    burr: { geometry: "conical", material: "stainless_steel", sizeMm: 40 },
    adjustmentType: "internal_stepped",
    settingSchema: {
      grindInput: "clicks",
      doseControl: "manual",
      supportsZeroPoint: true,
      supportsRpm: false,
      supportsGear: false,
      example: "1 rotation + 6 numbers"
    },
    capacityG: null,
    singleDose: true,
    catalogStatus: "current",
    verificationStatus: "official_specs_partial",
    notes: ["Compact pour-over-oriented grinder."]
  },

  {
    id: "manual-1zpresso-q2-s",
    brand: "1Zpresso",
    model: "Q2 S",
    aliases: ["Q2S", "Q2 S Foldable", "Q2"],
    driveType: "manual",
    tier: "mid",
    supportedUses: ["filter", "immersion", "all_round"],
    burr: { geometry: "conical", material: "stainless_steel", sizeMm: 40 },
    adjustmentType: "internal_stepped",
    settingSchema: {
      grindInput: "clicks",
      doseControl: "manual",
      supportsZeroPoint: true,
      supportsRpm: false,
      supportsGear: false,
      example: "1 rotation + 4 numbers"
    },
    capacityG: null,
    singleDose: true,
    catalogStatus: "current",
    verificationStatus: "official_specs_partial",
    notes: ["Compact travel grinder with folding handle."]
  },

  {
    id: "manual-1zpresso-x-ultra",
    brand: "1Zpresso",
    model: "X-Ultra",
    aliases: ["X Ultra", "X Series Ultra"],
    driveType: "manual",
    tier: "upper_mid",
    supportedUses: ["espresso", "filter", "immersion", "all_round"],
    burr: { geometry: "conical", material: "stainless_steel", sizeMm: 40 },
    adjustmentType: "external_stepped",
    settingSchema: {
      grindInput: "numeric_dial",
      doseControl: "manual",
      supportsZeroPoint: true,
      supportsRpm: false,
      supportsGear: false,
      example: "Dial 2.3.0"
    },
    capacityG: null,
    singleDose: true,
    catalogStatus: "current",
    verificationStatus: "official_specs_partial",
    notes: ["External-adjustment all-purpose grinder."]
  },

  {
    id: "manual-1zpresso-j-ultra",
    brand: "1Zpresso",
    model: "J-Ultra",
    aliases: ["J Ultra", "J-Ultra Grinder"],
    driveType: "manual",
    tier: "premium",
    supportedUses: ["espresso"],
    burr: { geometry: "conical", material: "coated_stainless_steel", sizeMm: 48 },
    adjustmentType: "external_stepped",
    settingSchema: {
      grindInput: "numeric_dial",
      doseControl: "manual",
      supportsZeroPoint: true,
      supportsRpm: false,
      supportsGear: false,
      example: "Dial 1.2.5"
    },
    capacityG: null,
    singleDose: true,
    catalogStatus: "current",
    verificationStatus: "official_specs_partial",
    notes: ["Fine-step espresso-focused adjustment."]
  },

  {
    id: "manual-1zpresso-k-ultra",
    brand: "1Zpresso",
    model: "K-Ultra",
    aliases: ["K Ultra", "K-Series Ultra"],
    driveType: "manual",
    tier: "premium",
    supportedUses: ["espresso", "filter", "immersion", "all_round"],
    burr: { geometry: "conical", material: "stainless_steel", sizeMm: 48 },
    adjustmentType: "external_stepped",
    settingSchema: {
      grindInput: "numeric_dial",
      doseControl: "manual",
      supportsZeroPoint: true,
      supportsRpm: false,
      supportsGear: false,
      example: "Dial 6.5"
    },
    capacityG: null,
    singleDose: true,
    catalogStatus: "current",
    verificationStatus: "official_specs_partial",
    notes: ["Premium all-purpose external-adjustment grinder."]
  },

  {
    id: "manual-1zpresso-zp6-special",
    brand: "1Zpresso",
    model: "ZP6 Special",
    aliases: ["ZP6", "ZP-6 Special"],
    driveType: "manual",
    tier: "premium",
    supportedUses: ["filter"],
    burr: { geometry: "conical", material: "stainless_steel", sizeMm: 48 },
    adjustmentType: "external_stepped",
    settingSchema: {
      grindInput: "numeric_dial",
      doseControl: "manual",
      supportsZeroPoint: true,
      supportsRpm: false,
      supportsGear: false,
      example: "Dial 5.2"
    },
    capacityG: null,
    singleDose: true,
    catalogStatus: "current",
    verificationStatus: "official_verified",
    notes: [
      "Pour-over-focused grinder.",
      "External dial with 90 clicks per rotation."
    ]
  },

  {
    id: "manual-comandante-c40-mk4",
    brand: "Comandante",
    model: "C40 MK4 Nitro Blade",
    aliases: ["C40", "C40 MK4", "Comandante C40"],
    driveType: "manual",
    tier: "premium",
    supportedUses: ["espresso", "filter", "immersion", "all_round"],
    burr: { geometry: "conical", material: "nitro_blade_steel", sizeMm: 39 },
    adjustmentType: "internal_stepped",
    settingSchema: {
      grindInput: "clicks",
      doseControl: "manual",
      supportsZeroPoint: true,
      supportsRpm: false,
      supportsGear: false,
      example: "22 clicks"
    },
    capacityG: 40,
    singleDose: true,
    catalogStatus: "current",
    verificationStatus: "official_verified",
    notes: [
      "Optional Red Clix system may change adjustment resolution.",
      "Allow the user to register Red Clix as a calibration note."
    ]
  },

  {
    id: "manual-comandante-c60-baracuda",
    brand: "Comandante",
    model: "C60 Baracuda",
    aliases: ["C60", "Comandante C60", "Baracuda"],
    driveType: "manual",
    tier: "endgame",
    supportedUses: ["espresso", "filter", "immersion", "all_round"],
    burr: { geometry: "conical", material: "stainless_steel", sizeMm: 60 },
    adjustmentType: "stepped",
    settingSchema: {
      grindInput: "clicks",
      doseControl: "manual",
      supportsZeroPoint: true,
      supportsRpm: false,
      supportsGear: false,
      example: "18 clicks"
    },
    capacityG: null,
    singleDose: true,
    catalogStatus: "current",
    verificationStatus: "official_specs_partial",
    notes: ["Large-burr premium Comandante grinder."]
  },

  {
    id: "manual-comandante-x25-trailmaster",
    brand: "Comandante",
    model: "X25 Trailmaster",
    aliases: ["X25", "Trailmaster"],
    driveType: "manual",
    tier: "premium",
    supportedUses: ["espresso", "filter", "immersion", "all_round"],
    burr: { geometry: "conical", material: "nitro_blade_steel", sizeMm: 39 },
    adjustmentType: "internal_stepped",
    settingSchema: {
      grindInput: "clicks",
      doseControl: "manual",
      supportsZeroPoint: true,
      supportsRpm: false,
      supportsGear: false,
      example: "24 clicks"
    },
    capacityG: null,
    singleDose: true,
    catalogStatus: "current",
    verificationStatus: "official_specs_partial",
    notes: ["Travel-oriented Comandante model."]
  },

  {
    id: "manual-kinu-m47-phoenix",
    brand: "Kinu",
    model: "M47 Phoenix",
    aliases: ["Kinu Phoenix", "M47 Phoenix"],
    driveType: "manual",
    tier: "premium",
    supportedUses: ["espresso", "filter", "immersion", "all_round"],
    burr: { geometry: "conical", material: "black_fusion_steel", sizeMm: 47 },
    adjustmentType: "external_stepless",
    settingSchema: {
      grindInput: "stepless_dial",
      doseControl: "manual",
      supportsZeroPoint: true,
      supportsRpm: false,
      supportsGear: false,
      example: "Dial 2.4.1"
    },
    capacityG: null,
    singleDose: true,
    catalogStatus: "current_or_recent",
    verificationStatus: "official_verified",
    notes: ["Micrometric stepless adjustment."]
  },

  {
    id: "manual-kinu-m47-classic",
    brand: "Kinu",
    model: "M47 Classic",
    aliases: ["Kinu Classic", "M47 Classic"],
    driveType: "manual",
    tier: "endgame",
    supportedUses: ["espresso", "filter", "immersion", "all_round"],
    burr: { geometry: "conical", material: "black_fusion_steel", sizeMm: 47 },
    adjustmentType: "external_stepless",
    settingSchema: {
      grindInput: "stepless_dial",
      doseControl: "manual",
      supportsZeroPoint: true,
      supportsRpm: false,
      supportsGear: false,
      example: "Dial 2.4.1"
    },
    capacityG: null,
    singleDose: true,
    catalogStatus: "current",
    verificationStatus: "official_verified",
    notes: ["Full-metal premium model with magnetic catch cup."]
  },

  {
    id: "manual-knock-aergrind",
    brand: "Knock",
    model: "Aergrind",
    aliases: ["Made by Knock Aergrind", "Aergrind 2022"],
    driveType: "manual",
    tier: "upper_mid",
    supportedUses: ["espresso", "filter", "immersion", "all_round"],
    burr: { geometry: "conical", material: "titanium_coated_steel", sizeMm: 38 },
    adjustmentType: "external_stepless",
    settingSchema: {
      grindInput: "stepless_dial",
      doseControl: "manual",
      supportsZeroPoint: true,
      supportsRpm: false,
      supportsGear: false,
      example: "Dial 1.8"
    },
    capacityG: 30,
    singleDose: true,
    catalogStatus: "current",
    verificationStatus: "official_verified",
    notes: ["Compact travel grinder made in Scotland."]
  },

  {
    id: "manual-knock-feldgrind",
    brand: "Knock",
    model: "Feldgrind",
    aliases: ["Made by Knock Feldgrind", "Feldgrind PO"],
    driveType: "manual",
    tier: "premium",
    supportedUses: ["filter", "immersion", "all_round"],
    burr: { geometry: "conical", material: "stainless_steel", sizeMm: 38 },
    adjustmentType: "external_stepless",
    settingSchema: {
      grindInput: "stepless_dial",
      doseControl: "manual",
      supportsZeroPoint: true,
      supportsRpm: false,
      supportsGear: false,
      example: "Dial 2.1"
    },
    capacityG: null,
    singleDose: true,
    catalogStatus: "current",
    verificationStatus: "official_verified",
    notes: ["Larger-capacity counterpart to the Aergrind."]
  },

  {
    id: "manual-pietro",
    brand: "Pietro",
    model: "Manual Coffee Grinder",
    aliases: ["Pietro Grinder", "Fiorenzato Pietro", "Pietro Pro Brewing"],
    driveType: "manual",
    tier: "endgame",
    supportedUses: ["espresso", "filter", "immersion", "all_round"],
    burr: { geometry: "flat", material: "m340_stainless_steel", sizeMm: 58 },
    adjustmentType: "external_stepped",
    settingSchema: {
      grindInput: "numeric_dial",
      doseControl: "manual",
      supportsZeroPoint: true,
      supportsRpm: false,
      supportsGear: false,
      example: "Dial 7.0"
    },
    capacityG: null,
    singleDose: true,
    catalogStatus: "current",
    verificationStatus: "official_verified",
    notes: [
      "Vertical flat burrs.",
      "Allow selecting M-Modal or B-Modal burr configuration as a note."
    ]
  },

  {
    id: "manual-mazzer-omega-x",
    brand: "Mazzer",
    model: "Omega X",
    aliases: ["OmegaX", "Mazzer Omega", "Omega X"],
    driveType: "manual",
    tier: "premium",
    supportedUses: ["espresso", "filter", "immersion", "all_round"],
    burr: { geometry: "conical", material: "stainless_steel", sizeMm: 47 },
    adjustmentType: "external_stepped",
    settingSchema: {
      grindInput: "numeric_dial",
      doseControl: "manual",
      supportsZeroPoint: true,
      supportsRpm: false,
      supportsGear: false,
      example: "Dial 2.4"
    },
    capacityG: 42,
    singleDose: true,
    catalogStatus: "current",
    verificationStatus: "official_verified",
    notes: [
      "Omega X uses finer 11-micron adjustment steps.",
      "Allow Soft or Fast burr option as a calibration note."
    ]
  },

  {
    id: "manual-weber-hg-2",
    brand: "Weber Workshops",
    model: "HG-2 MK2",
    aliases: ["HG-2", "Weber HG2", "HG2"],
    driveType: "manual",
    tier: "endgame",
    supportedUses: ["espresso", "filter", "immersion", "all_round"],
    burr: { geometry: "conical", material: "tin_coated_steel", sizeMm: 83 },
    adjustmentType: "external_stepped",
    settingSchema: {
      grindInput: "numeric_dial",
      doseControl: "manual",
      supportsZeroPoint: true,
      supportsRpm: false,
      supportsGear: true,
      example: "Setting 120 · Gear 1"
    },
    capacityG: null,
    singleDose: true,
    catalogStatus: "current",
    verificationStatus: "official_verified",
    notes: [
      "5-micron stepped adjustment.",
      "Two-speed manual transmission.",
      "Support gear 1 or gear 2 in the setting form."
    ]
  }
];

export const ALL_GRINDERS: GrinderCatalogItem[] = [
  ...MANUAL_GRINDERS,
  ...ELECTRIC_GRINDERS
];
