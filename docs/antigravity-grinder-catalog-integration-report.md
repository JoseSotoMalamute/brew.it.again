# Integration Report: Coffee Grinder Catalog in `brew.it.again()`

This report outlines the technical design, architectural extensions, database schema, user interface components, and verification details of the coffee grinder catalog integration into the personal equipment management system of **`brew.it.again()`** (`https://brewitagain.web.app`).

---

## 1. Architectural Overview & Data Model

To support advanced configuration fields for catalog grinders while remaining backwards-compatible with existing recipe step parameters, the `UserEquipment` entity has been extended.

### extended `UserEquipment` Interface:
- `catalogGrinderId`: Identifies the static grinder catalog item.
- `isCustom`: Flag to indicate whether the grinder is a user-written custom model.
- `isPrimary`: Denotes the user's primary grinder.
- `defaultSetting`: String snapshot of the formatted default setting.
- `defaultForMethods`: Selected brew methods for which this grinder is the default choice.
- `grinderMetadata`: Includes structured metadata:
  - `rpm`: Variable RPM motor speed.
  - `gear`: Electronic gear selection.
  - `burrSet`: Selection of installed alternative burrs.
  - `redClix`: Comandante-specific thread spacing scale modifier.

### System Architecture Flow:

```mermaid
graph TD
    Catalog["Static Grinder Catalog (grinderCatalog.ts)"] -->|Search / Match| EqPage["Equipment Page (EquipmentPage.tsx)"]
    EqPage -->|Configures & Saves| Firestore["Firestore (userEquipment)"]
    Firestore -->|Queries| RecipeBuilder["Recipe Builder (RecipeBuilderPage.tsx)"]
    Firestore -->|Queries| Register["Registration Page (RegisterPage.tsx)"]
    RecipeBuilder -->|Saves Equipment Requirement| DBRecipe["Firestore (recipes & versions)"]
    Register -->|Logs Coffee cup with snapshot| DBCafeLogs["Firestore (cafeLogs & brewAttempts)"]
```

---

## 2. Diacritic-Insensitive Search & Alias Resolution

Search input is sanitized to provide a highly tolerant matching experience across diacritics, accents, and aliases. The search engine normalizes all characters:
- Strips accents (e.g. `Specialità` $\rightarrow$ `Specialita`).
- Removes non-alphanumeric characters, whitespace, and hyphens (e.g. `1Zpresso K-Pro` $\rightarrow$ `1zpressokpro`).
- Checks queries against name, model, and custom alias lists (e.g. `df64 ii` matches the alias array `["df64 v2", "df64 gen 2", "df64 ii"]`).

---

## 3. Dynamic Form Configurator

The configuration UI dynamically adapts to the selected grinder’s unique adjustment properties based on its `settingSchema`:

- **Stepped Clicks**: Number input for clicks. For Comandante C40, a "Red Clix" toggle is offered. If checked, click numbers are adjusted transparently to represent the fine pitch thread. Zero reference and calibration notes are captured.
- **Micro & Macro Dials**: Renders twin fields for macro and micro levels (e.g., Baratza Vario/Sette), consolidating them into a single string (e.g. `13E`).
- **Numeric & Stepless Dials**: Numeric text input field.
- **Name Steps**: Text input for text-based scales (e.g. Wilfa Svart Aroma: "AeroPress").
- **Dose Control**: Inputs for timer seconds or dosage weight depending on configuration.
- **Speed & Gear Inputs**: RPM speed control and electronic gear selectors for premium electric models.
- **Custom Burr set notes**: Custom burr selection is enabled for grinders with known variations (e.g. SSP Red Speed, Core, Ultra).

---

## 4. Equipment Configurations (Brew Setups) Management

To allow users to maintain their configurations:
- **Edit brew setups**: Renders an edit drawer/form in `src/pages/BrewSetupsPage.tsx` populated with the configuration's current brewer, grinder, scale, kettle, filter, setting, water source, and default checkboxes.
- **Delete brew setups**: Integrates a "Delete" action invoking a newly added database operation `deleteBrewSetup` in `src/features/recipes/repository.ts`.

---

## 5. End-to-End Log Snapshotting

To ensure historical data integrity, logged cups and attempts preserve a static snapshot of the grinder used at the time of brewing.
- **Recipe Version parameters**: Grinder specifications are replicated from `equipmentRequirements` to the version's `parameters` (`grinderBrand`, `grinderModel`, `grindSettingRaw`) at creation time to support existing database views.
- **Register page pre-population**: If the cup is logged via a brew setup, the grinder selection is automatically populated. The selected grinder ID is resolved reactively to prevent cascading React renders.

---

## 6. Verification & Test Coverage

### Automated Test Suite (`tests/grinderCatalog.test.ts`):
A dedicated unit test file verifies:
1. Static loading of exactly 60 grinders (30 manual, 30 electric).
2. Diacritic stripping and query normalization.
3. Case-insensitive name, model, and alias matching (e.g. `specialita`, `df64 ii`, `1zpresso`).

### Test Execution Output:
```bash
vitest run tests/grinderCatalog.test.ts

 ✓ tests/grinderCatalog.test.ts (5 tests) 3ms
 Test Files  1 passed (1)
      Tests  5 passed (5)
```

All 141 tests in the `brew.it.again()` project pass successfully. Production builds compile and package cleanly without errors.
