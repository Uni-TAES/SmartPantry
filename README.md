# SmartPantry

SmartPantry is a household food management application developed for the TAES project. It helps users track pantry stock, discover recipes, generate meals with AI and manage a shared shopping list.

Built with Vue 3, TypeScript, Vite, Pinia, Tailwind CSS and shadcn-vue/Reka UI components.

## Features

- Mobile-first layout with responsive navigation and touch-sized controls.
- Household profiles with default servings, dietary lifestyles, allergies and excluded ingredients.
- Shared pantry with storage categories, quantities and expiration alerts.
- Barcode scanning, barcode image upload and manual product entry using Open Food Facts.
- Recipe discovery using Spoonacular, with missing ingredients added to the shopping list.
- AI Sous-Chef: select ingredients, set servings and preferences, generate an alternative and save recipes.
- AI-generated recipes are labelled with an `[AI]` title prefix.
- Recipe Book with collections, preparation counters and locally cached recipe details.
- Cook Mode with step navigation, timers and a meal completion summary to review pantry deductions or skip the stock update.
- Shopping list with purchased-item tracking and transfer to the pantry.
- JSON data export and import, including merge and overwrite options, in Settings.
- On supported touch devices, JSON export opens the system share sheet; otherwise it downloads the file, including on desktop browsers.
- An offline banner indicates connection loss; pantry and shopping list remain available after the app has loaded.
- Unknown routes display a 404 page.

## Requirements

- **Node.js 24.12 or later** is recommended for this project. The installed barcode library requires Node 24 or later; use a version that also satisfies the `engines` field in [package.json](./package.json).
- **Yarn Classic 1.22.x** (the project uses `yarn.lock`).
- Git and a current browser; Chrome or Edge is useful for Katalon testing.
- Internet access for product lookup, recipe discovery and AI generation.

Check your tools before starting:

```sh
node --version
yarn --version
git --version
```

Install Node from [nodejs.org](https://nodejs.org/) if needed. If Yarn is unavailable, install Yarn Classic with `npm install --global yarn@1.22.22`, then reopen your terminal. Use Yarn for project dependencies so that `yarn.lock` remains the shared lockfile.

## Local setup

### 1. Clone and install

```sh
git clone https://github.com/Uni-TAES/SmartPantry.git
cd SmartPantry
yarn install --frozen-lockfile
```

Repository access is required if GitHub asks you to authenticate. If you already have the repository, open a terminal in its root, where `package.json` is located.

### 2. Create the local environment file

Copy [.env.example](./.env.example) to **`.env.local`**, beside `package.json`.

Windows PowerShell:

```powershell
Copy-Item .env.example .env.local
```

macOS / Linux / Git Bash:

```sh
cp .env.example .env.local
```

Do this only if `.env.local` does not already exist, to preserve existing keys. Edit the new file:

```dotenv
VITE_OPEN_FOOD_FACTS_API_URL=https://world.openfoodfacts.org
VITE_GEMINI_API_KEY=your_gemini_api_key
VITE_SPOONACULAR_API_KEY=your_spoonacular_api_key
```

Replace the placeholder values with your own keys using the instructions below. You can leave a key empty while testing unrelated features; pantry, profiles and shopping list do not require Gemini or Spoonacular.

| Variable | Used for | Configuration |
| --- | --- | --- |
| `VITE_OPEN_FOOD_FACTS_API_URL` | Barcode product lookup | Keep the URL from `.env.example`; no API key is needed for these read requests. |
| `VITE_SPOONACULAR_API_KEY` | Recipe discovery and online recipe details | A key from the direct Spoonacular API. |
| `VITE_GEMINI_API_KEY` | AI Sous-Chef generation and regeneration | A Gemini API key from Google AI Studio. |

**Restart `yarn dev` after changing `.env.local`.** The filename must be `.env.local`, not `.env.local.txt`. Variable names are case-sensitive. Use the `VITE_` names above; the application does not read `GEMINI_API_KEY` or `SPOONACULAR_API_KEY` without that prefix.

### 3. Start the application

```sh
yarn dev
```

Open the **Local** URL printed by Vite, normally **https://localhost:5173**. Keep the terminal open; stop the server with `Ctrl+C`.

The development server uses a self-signed HTTPS certificate through `@vitejs/plugin-basic-ssl`, so your browser may show a certificate warning. For local development, follow your browser's procedure for trusting the development certificate. HTTPS is needed for camera access, particularly when testing from another device. Allow camera access when using the scanner, or choose manual entry/image upload instead.

The current application calls the APIs directly from the browser. **There is no separate recipe-generation backend to start and no port 3001 server in the current setup.**

### Testing on a phone

1. Connect the phone and computer to the same local network.
2. Run `yarn dev` on the computer. Vite is configured to listen on `0.0.0.0`, making the server accessible from other devices on that network.
3. Use Vite's printed **Network** URL. On Windows, you can also run `ipconfig` and find the IPv4 address of the active Wi-Fi or Ethernet adapter.
4. Open `https://<computer-ip>:5173` on the phone, replacing `<computer-ip>` with that address, for example `https://192.168.1.20:5173`. If Vite selected another port, use the port printed in the terminal.
5. Follow the phone browser's procedure for trusting the local self-signed development certificate. The camera scanner needs HTTPS and camera permission.

If the page cannot be reached, check that the computer's firewall allows the development server on the private network and that the network does not isolate devices. Keep Vite running while testing. The phone has its own browser storage, so complete onboarding there or import a JSON backup; the computer's pantry does not appear automatically.

## Getting the API keys

### Spoonacular: recipe discovery

1. Open the [Spoonacular Food API website](https://spoonacular.com/food-api) and register or sign in.
2. Open the [API Console](https://spoonacular.com/food-api/console).
3. Find your account's API key in the console/profile area and copy it.
4. Paste it after `VITE_SPOONACULAR_API_KEY=` in `.env.local`.
5. Restart `yarn dev`, add a few pantry ingredients and open **Recipes**.
6. Click **Find recipes** and open a result to check that recipe details load.

This application uses `api.spoonacular.com` directly, rather than RapidAPI authentication. Use a direct Spoonacular key. Check your account's current plan and quota: searches and detail requests consume API points, and the application reports the daily-limit error when the API returns HTTP 402.

For an initial search, use simple ingredient names such as `rice`, `eggs` and `milk`. The application sends pantry names to the API without translating them; product brands, long descriptions and names in other languages may reduce matching quality.

See the [official authentication and API documentation](https://spoonacular.com/food-api/docs#Authentication).

### Google Gemini: AI Sous-Chef

1. Sign in to [Google AI Studio's API Keys page](https://aistudio.google.com/apikey) with a Google account.
2. Use an existing key or create one in an available Google Cloud project. If needed, create/import a project using AI Studio's project controls.
3. Copy the generated key into `VITE_GEMINI_API_KEY` in `.env.local`.
4. Restart `yarn dev` and open **AI Sous-Chef** from the dashboard.
5. Select pantry ingredients, confirm the servings, optionally add cooking preferences and click **Generate recipe**.

The current service uses `gemini-flash-lite-latest`, configured in [src/services/gemini-recipe.ts](./src/services/gemini-recipe.ts). There is no `GEMINI_MODEL` environment setting. Availability, quotas and billing depend on the project/model; consult [Google's key setup guide](https://ai.google.dev/gemini-api/docs/api-key) and your AI Studio dashboard.

### Open Food Facts: barcode lookup

The existing URL is sufficient; no account or API key is required for the product read requests used here. Data comes from a community-maintained database, so some barcodes may be missing or have incomplete product information. Use the scanner's manual fallback when necessary. See the [official Open Food Facts API documentation](https://openfoodfacts.github.io/openfoodfacts-server/api/).

### API key handling

`.env.local` is ignored by Git, while `.env.example` contains only the variable names. Never commit real keys or include them in screenshots, exported logs or pull requests.

**`VITE_*` variables are included in browser code.** Ignoring `.env.local` prevents committing the file, but does not hide keys from users of a running app or a published build. This client-side setup is intended for the project's development/demo environment. A public deployment with private shared credentials needs a backend/proxy that keeps those credentials server-side. See [Vite's environment-variable documentation](https://vite.dev/guide/env-and-mode).

## First run and data storage

1. Complete onboarding by creating a household profile with servings and dietary preferences.
2. Add products to **Pantry**, including a storage location, quantity, unit and optional expiration date.
3. Use **Recipes** for Spoonacular searches or **AI Sous-Chef** for generation from selected products.
4. Save a recipe to **My Recipe Book**, optionally choosing or creating a collection.
5. Open its details and start **Cook Mode** when instructions and the required pantry ingredients are available.
6. After the last step, review the consumed quantities before confirming a stock update, or choose to skip it.

Profiles, pantry items, shopping list, recipes and collections are stored locally in the browser. There is no account-based synchronization between browsers/devices. Data is specific to the origin: `http://localhost:5173`, `https://localhost:5173` and an address on another port have separate storage.

Use **Settings → Export data** for a JSON backup. **Import data** validates the file and offers merge or overwrite; export a backup before replacing existing data. Clearing browser site data or using a temporary/private browser session can remove the stored information.

Saved recipe details that have been cached locally can be used without API access. Recipe search, new AI generation, uncached details and remote images still need a connection. Local recipe storage does not make the entire website installable/offline-capable: opening or refreshing the application without a network depends on how its files are served or cached.

An installable PWA/service worker is planned as a future improvement; it is not implemented in the current version.

Generated recipes and name-based restriction checks have limited coverage. Review the ingredients and instructions yourself, particularly when allergies or dietary exclusions matter.

## Development commands

Run these from the repository root:

| Command | Purpose |
| --- | --- |
| `yarn dev` | Start the development server. |
| `yarn test` | Run Vitest in watch mode. |
| `yarn test --run` | Run all unit/component tests once. |
| `yarn type-check` | Check TypeScript and Vue types. |
| `yarn lint` | Check the code with Oxlint. |
| `yarn build` | Run type-checking and create the production build in `dist/`. |
| `yarn preview` | Serve an existing production build locally; use the URL printed in the terminal. |

To run only the Sous-Chef tests:

```sh
yarn test --run src/pages/__tests__/SousChef.spec.ts
```

Before submitting a code change:

```sh
yarn test --run
yarn type-check
yarn lint
yarn build
```

The test suite includes mocked API responses; those mocked tests do not require real keys or consume API quota. Manual recipe searches and AI generation do use the real services.

Husky runs lint checks for relevant staged changes before committing, and type-checking plus tests before pushing. The pre-push hook rejects a checkout containing both `yarn.lock` and `package-lock.json`; use Yarn consistently.

### Katalon acceptance tests

Browser acceptance tests live in the separate [SmartPantry---Test repository](https://github.com/Uni-TAES/SmartPantry---Test).

1. Follow that repository's setup instructions and open its project in Katalon Studio.
2. Start this application with `yarn dev`.
3. Set the Katalon execution profile's `G_APP_URL` to the exact application URL, normally `https://localhost:5173`.
4. For Sous-Chef tests that intercept Gemini requests, the app still needs a nonempty `VITE_GEMINI_API_KEY`; a dummy value is sufficient only for those mocked scenarios. Restart Vite after setting it.
5. Run the desired feature or test suite. An internet connection and real keys may be needed for scenarios that do not mock their provider.

Katalon Studio execution and command-line Runtime Engine execution have different activation requirements; check the installed product's license before using `katalonc`.

## Troubleshooting

| Problem | What to check |
| --- | --- |
| Recipe service is not configured | Set `VITE_SPOONACULAR_API_KEY` in the root `.env.local`, then restart Vite. |
| No recipes found | Try simple English ingredient names, check the active profile's restrictions and retry with fewer ingredients. |
| Generate recipe is disabled | Select an ingredient, use a positive integer serving count, keep an active profile and configure `VITE_GEMINI_API_KEY`. |
| Gemini generation fails | Check the key, project access/quota and connectivity. In DevTools → Network, inspect the `generateContent` response; redact the key before sharing diagnostics. |
| Spoonacular daily limit reached | Check the account's quota and wait for its reset or review the plan. Repeated retries still consume requests when accepted by the API. |
| Camera unavailable | Use HTTPS, check browser camera permission and whether another application is using it. Manual entry/image upload remain alternatives. |
| Data appears to be missing | Check the protocol, hostname, port, browser profile and private-browsing mode before importing a backup. |
| Saved recipe fails offline | Ensure complete details were cached while online; an uncached recipe still needs the provider. |
| Tests cannot open the app | Keep `yarn dev` running and match Katalon's `G_APP_URL` to Vite's printed URL, including HTTPS and the actual port. |
| Key changes do not take effect | Stop and restart Vite. For production, rebuild after changing environment variables. |

## Project layout

```text
src/
  adapters/       Recipe provider integration and response mapping
  assets/         Images and global styles
  components/     Shared UI and feature components
  composables/    Reusable Vue state and workflows
  lib/            Ingredient matching, units, data transfer and other utilities
  pages/          Application screens
  router/         Routes and navigation guards
  schemas/        Zod validation schemas
  services/       External API requests and recipe repository
  stores/         Pinia state and local persistence
  types/          Shared TypeScript types
  utils/          Small shared helpers
.husky/           Git checks
.env.example      Environment variable template
vite.config.ts    Vite, HTTPS and Vitest configuration
```

Unit/component tests are colocated in `__tests__` directories. For editor support, use [VS Code](https://code.visualstudio.com/) with [Vue - Official](https://marketplace.visualstudio.com/items?itemName=Vue.volar).
