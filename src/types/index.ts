import type { Timestamp } from 'firebase/firestore'

export type SensoryFamily =
  | 'Frutal'
  | 'Cítrico'
  | 'Floral'
  | 'Chocolate'
  | 'Caramelo'
  | 'Frutos secos'
  | 'Especias'
  | 'Tropical'
  | 'Vinoso'
  | 'Fermentado'
  | 'Tradicional'

export type ContentVisibility = 'public' | 'followers' | 'friends' | 'private'

export interface Coffee {
  id: string
  name: string
  nameNormalized: string
  roasterId: string
  roasterName: string
  country: string
  roastedInCountry?: string
  roastMonth?: string
  originRegion?: string
  farm?: string
  producer?: string
  lotCode?: string
  varieties: string[]
  process: string
  altitudeMin?: number
  altitudeMax?: number
  harvestYear?: number
  roastLevel: string
  roasterFlavorNotes: string[]
  description: string
  imageDataUrl?: string | null
  sourceImagePath?: string | null
  productImagePath?: string | null
  imageVariant?: 'source' | 'processed' | 'none'
  purchaseUrl?: string | null
  referencePrice?: number
  packageWeight?: number
  availabilityStatus: 'available' | 'seasonal' | 'unavailable'
  verificationStatus: 'verified' | 'community' | 'pending_review' | 'archived'
  createdByUid: string
  searchKeywords: string[]
  createdAt?: Timestamp | Date | string
  updatedAt?: Timestamp | Date | string
}

export interface SensoryVector {
  sweetness: number
  acidity: number
  body: number
  intensity: number
  fermentation: number
}

export interface CafeLog extends SensoryVector {
  id: string
  userId: string
  username: string
  userDisplayName: string
  userAvatarUrl: string | null
  coffeeId: string
  coffeeName: string
  roasterId: string
  roasterName: string
  method: string
  brewedAt: string | Date | Timestamp
  coffeeDose: number
  waterAmount: number
  ratio: number
  temperature: number
  brewTimeSeconds: number
  recipeText: string
  tastingMode: 'simple' | 'advanced'
  activeBagId: string | null
  blindTasting: boolean
  grinder?: string
  grindSetting?: string
  filterType?: string
  waterDescription?: string
  pours?: string
  agitation?: string
  aroma?: number
  balance?: number
  cleanliness?: number
  texture?: number
  aftertaste?: number
  complexity?: number
  uniformity?: number
  defects?: string[]
  score100?: number | null
  overallRating: number
  recipeRating?: number | null
  coffeeRating?: number | null
  recipeId?: string | null
  recipeVersionId?: string | null
  repurchase: boolean
  flavorFamilies: SensoryFamily[]
  descriptors: string[]
  personalNotes: string
  parentCafeLogId: string | null
  rootCafeLogId: string | null
  replicationType: 'exact' | 'adapted' | null
  isPreferredRecipe: boolean
  experimentId: string | null
  experimentOption: 'A' | 'B' | null
  visibility: ContentVisibility
  status: 'published' | 'draft' | 'hidden'
  createdAt?: Timestamp | Date | string
  updatedAt?: Timestamp | Date | string
}

export type ActiveBagStatus = 'unopened' | 'dialing_in' | 'recipe_candidate' | 'recipe_found' | 'finished'

export interface ActiveBag {
  id: string
  userId: string
  coffeeId: string
  coffeeName: string
  roasterName: string
  country: string
  roastedInCountry?: string
  roastMonth?: string
  process: string
  openedAt: string | Date | Timestamp | null
  roastDate: string | Date | Timestamp | null
  initialWeightGrams: number | null
  remainingWeightGrams: number | null
  status: ActiveBagStatus
  preferredCafeLogId: string | null
  coffeeLotId?: string
  preferredAttemptId?: string
  preferredRecipeId?: string
  preferredRecipeVersionId?: string
  schemaVersion?: number
  createdAt?: Timestamp | Date | string
  updatedAt?: Timestamp | Date | string
}

export type ReactionType =
  'useful' | 'prepared' | 'also_perceived' | 'want_to_try' | 'good_adjustment' | 'interesting_finding'

export interface Reaction {
  id: string
  userId: string
  targetId: string
  targetType: 'cafeLog' | 'recipe' | 'brewAttempt' | 'brewCollaboration'
  reactionType: ReactionType
  descriptor: string | null
  createdAt?: Timestamp | Date | string
}

export interface Experiment {
  id: string
  userId: string
  coffeeId: string
  activeBagId: string | null
  type: 'temperature' | 'grind' | 'ratio' | 'method' | 'agitation' | 'time' | 'recipe'
  hypothesis: string | null
  controlledVariables: string[]
  changedVariable: string
  valueA: string
  valueB: string
  cafeLogAId: string | null
  cafeLogBId: string | null
  preferredOption: 'A' | 'B' | 'tie' | null
  conclusion: string | null
  status: 'draft' | 'in_progress' | 'completed'
  createdAt?: Timestamp | Date | string
  updatedAt?: Timestamp | Date | string
}

export interface UserProfile {
  uid: string
  displayName: string
  username: string
  usernameNormalized: string
  displayNameNormalized?: string
  searchKeywords?: string[]
  avatarUrl: string | null
  bio: string
  region: string | null
  commune: string | null
  experienceLevel: string
  onboardingCompleted: boolean
  profileVisibility: 'public' | 'limited' | 'private'
  invitationPrivacy?: 'everyone' | 'followers' | 'friends' | 'nobody'
  createdAt?: Timestamp
  updatedAt?: Timestamp
}

export interface UserPreferences extends SensoryVector {
  methods: string[]
  favoriteFamilies: SensoryFamily[]
}

export type DateValue = Timestamp | Date | string

export interface CoffeeLot {
  id: string
  coffeeId: string
  roasterId: string
  commercialName: string
  country: string
  originRegion?: string
  farm?: string
  producer?: string
  varieties: string[]
  process?: string
  fermentationDetails?: string
  harvestYear?: number
  lotCode?: string
  cropSeason?: string
  roastProfileDeclared?: string
  roasterFlavorNotes: string[]
  altitudeMinMeters?: number
  altitudeMaxMeters?: number
  verificationStatus: 'verified' | 'community' | 'pending_review' | 'archived'
  createdByUserId?: string
  schemaVersion: number
  createdAt?: DateValue
  updatedAt?: DateValue
}

export interface BrewPourStep {
  order: number
  startTimeSeconds: number
  targetWaterGrams: number
  durationSeconds?: number
  description?: string
}

export type BrewAttemptSource = 'original' | 'replication' | 'adaptation' | 'experiment' | 'legacy'
export type BrewDataCompleteness = 'basic' | 'complete' | 'reproducible' | 'measured' | 'experimental'

export interface BrewAttempt {
  id: string
  userId: string
  coffeeId: string
  coffeeLotId?: string
  activeBagId?: string
  recipeId?: string
  recipeVersionId?: string
  brewSessionId?: string
  collaborationId?: string
  invitationId?: string
  brewPrintMethodVersion?: string
  parentAttemptId?: string
  rootAttemptId?: string
  experimentId?: string
  issueProposalId?: string
  method: string
  brewerBrand?: string
  brewerModel?: string
  coffeeDoseGrams?: number
  waterInputGrams?: number
  beverageOutputGrams?: number
  ratioWaterPerCoffee?: number
  waterTemperatureC?: number
  brewTimeSeconds?: number
  bloomWaterGrams?: number
  bloomTimeSeconds?: number
  pourPattern?: BrewPourStep[]
  numberOfPours?: number
  agitation?: string
  agitationCount?: number
  flowNotes?: string
  drawdownNotes?: string
  grinderBrand?: string
  grinderModel?: string
  grindSettingRaw?: string
  grindSettingValue?: number
  grindSettingUnit?: string
  grindReference?: string
  filterBrand?: string
  filterModel?: string
  filterMaterial?: string
  waterSource?: string
  waterBrand?: string
  waterRecipe?: string
  waterTdsPpm?: number
  hardnessMgL?: number
  alkalinityMgL?: number
  calciumMgL?: number
  magnesiumMgL?: number
  bicarbonateMgL?: number
  roastDate?: DateValue
  bagOpenedAt?: DateValue
  daysPostRoast?: number
  daysSinceOpening?: number
  beverageTdsPercent?: number
  extractionYieldPercent?: number
  ph?: number
  conductivity?: number
  overallPreference?: number
  recipeRating?: number | null
  coffeeRating?: number | null
  technicalOutcome?: number
  achievedObjective?: boolean
  repurchase?: boolean
  sweetness?: number
  acidity?: number
  bitterness?: number
  body?: number
  balance?: number
  astringency?: number
  cleanliness?: number
  aftertaste?: number
  aroma?: number
  intensity?: number
  fermentation?: number
  complexity?: number
  uniformity?: number
  flavorFamilies: string[]
  descriptors: string[]
  defects: string[]
  personalNotes?: string
  objective?: string
  hypothesis?: string
  conclusion?: string
  visibility: ContentVisibility
  status: 'draft' | 'published'
  source: BrewAttemptSource
  dataOrigin: 'native' | 'legacy'
  dataCompleteness?: BrewDataCompleteness
  legacyCafeLogId?: string
  schemaVersion: number
  createdAt?: DateValue
  updatedAt?: DateValue
}

export interface RecipeParameters {
  method: string
  coffeeDoseGrams: number
  waterInputGrams: number
  ratioWaterPerCoffee: number
  waterTemperatureC?: number
  brewTimeSeconds?: number
  grinderBrand?: string
  grinderModel?: string
  grindSettingRaw?: string
  filterBrand?: string
  filterModel?: string
  pourPattern?: BrewPourStep[]
  agitation?: string
  waterRecipe?: string
  steps?: RecipeStep[]
  equipmentRequirements?: RecipeEquipmentRequirement[]
}

export type RecipeStatus = 'draft' | 'experimental' | 'candidate' | 'stable' | 'archived'
export type RecipeVisibility = ContentVisibility | 'unlisted'
export type RecipeStepType =
  | 'prepare' | 'bloom' | 'pour' | 'pause' | 'wait' | 'agitation' | 'swirl'
  | 'immersion' | 'release' | 'drawdown' | 'finish' | 'custom'

export interface RecipeStep {
  id: string
  order: number
  type: RecipeStepType
  title: string
  instruction: string
  targetStartSeconds?: number
  targetEndSeconds?: number
  targetDurationSeconds?: number
  targetStartMassGrams?: number
  targetEndMassGrams?: number
  targetDeltaMassGrams?: number
  targetAverageFlowGramsPerSecond?: number
  optional?: boolean
}

export interface RecipeEquipmentRequirement {
  id: string
  type: EquipmentType
  brand?: string
  model?: string
  adjustmentSystem?: string
  grindSettingRaw?: string
  required: boolean
  notes?: string
  catalogGrinderId?: string
  grindCategory?: string
  grinderMetadata?: {
    rpm?: number
    gear?: number
    burrSet?: string
    redClix?: boolean
  }
}

export interface RecipeEquipmentSnapshot extends RecipeEquipmentRequirement {
  userEquipmentId?: string
  modifications?: string
  zeroReference?: string
}

export interface Recipe {
  id: string
  coffeeId: string
  coffeeLotId?: string
  activeBagId?: string
  method: string
  authorId: string
  title: string
  slug?: string
  objective: string
  description?: string
  rootRecipeId: string
  parentRecipeId?: string
  forkedFromRecipeId?: string
  forkedFromVersionId?: string
  visibility: RecipeVisibility
  status: RecipeStatus
  currentVersionId?: string
  publishedAt?: DateValue
  dataOrigin?: 'native' | 'legacy'
  missingFields?: string[]
  schemaVersion: number
  createdAt?: DateValue
  updatedAt?: DateValue
}

export interface RecipeVersion {
  id: string
  recipeId: string
  versionNumber: number
  versionLabel?: string
  basedOnVersionId?: string
  parameters: RecipeParameters
  title?: string
  objective?: string
  description?: string
  method?: string
  coffeeDoseGrams?: number
  totalWaterGrams?: number
  ratioWaterPerCoffee?: number
  targetTemperatureC?: number
  targetTotalTimeSeconds?: number
  steps?: RecipeStep[]
  equipmentRequirements?: RecipeEquipmentRequirement[]
  sourceEquipmentSnapshot?: RecipeEquipmentSnapshot[]
  changeSummary: string
  changeReason?: string
  expectedEffect?: string
  observedEffect?: string
  status?: Exclude<RecipeStatus, 'draft'>
  dataOrigin?: 'native' | 'legacy'
  missingFields?: string[]
  createdByUserId: string
  schemaVersion: number
  createdAt?: DateValue
}

export type EquipmentType =
  | 'grinder' | 'dripper' | 'espresso_machine' | 'scale' | 'kettle' | 'filter'
  | 'vessel' | 'refractometer' | 'thermometer' | 'aeropress' | 'french_press' | 'other'

export interface RecipeReplication {
  id: string
  recipeId: string
  recipeVersionId: string
  originalAuthorId: string
  replicatingUserId: string
  brewAttemptId: string
  collaborationId?: string
  invitationId?: string
  replicationType: 'exact' | 'adapted'
  comparability: 'high' | 'medium' | 'low'
  achievedObjective?: boolean
  overallPreference?: number
  technicalOutcome?: number
  changedFields: string[]
  notes?: string
  schemaVersion: number
  createdAt?: DateValue
}

export interface Equipment {
  id: string
  type: EquipmentType | 'ph_meter' | 'conductivity_meter'
  brand: string
  model: string
  adjustmentSystem?: string
  unit?: string
  description?: string
  verified?: boolean
  createdAt?: DateValue
  updatedAt?: DateValue
}

export interface UserEquipment {
  id: string
  userId: string
  equipmentId?: string
  equipmentCatalogId?: string
  type?: EquipmentType
  brand?: string
  model?: string
  nickname?: string
  calibrationNotes?: string
  modifications?: string
  zeroReference?: string
  grindAdjustmentSystem?: string
  grindUnit?: string
  hasTimer?: boolean
  hasBluetooth?: boolean
  scaleResolutionGrams?: number
  scaleMaxWeightGrams?: number
  isDefault?: boolean
  isPublic?: boolean
  schemaVersion?: number
  createdAt?: DateValue
  updatedAt?: DateValue
  // Grinder catalog extensions
  catalogGrinderId?: string
  isCustom?: boolean
  isPrimary?: boolean
  defaultSetting?: string
  defaultForMethods?: string[]
  grinderMetadata?: {
    rpm?: number
    gear?: number
    burrSet?: string
    redClix?: boolean
  }
}

export interface BrewSetup {
  id: string
  userId: string
  name: string
  method: string
  brewerEquipmentId?: string
  grinderEquipmentId?: string
  scaleEquipmentId?: string
  kettleEquipmentId?: string
  filterEquipmentId?: string
  additionalEquipmentIds: string[]
  defaultGrindSettingRaw?: string
  defaultWaterSource?: string
  isDefaultForMethod?: boolean
  createdAt?: DateValue
  updatedAt?: DateValue
  schemaVersion: number
}

export interface EquipmentMapping {
  requirementId: string
  sourceEquipmentId?: string
  userEquipmentId?: string
  status: 'exact' | 'compatible' | 'substitution' | 'unknown' | 'incompatible'
  note?: string
}

export interface RecipeParameterOverride {
  field: string
  sourceValue?: unknown
  adaptedValue: unknown
  reason?: string
}

export interface BrewPlan {
  id: string
  userId: string
  sourceRecipeId: string
  sourceRecipeVersionId: string
  coffeeId: string
  coffeeLotId?: string
  activeBagId?: string
  setupId?: string
  equipmentMappings: EquipmentMapping[]
  parameterOverrides: RecipeParameterOverride[]
  adaptedSteps: RecipeStep[]
  adaptationType: 'exact' | 'equipment_substitution' | 'parameter_adjustment' | 'full_adaptation'
  status: 'draft' | 'ready' | 'used' | 'discarded'
  createdAt?: DateValue
  updatedAt?: DateValue
  schemaVersion: number
}

export interface RecipeEvaluation {
  id: string
  userId: string
  recipeId: string
  recipeVersionId: string
  brewAttemptId: string
  replicationId?: string
  achievedObjective?: boolean
  overallPreference: number
  recipeRating?: number | null
  executionEase?: number
  wouldRepeat?: boolean
  replicationType: 'exact' | 'adapted'
  changedFields: string[]
  comment?: string
  createdAt?: DateValue
  updatedAt?: DateValue
  schemaVersion: number
}

export interface BrewIssue {
  id: string
  userId: string
  coffeeId: string
  coffeeLotId?: string
  activeBagId?: string
  relatedAttemptId?: string
  relatedRecipeId?: string
  relatedRecipeVersionId?: string
  issueType: string
  title: string
  description: string
  desiredOutcome?: string
  status: 'open' | 'testing' | 'resolved' | 'closed_without_conclusion'
  visibility: 'public' | 'private'
  schemaVersion: number
  createdAt?: DateValue
  updatedAt?: DateValue
}

export interface AnalysisMethodVersion {
  id: string
  name: string
  version: number
  description: string
  thresholds: Record<string, unknown>
  adoptedAt: DateValue
  deprecatedAt?: DateValue
}

export type BrewMethod =
  | 'v60'
  | 'chemex'
  | 'kalita_wave'
  | 'aeropress'
  | 'french_press'
  | 'origami'
  | 'orea'
  | 'hario_switch'
  | 'clever_dripper'

export interface SystemRecipeStep {
  id: string
  order: number
  atSeconds: number
  endSeconds?: number
  action:
    | 'prepare'
    | 'rinse_filter'
    | 'add_coffee'
    | 'add_water'
    | 'pour'
    | 'bloom'
    | 'stir'
    | 'swirl'
    | 'wait'
    | 'close_valve'
    | 'open_valve'
    | 'attach_cap'
    | 'flip'
    | 'press'
    | 'drawdown'
    | 'add_bypass'
    | 'add_ice'
    | 'serve'
  title: string
  instruction: string
  targetTotalWaterG?: number
  waterAddedG?: number
  temperatureC?: number
  repetitions?: number
  optional?: boolean
}

export interface SystemRecipe {
  id: string
  slug: string
  schemaVersion: number

  title: string
  shortDescription: string
  method: BrewMethod
  brewerVariant?: string

  sourceType:
    | 'manufacturer_official'
    | 'roaster_guide'
    | 'championship'
    | 'creator_method'
    | 'normalized_adaptation'

  sourceName: string
  sourceAuthor?: string
  sourceYear?: number
  sourceReference?: string
  verificationStatus: 'verified' | 'normalized'

  doseG: number
  brewWaterG: number
  bypassWaterG: number
  roomTemperatureWaterG?: number
  iceG: number
  totalWaterG: number
  ratio: number

  temperatureC?: number
  secondaryTemperatureC?: number
  waterPpm?: number

  grindCategory:
    | 'extra_fine'
    | 'fine'
    | 'medium_fine'
    | 'medium'
    | 'medium_coarse'
    | 'coarse'
    | 'very_coarse'

  grindDescription: string
  filterType: string
  filterCount: number
  filterRinsed: boolean

  brewerOrientation?: 'upright' | 'inverted' | 'not_applicable'
  valveStartState?: 'open' | 'closed' | 'not_applicable'

  targetTimeMinSeconds: number
  targetTimeMaxSeconds: number

  servings: number
  difficulty: 'beginner' | 'intermediate' | 'advanced'

  sensoryProfile: string[]
  recommendedRoastLevels: Array<'light' | 'medium_light' | 'medium' | 'medium_dark' | 'dark'>
  recommendedProcesses?: Array<'washed' | 'natural' | 'honey' | 'anaerobic' | 'decaf' | 'any'>

  equipment: string[]
  steps: SystemRecipeStep[]
  adjustmentTips: string[]
  notes: string[]

  isSystemRecipe: true
  isEditable: false
  isPublished: true
  createdAt?: Timestamp | Date | string
  updatedAt?: Timestamp | Date | string
}
