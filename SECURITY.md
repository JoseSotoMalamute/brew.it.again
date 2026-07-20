# Security policy

## Supported version

Security fixes are applied to the current `main` branch and the production deployment at <https://brewitagain.web.app>.

## Reporting a vulnerability

Use GitHub's private vulnerability reporting for this repository:

<https://github.com/JoseSotoMalamute/brew.it.again/security/advisories/new>

Do not publish API keys, authentication tokens, private user data, exploit details, or screenshots containing personal information in a public issue. Include the affected component, reproduction steps, impact, and a safe proof of concept in the private report. The maintainer will validate the report before coordinating a fix and disclosure.

For non-security bugs, use a normal GitHub issue without personal or production data.

## Secret classification

- Firebase Web configuration (`VITE_FIREBASE_*`) identifies the public client and is expected to be visible in the browser. Access to user data is controlled by Firebase Authentication, Security Rules, API restrictions, and allowed web origins.
- `OPENAI_API_KEY`, service-account credentials, Firebase ID tokens, invitation tokens, production exports, and local environment files are confidential. They must never be committed, placed in `VITE_*` variables, logged, or shared in screenshots.
- Production server secrets belong in the hosting provider's encrypted secret store. Local secrets belong only in ignored `.secret.local` or `.dev.vars` files.

If a confidential credential is exposed, revoke or rotate it at the provider first, review access logs, remove it from the current tree and history when appropriate, and then resolve the GitHub alert with an accurate reason.

## Security boundaries

Firestore and Storage rules are the final authorization boundary for Firebase data. Server endpoints must independently verify Firebase ID tokens, constrain payload size and type, avoid logging user content or credentials, and restrict browser origins. AI output is untrusted draft data until the user reviews and confirms it.

See [PRIVACY.md](PRIVACY.md) and [docs/SECURITY_MODEL.md](docs/SECURITY_MODEL.md) for the data and application security model.
