# Privacy notice

This notice describes the data behavior represented by the public brew.it.again() source code and production web application. It is not a promise that third-party services never change their own terms or processing practices.

## Data handled by the application

Depending on the features a person chooses to use, the application can process:

- Firebase Authentication identifiers and basic profile information;
- coffee inventory, recipes, equipment, preparations, ratings, experiments, and preferences;
- profile, relationship, invitation, reaction, comment, collaboration, and moderation records;
- coffee-label photographs selected by the user; and
- technical request metadata produced by Firebase, Cloudflare, OpenAI, and hosting infrastructure.

Users choose visibility for supported records. Public profiles, coffees, recipes, preparations, ratings, reactions, and other explicitly public community records can be read by anyone. Private records are limited by Firebase Security Rules to their owner or an administrator where moderation requires it.

## Coffee-photo analysis

Photo analysis runs only after an explicit user action. A prepared image can be sent through an authenticated server endpoint to OpenAI for structured label extraction. The request uses `store: false`; the returned fields remain an editable draft and are not saved until the user confirms them. Server code does not log the image, authentication token, or OpenAI key.

The versioned backend implementation is a Firebase Callable that uses temporary owner-scoped Storage. Deployment operators must verify that the production path matches this notice and must never expose the OpenAI key to the browser.

## Service providers

The application uses Firebase/Google Cloud for authentication, database, hosting, and configured backend services. The optional analysis path uses OpenAI. External purchase links are operated by their respective websites and have separate privacy practices.

The project does not include advertising trackers and does not sell user data in the represented source code.

## Retention and user control

Users can edit or remove supported owner-controlled records through the application. Some published, collaborative, moderation, integrity, or derived records are intentionally immutable or retained according to the rules documented in the repository. Temporary analysis objects in the Firebase Callable path are deleted after processing, including error paths.

Production operators should define retention and account-deletion procedures appropriate to their jurisdiction before expanding public use. Do not place production exports, private photographs, credentials, or personal support requests in this public repository.

## Security and requests

Security vulnerabilities must be reported privately according to [SECURITY.md](SECURITY.md). For a privacy or deletion request, contact the repository owner without posting personal data publicly; a private channel should be established before sharing account details.

This notice should be updated whenever data collection, visibility, providers, or production backend behavior changes.
