# Trivia deployment

The production app is [trivia.avisra.com](https://trivia.avisra.com). Its Azure Static Web Apps hostname is [thankful-plant-03f11e20f.6.azurestaticapps.net](https://thankful-plant-03f11e20f.6.azurestaticapps.net).

The source repository is [avisra/TriviaApp](https://github.com/avisra/TriviaApp), with production deployments from `main`. The existing Azure deployment credential is stored in the repository's Actions secret `AZURE_STATIC_WEB_APPS_API_TOKEN_THANKFUL_PLANT_03F11E20F`; its value is never part of the app or source code.

## Release workflow

`.github/workflows/azure-static-web-apps-thankful-plant-03f11e20f.yml` runs on pushes to `main`, same-repository pull requests, and manual dispatch. Pull requests from forks do not receive a deployment job. Closing a same-repository pull request removes its preview environment.

Each deployment:

1. Checks out the source and sets up Node.js 22.
2. Installs the lockfile with `npm ci`.
3. Runs `npm test` for the game/session tests and full question-bank validation.
4. Runs `npm run build` for content validation, TypeScript, the production PWA, and hosting configuration.
5. Uploads the already-built `dist` directory using `Azure/static-web-apps-deploy@v1` with `skip_app_build: true`.

Use `npm test` and `npm run build` locally before pushing a release. `npm audit` checks the dependency lockfile against the current advisory database. The Workbox-specific `glob` override keeps its build dependency patched without changing unrelated dependency trees.

## Hosting configuration

The root `staticwebapp.config.json` is the source of truth for Azure routes, MIME types, and cache headers. `scripts/copy-hosting-config.mjs` includes it in `dist` after every production build so the prebuilt deployment contains the configuration.

Hashed files under `/assets/` can be cached indefinitely. The document, manifest, service worker, and registration script revalidate so returning players can receive app updates. The PWA service worker provides offline access after the assets have been cached during an online visit.

## Verify production

After [GitHub Actions](https://github.com/avisra/TriviaApp/actions) reports a successful release:

- Open [trivia.avisra.com](https://trivia.avisra.com) over HTTPS and confirm the expected welcome screen and question count.
- Start a quick game, answer or skip, and continue to the results.
- Check category selection, multiplayer handoff, pause/resume, and the answer recap on a portrait phone or tablet.
- Refresh an existing installed/open app to let its service worker pick up the new build if it still shows an older release.

The verified personal Azure destination is Visual Studio Professional Subscription (subscription ID `4a7715ae-0b08-4182-b27c-73ad2363c64b`, tenant ID `c648bd79-05ee-4e0e-96d4-bddd0b302a08`). Trivia is the Static Web App `trivia` in resource group `trivia-rg`, with resource ID `/subscriptions/4a7715ae-0b08-4182-b27c-73ad2363c64b/resourceGroups/trivia-rg/providers/Microsoft.Web/staticSites/trivia`. Its verified default hostname remains `thankful-plant-03f11e20f.6.azurestaticapps.net`. The existing GitHub deployment credential continues to target this app; this documentation update does not change Trivia hosting, credentials, or DNS.
