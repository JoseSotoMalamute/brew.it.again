# brew.it.again()

```text
while not perfect:
    brew.it.again();
```

brew.it.again() is a version-control and experimentation platform for specialty-coffee recipes. It connects coffees, equipment, recipe versions, preparations, ratings, comparisons, and the decisions that lead to a better next cup.

**Live application:** https://brewitagain.web.app
**OpenAI Build Week track:** Apps for Your Life

**Security:** [responsible disclosure](SECURITY.md) · **Privacy:** [data handling and visibility](PRIVACY.md)

## Overview

Coffee enthusiasts regularly change beans, grinders, methods, temperatures, ratios, and techniques. Ordinary recipe notes record the latest instructions but often lose the relationship between a change and its result.

brew.it.again() treats each recipe as an evolving hypothesis. A recipe can be copied, adjusted, evaluated, compared, and versioned while preserving its parent and root lineage. The same workflow records the coffee, bag, equipment, preparation, result, and the next change worth testing.

## Core capabilities

- Community coffee catalog, personal inventory, active-bag weight and calibration journey.
- Equipment profiles, a 60-model manual/electric grinder catalog, grinder-specific settings, and reusable brew setups.
- Recipe creation, publishing, versions, parent/root lineage, history, variants, and cross-method adaptations.
- Guided preparation, live timing, BrewPrint checkpoints and curves, and recovery of an interrupted local session.
- Separate cup, coffee, and recipe ratings; sensory notes; A/B experiments; version and preparation comparisons.
- Public profiles, follows, friendships, reactions, comments, invitations, shared brew sessions, and privacy controls.
- Shareable recipe, coffee, and brew cards generated in the browser.
- Spanish, English, and the optional Brew++ interface language.
- Installable PWA with a manifest, service worker, responsive UI, and offline shell assets.
- Source-code implementation of coffee import from a photograph with GPT-5.6 Luna and mandatory human review. This repository-preparation task did not deploy or production-test the new Firebase Function path.

## GPT-5.6 runtime integration

The repository implements an authenticated Firebase Callable Function named `analyzeCoffeePhoto` in region `southamerica-west1`. It uses the OpenAI Responses API and the exact model `gpt-5.6-luna` to extract coffee metadata from one visible bag label.

The browser validates the file, normalizes orientation, resizes the longest edge to 1600 px, converts it to JPEG, and uploads one temporary analysis image to a user-scoped Firebase Storage path. The Callable verifies authentication and ownership, validates type and size, downloads the image, and sends it to OpenAI with `store: false`, no tools, no conversation history, no automatic SDK retries, and a constrained Zod Structured Output. The backend validates the parsed result again and deletes the temporary object in a `finally` block.

The returned object is only an editable draft. Every field can be reviewed or changed in the existing coffee form, and nothing is written to Firestore until the user confirms. The user can preserve the normalized source image or save without an image. The current source does **not** implement background removal or a generated product cutout.

```mermaid
flowchart LR
  A["React PWA"] --> B["Temporary user-scoped Firebase Storage upload"]
  B --> C["Authenticated Callable: analyzeCoffeePhoto"]
  C --> D["OpenAI Responses API"]
  D --> E["GPT-5.6 Luna"]
  E --> F["Zod-validated structured draft"]
  F --> G["Human review and editing"]
  G --> H["Firestore coffee and bag records"]
  G --> I["Normalized source image stored with the coffee record"]
  C -. "always deletes analysis object" .-> B
```

The code and automated tests confirm this source implementation. They do not prove that the Callable is currently deployed or that the production OpenAI account is configured; production verification remains a manual submission task.

## How Codex was used

Codex was the primary engineering environment used to inspect, implement, test, and prepare brew.it.again(). Repository evidence documents Codex work across the React/TypeScript architecture, Firebase data access and rules, coffee and recipe domain models, recipe lineage and adaptation, equipment integration, guided brewing and BrewPrint, analytics and comparisons, tests, the runtime OpenAI path, and this public-repository preparation.

Codex accelerated repetitive implementation, cross-file type changes, rule/test coverage, compatibility checks, build diagnosis, and documentation. José Luis Soto retained the defining human decisions: the product concept, coffee-domain requirements and terminology, the philosophy that recipes evolve through versions, the user-control principle for AI output, UX priorities, prioritization, testing, and final acceptance.

## How GPT-5.6 was used

### Product and technical design

Repository reports attribute product architecture exploration, domain modeling, recipe-lineage design, human-editable AI workflows, uncertainty handling, technical planning, and prompt/schema design to GPT-5.6-assisted work. Those contributions supported implementation; they did not replace domain ownership or final human review.

### Runtime product feature

The runtime Function uses `gpt-5.6-luna` for multimodal extraction from one coffee-bag photograph. It returns a constrained object containing label usability, roaster, coffee name, origin, producer, lot, varieties, process, altitude, roast date, tasting notes, bag weight, uncertain fields, missing fields, and warnings. It does not adapt recipes, diagnose cups, search the web, or generate images.

## AI collaboration and attribution

| Contributor or tool | Verified contribution | What it did not own |
| --- | --- | --- |
| José Luis Soto | Product creator and coffee-domain owner; concept, product requirements, recipe-versioning philosophy, terminology, UX priorities, testing, prioritization, and final review. | Did not delegate product ownership or final acceptance to an AI tool. |
| Codex | Primary coding environment; application architecture, TypeScript/Firebase implementation, recipe and brewing workflows, validation, runtime OpenAI integration, and repository preparation documented in source and reports. | Did not independently conceive the product or replace human domain decisions. |
| GPT-5.6 | Product/technical design assistance and, through Luna, constrained multimodal label extraction at runtime. | Does not save data autonomously, make product decisions, adapt recipes, diagnose cups, browse the web, or generate product images. |
| Gemini Antigravity | Complementary Brew++ UI refinement, language-type compatibility, recipe-catalog contamination safeguards, selected UI fixes, and grinder-catalog/setup integration documented in the Antigravity reports. | Did not create the core architecture or pre-existing product functionality. |
| Other tools and libraries | React, TypeScript, Vite, Firebase, the OpenAI SDK, Zod, Vitest, Playwright, and related libraries provide the technical foundation. | They are technologies, not product authors. No background-removal library is currently installed. |

## Human-in-the-loop design

- GPT proposes structured data; it never writes a coffee automatically.
- The user reviews and can edit every extracted field in the normal form.
- Missing and uncertain fields remain visible and editable.
- The normalized source photograph can be kept as evidence or omitted.
- Model output is treated as a draft, not unquestionable truth.

## Technology stack

- React 19, React Router 7, TypeScript 5.9, and Vite 7.
- Tailwind CSS 3, local accessible UI primitives, React Hook Form, TanStack Query, and Zod 4.
- Firebase Authentication, Cloud Firestore, Firebase Storage, Hosting, and Firebase Functions v2.
- OpenAI JavaScript SDK 6, Responses API, and GPT-5.6 Luna.
- Vitest 4, Testing Library, Firebase Rules Unit Testing, and Playwright.
- Web App Manifest and a project-owned service worker for PWA behavior.

## Architecture

```mermaid
flowchart TB
  U["User"] --> P["React PWA"]
  P --> A["Firebase Authentication"]
  P --> F["Cloud Firestore"]
  P --> S["Firebase Storage"]
  P --> H["Firebase Hosting"]
  P --> C["Firebase Callable Function"]
  C --> S
  C --> O["OpenAI Responses API / GPT-5.6 Luna"]
  O --> R["Validated draft"]
  R --> X{"Human review"}
  X -->|confirm| F
  X -->|edit or discard| P
```

Firestore rules enforce ownership and visibility for domain records. Storage rules restrict temporary analysis uploads and owner-only coffee image paths. The OpenAI key is available only to Functions.

## Repository structure

```text
src/                 React application, domain types, services, analytics, and features
functions/src/       Firebase Callable Function and Structured Output schema
tests/               Unit, component, rules, and end-to-end tests
public/              PWA manifest, service worker, and browser-ready icons
design/              Editable project-owned brand source assets
docs/                Current integration notes and historical implementation reports
scripts/             Explicit migration and emulator seed utilities
firebase.json        Firebase services, hosting sites, and emulator configuration
firestore.rules      Firestore authorization and validation
storage.rules        Temporary and owner-scoped image authorization
```

Generated output such as `dist/`, `functions/lib/`, emulator exports, reports, caches, and dependencies is intentionally not versioned.

## Prerequisites

- Node.js 22 (required by the Functions runtime and suitable for the root Vite project).
- npm 10 or newer; both root and Functions use committed `package-lock.json` files.
- Java 17 or newer for the pinned Firebase CLI 14.27.0 Emulator Suite. Firebase CLI 15 will require Java 21.
- A Firebase project with a Web app, Google Authentication, Firestore, Storage, Hosting, and Functions.
- An OpenAI Platform project with access to `gpt-5.6-luna` and a server-only API key.
- A billing-enabled Firebase project for production Functions and external API access. Local emulators do not require production deployment.

## Local setup

```bash
git clone https://github.com/JoseSotoMalamute/brew.it.again.git
cd brew.it.again
npm ci
npm --prefix functions ci
cp .env.example .env.local
cp functions/.secret.local.example functions/.secret.local
```

Replace only the placeholders in the ignored local files. Configure the public Firebase Web values in `.env.local`; configure a development OpenAI key in `functions/.secret.local`. Then start either the web app alone:

```bash
npm run dev
```

or the local Firebase stack and Vite in separate terminals:

```bash
npm run emulators
```

```bash
VITE_USE_FIREBASE_EMULATORS=true npm run dev
```

The emulator seed is explicit and connects only to `127.0.0.1:8080`:

```bash
npm run seed:emulator
```

## Environment and secrets

`VITE_FIREBASE_*` values are public Firebase client configuration. They identify the Web app and are expected in the browser bundle; authorization is enforced by Authentication and Security Rules.

The production Firebase browser key must remain restricted to Firebase APIs and approved Hosting/development origins. Moving this public configuration to an environment variable does not make it secret because Vite embeds it in the browser bundle.

`OPENAI_API_KEY` is a server-only secret. Set it for production Functions with:

```bash
firebase functions:secrets:set OPENAI_API_KEY --project your-firebase-project-id
```

For the Emulator Suite, use the ignored `functions/.secret.local` file. **Never expose `OPENAI_API_KEY` through a `VITE_*` variable, browser bundle, Firestore document, screenshot, or committed file.**

## Running with emulators

`npm run emulators` starts Authentication (9099), Firestore (8080), Functions (5001), Hosting (5000), Storage (9199), and the Emulator UI (4000) for project `demo-cafelog`. Set `VITE_USE_FIREBASE_EMULATORS=true` for the browser to connect Auth, Firestore, Functions, and Storage to those local services.

The coffee-photo call needs a placeholder or development OpenAI key in `functions/.secret.local`. Do not use production user photographs or production exports in emulator data.

## Tests and validation

```bash
npm run lint
npm run typecheck
npm test
npm run build
npm --prefix functions run build
npm --prefix functions test
npm run test:rules
npm run test:storage-rules
npm run test:e2e
npm run test:e2e:emulator
```

Install Playwright Chromium once before end-to-end testing with `npx playwright install chromium`. The authenticated emulator suite is intentionally separate because it starts and seeds local Firebase services.

## Deployment

This section documents the sequence; do not run it without reviewing the target project and secret configuration.

```bash
# 1. Configure the server-side secret (interactive hidden prompt)
firebase functions:secrets:set OPENAI_API_KEY --project your-firebase-project-id

# 2. Build and deploy the Callable in southamerica-west1
npm --prefix functions run build
firebase deploy --only functions:analyzeCoffeePhoto --project your-firebase-project-id

# 3. Deploy database rules and indexes
firebase deploy --only firestore:rules,firestore:indexes --project your-firebase-project-id

# 4. Deploy Storage rules
firebase deploy --only storage --project your-firebase-project-id

# 5. Build and deploy the canonical Hosting site
npm run build
firebase deploy --only hosting:brewitagain --project your-firebase-project-id
```

The Callable export is `analyzeCoffeePhoto`; its configured region is `southamerica-west1`.

The Firebase Callable and Secret Manager require a billing-enabled Firebase project. Do not expose the feature publicly until its backend is deployed, the secret is configured server-side, and an unauthenticated request is rejected.

## Security and privacy

- Authentication is required by the Callable and by the temporary Storage path.
- Temporary analysis paths are scoped to `users/{uid}/coffee-imports/{sessionId}/analysis.jpg`.
- The browser and backend validate file type and size; the backend also verifies path ownership.
- Temporary analysis objects are deleted by the Function and defensively by the client.
- `OPENAI_API_KEY` remains server-side and all local secret files are ignored by Git.
- The Firebase Web API key is public client configuration, restricted by API and HTTP-referrer allowlists; it does not authorize access to user data.
- Requests send only the prepared image and output language; `store: false` is set on the OpenAI request.
- Private photos, emulator data, service-account credentials, and user exports must never be committed.
- AI output requires explicit human confirmation. Background removal is not currently implemented.

## Token-efficiency decisions

- One explicit user action creates one `gpt-5.6-luna` request.
- One browser-resized JPEG is sent, with no conversational history, tools, web search, or streaming.
- Structured Output is concise and capped at 900 output tokens.
- OpenAI SDK retries are disabled; the user decides whether to retry.
- `store: false` is enabled.
- Image normalization and final thumbnail preparation happen locally and use no OpenAI tokens.

## Known limitations

- Extraction quality depends on label visibility, focus, lighting, language, and layout; every field must be reviewed.
- The new Firebase Callable path is implemented and tested in source but was not deployed or manually verified in production during repository preparation.
- Background removal and a separate product-cutout choice are not implemented; users can keep the normalized source or omit the image.
- The normalized source image is stored as a small Firestore-compatible data URL rather than as an original full-resolution file.
- Rate control currently relies on authentication, bounded payloads, `maxInstances`, provider limits, and manual retry; there is no durable per-user quota.
- The editorial recipe and grinder catalogs may need continuing source review and updates. Product classifications are not manufacturer certifications.
- Production Firebase Functions and Storage usage may require billing and should be monitored.

## OpenAI Build Week

- **Track:** Apps for Your Life
- **Repository:** https://github.com/JoseSotoMalamute/brew.it.again
- **Live application:** https://brewitagain.web.app
- **Runtime model:** `gpt-5.6-luna`
- **Codex collaboration:** Codex was the primary engineering environment for implementation, validation, and repository preparation under José Luis Soto's product and domain direction.
- **Demo video:** provided through the Devpost submission; no placeholder URL is committed here.

The remaining manual submission checks are tracked in [`docs/openai-build-week-checklist.md`](docs/openai-build-week-checklist.md).

## License

Original project source is available under the [MIT License](LICENSE). Third-party names, methods, and dependencies remain subject to their own rights and notices; see [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).

## Trademark and data notice

Product, roaster, brewer, grinder, and manufacturer names belong to their respective owners. Their appearance is descriptive and does not imply sponsorship or endorsement. Grinder classifications are editorial categories used by brew.it.again(), not official manufacturer classifications. Users are responsible for having permission to upload and store photographs and coffee metadata.
