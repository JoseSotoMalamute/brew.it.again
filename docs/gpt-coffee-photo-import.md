# GPT coffee photo import

This document describes the current source implementation. It does not assert that the new Firebase Function is deployed or production-tested.

## Runtime flow

1. An authenticated user chooses one JPEG, PNG, or WebP image up to 12 MB in **My coffees**.
2. The browser normalizes orientation, resizes the longest edge to 1600 px, and creates JPEG source and analysis copies.
3. The client uploads the analysis copy to `users/{uid}/coffee-imports/{sessionId}/analysis.jpg` in Firebase Storage.
4. The authenticated Callable `analyzeCoffeePhoto` in `southamerica-west1` verifies ownership, MIME type, and the 8 MB backend limit.
5. The Function calls the OpenAI Responses API with `gpt-5.6-luna`, one high-detail image, `store: false`, no tools, no streaming, no automatic SDK retries, and at most 900 output tokens.
6. OpenAI Structured Output is parsed and validated with the Zod schema in `functions/src/coffeePhotoSchema.ts`.
7. The Function returns a draft and deletes the temporary object in `finally`; the client also attempts cleanup defensively.
8. The user reviews and edits every field, then explicitly saves or discards the draft.

The saved coffee currently keeps a compact normalized source image in its Firestore record or no image. Full-resolution originals, a separate final Storage object, background removal, and generated product images are not implemented.

## Local development

Use Node 22, install both lockfiles, and create the ignored local secret file:

```bash
npm ci
npm --prefix functions ci
cp .env.example .env.local
cp functions/.secret.local.example functions/.secret.local
npm run emulators
```

In a second terminal:

```bash
VITE_USE_FIREBASE_EMULATORS=true npm run dev
```

Never put `OPENAI_API_KEY` in a `VITE_*` variable. For production, configure it through the hidden Firebase prompt:

```bash
firebase functions:secrets:set OPENAI_API_KEY --project your-firebase-project-id
```

## Verification boundary

Unit tests cover explicit user triggering, editable draft mapping, file preparation, client secret exclusion, Storage rules, Function authentication/path checks, and Structured Output validation. A real model response and the deployed production path require a manual test with a valid server-side key; no such production test or deployment was performed during repository preparation.
