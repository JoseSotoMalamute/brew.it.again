# Antigravity Changelog

## Current session (Grinder Catalog & Setup Editing Integration)

### Added
- Integrated a comprehensive coffee grinder catalog of 60 items (30 manual and 30 electric models) in `src/data/grinderCatalog.ts` with brand, model, drive type, tier, supported uses, burr details, adjustment types, and setting schemas.
- Implemented accent-insensitive, diacritic-insensitive, and space-insensitive search normalization utilities (`normalizeSearchText` and `matchGrinder`) in `src/data/searchUtils.ts` supporting common brand aliases (e.g. "1zpresso", "specialita", "df64 ii").
- Redesigned the "Mi equipo" page (`src/pages/EquipmentPage.tsx`) to support a selection sub-flow for catalog grinders, featuring brand, tier, and use filters, as well as a dynamic configurator form based on `settingSchema` (numeric clicks, macro/micro dials, stepless adjust, RPM, gear selection, Red Clix toggles, and burr variations).
- Embedded grinder requirement mapping into the Recipe Builder (`src/pages/RecipeBuilderPage.tsx`) under Stage 4, allowing authors to select a saved grinder or input a custom model and prescribe suggested recipe settings.
- Added a dropdown selector for saved grinders in advanced cup logging (`src/pages/RegisterPage.tsx`), automatically populating the grind setting with user equipment defaults.
- Created a unit test suite in `tests/grinderCatalog.test.ts` to verify the 60 catalog items, search normalization, and alias matching.
- **Implemented editing and deleting capabilities for brewing setups** (`src/pages/BrewSetupsPage.tsx`), allowing users to modify existing configurations, toggle defaults, link equipment, and delete setups with visual confirmation.
- Added the `deleteBrewSetup` database operation in `src/features/recipes/repository.ts`.

### Changed
- Extended `UserEquipment` TypeScript interface in `src/types/index.ts` to support catalog references (`catalogGrinderId`, `isCustom`, `isPrimary`, `defaultSetting`, `defaultForMethods`) and advanced setting metadata (`rpm`, `gear`, `burrSet`, `redClix`).
- Updated recipe creation and versioning repository methods in `src/features/recipes/repository.ts` to mirror grinder requirements to version parameters (`grinderBrand`, `grinderModel`, `grindSettingRaw`) for backwards-compatible schema migration.
- Enabled the user equipment list loader in `RegisterPage.tsx` unconditionally to support logging cups manually without active brew sessions.

### Fixed
- Fixed ESLint `set-state-in-effect` violations in `RegisterPage.tsx` by refactoring the `selectedGrinderId` state into a reactive derived value using `useMemo` calculated from form fields.
- Fixed React test environment failures in `tests/equipment-page.test.tsx` by wrapping the component in a `LanguageProvider`.
- **Fixed unused variable compiler warnings** in `src/pages/RecipeBuilderPage.tsx` (`currentGrindSetting`, `matchedGrinderId`, `catalogItem`) by removing redundant local declarations.

### Validation
- Executed `npm run lint` -> Passed (0 errors, 4 warnings).
- Executed `npm run typecheck` -> Passed (0 compilation errors).
- Executed `npm test` -> Passed (141 tests successfully completed).
- Executed `npm run build` -> Passed (Production assets built successfully).

## Previous sessions

### Added
- Added validation checks inside `tests/systemRecipes.test.ts` to ensure system recipes never exceed 20 steps, don't exceed 300 characters per instruction, and don't contain prompt contamination terms.
- Added comprehensive unit tests in `tests/i18n.test.tsx` verifying:
  - Default Spanish language initialization.
  - Switch to English and persistence in `localStorage`.
  - Portaled `BrewPlusPlusOnboardingModal` activation, completion, cancellation, and persistence states.
  - Toggling of root level document class `.language-brewpp` and `data-language` attribute upon switching to/canceling Brew++.

### Changed
- Refactored component type signatures across `src/pages` (`ComparisonPage.tsx`, `InvitationPage.tsx`, `LoginPage.tsx`, `RecipeBuilderPage.tsx`, `ResultPage.tsx`, `SocialHubPage.tsx`) to import and strictly typecast language inputs using the `Language` type, resolving 18 TS compiler failures.
- Added a segmented button language selector in `SettingsPage.tsx` allowing users to swap between `es`, `en`, and `brewpp`.
- Replaced the navigation toggle button with a drop-down language selector in `AppLayout.tsx`.
- Centralized the Brew++ styling hook by setting `data-language` and `.language-brewpp` class on `document.documentElement` dynamically inside `LanguageProvider`.
- Redesigned the LandingPage hero layout in Brew++ using a structured line-by-line flex title and custom desktop grid columns (`minmax(0, 1.05fr) minmax(320px, 0.95fr)`) with an optimized `4.5rem` gap to avoid visual overlapping and overflows.
- Refined Brew++ translation catalogs across Navigation, Section Headers, States, Empty States, Confirmations, Versioning, and Explicaciones to follow cohesive C++ coding conventions.
- Formatted the homepage user greeting header with comment markers (`//`) when Brew++ is active.

### Fixed
- Fixed the Clever Dripper specialty recipe (`clever-hoffmann-water-first-250`) which was contaminated with 256 instruction steps containing prompt and formatting texts.
- Fixed `parse_recipes.py` regex steps parser so that it halts matching if it encounters subsequent markdown headers (`\n#`).
- Fixed eslint warnings in `tests/i18n.test.tsx` by removing unused imports (`QueryClient`, `QueryClientProvider`, `act`, `MemoryRouter`).
