# Flow Space UI

Web dashboard of the Eta Flow Space platform (FlowSpace ETA24™): boiler room diagrams with live
values and alarms, device parameters and control, a map of the objects, and PDF reports.

## Stack

- **React 19** + **TypeScript**, built with **Vite**
- **DevExtreme 23.1** - UI components (grids, forms, popups, charts)
- **zustand** - auth and app settings stores
- **axios** - HTTP client
- **Leaflet** / **react-leaflet** - the objects map

## Development

Node.js 24 (`.nvmrc`; with nvm: `nvm use`), the same version the Docker build uses.

```bash
npm install --legacy-peer-deps
npm run dev            # http://localhost:3000
```

The dev server talks to the API on `http://localhost:3002`. That port is the developer SSH tunnel
(`../tunnel.sh` starts and stops it) to the production gateway, so **the dev UI works with production
data**: sign-in, device states, settings and reports are real.

To use a locally running API, set `VITE_API_HOST=http://localhost:3001` in
`.env.development.local` (or the environment) and restart Vite.

- Open the UI as `http://localhost:3000`, not `127.0.0.1`: the API only allows the `localhost` origin.
- Diagrams and their plugins (`/static/devices/<device code>/`) come from production too, so a local
  change in `../flow-space-statics` is not visible in the dev UI until it is deployed.
- To work on reports against a local `flow-space-reporting`, create `.env.development.local`
  (not committed) and restart `npm run dev`:

  ```bash
  VITE_REPORTING_HOST=http://localhost:8000/api
  ```

## Scripts

| Command             | Description                                                 |
| ------------------- | ----------------------------------------------------------- |
| `npm run dev`     | Dev server with hot reload on port 3000                     |
| `npm run build`   | Type check (`tsc -b`) and production build into `dist/` |
| `npm run lint`    | ESLint                                                      |
| `npm run preview` | Serve the production build locally                          |
| `npm run e2e`     | Smoke tests in a headless browser (see below)               |

## Smoke tests

A quick check that the site works, meant to be run after every deployment. The tests sign in, open a
diagram and its properties popover, the parameters tab, the map and the About page, fail on any browser
console error (Content-Security-Policy violations included), check the security headers and that `version.json`
matches the running version, and sign out.
They are **read-only**: they never change settings or send commands to the equipment.

Once per machine:

```bash
npx playwright install chromium                # the browser, into ~/.cache/ms-playwright
npx playwright install-deps chromium           # its system libraries (Linux / WSL); asks for the sudo password
```

The login is read from `.env.e2e.local` (git-ignored, like every `*.local` file):

```bash
E2E_LOGIN=...
E2E_PASSWORD=...
```

Run:

```bash
E2E_BASE_URL=https://eta24.ru:3000 npm run e2e   # production, after a deployment
npm run e2e                                      # the dev server (npm run dev); the header check is skipped
npx playwright test --ui                         # interactive: watch the steps, rerun one test
npm run e2e:report                               # report of the last run: screenshot and trace of a failure
```

The tests are in `e2e/`, the settings in `playwright.config.ts`; each run writes its report to
`e2e/playwright-report/` and the failure screenshots and traces to `e2e/test-results/` (both git-ignored).

The submenu regression checks in `e2e/menu.spec.ts` use the Весна-2 dashboard, whose diagram includes
linked meters. Set `E2E_MENU_PATH` to another dashboard with linked meters if the test account does
not have access to that object. Run them with `npx playwright test --project=smoke menu.spec.ts`.

The dashboard's «Отчеты» menu lists reports for all devices sharing the diagram. Each entry shows
the device name and report title without an extra submenu. Devices without reports are omitted;
a single-device diagram keeps the direct report list.
This requires the API's linked-device report metadata in `GET /api/devices/:deviceId`.

The map regression checks in `e2e/map.spec.ts` cover changing locality with a device popup open,
browser Back, saved selections, removed localities and keyboard selection on desktop, plus the
same popup/filter workflow on a phone. The account needs access to the Кирова boiler room in
Камское Устье and the Kazan objects. Run `npx playwright test --project=map`; each check creates
and signs out its own session.

The opt-in memory regression check replays cached dashboard responses for 100 accelerated updates
and compares DevExtreme event-handler counts in Chromium heap snapshots. It signs into its own
session, signs out afterward, and keeps raw snapshots in memory. Run it with
`E2E_MEMORY_AUDIT=1 npx playwright test --project=memory`. This checks retained template handlers;
it does not replace a long-running test on an affected user's browser and hardware.

The weather forecast checks use fixture forecast responses while the dashboard reads through
the existing API tunnel. They cover date selection, location-local times, expandable details,
refresh, scrolling and error recovery on desktop and phones. Run
`npx playwright test --project=weather`; each check signs out its viewing session.
Formatting and timezone cases run separately with
`node --test --test-isolation=none e2e/weather-forecast.test.ts`.

## Schema property order

Grouped property rows on the map and in the parameter form respect optional
numeric `ui.order` values on individual schema properties. Smaller values appear
first within each group; equal values retain their incoming order. Properties
without a finite numeric order follow the ordered fields in their existing order.
Group placement still uses the separate `ui.groups[].order` setting.

All device schemas reserve order 0 for `isConnected` and 1 for `timestamp`,
placing them first in the device's first property group.

Weather schemas use 10–80 for description, temperature, humidity, pressure,
wind speed, wind direction, gusts and provider icon. Set the wind orders on
the individual `WeatherWindModel` properties. This controls display regardless
of JSON key order in incoming states. Existing editor visibility is preserved;
diagram popovers retain their explicit SVG `data-state` property lists.

## Dialog headers

Weather forecasts, emergency logs, graphs and JSON views share `AppDialogTitle` in
`src/components/dialogs/app-dialog-title/`. It renders the title, optional device name (with ID for
admins), menu and close control. Supply `fallbackSubtitle` for a dialog without a device, such as
«Все устройства», and `onClose` to keep popup references in the caller. Extra controls go in
`actions`; `GraphDialogTitle` owns the graph parameter selector and its context.
Additional text lines go in `children`; the JSON state view uses this for its poll timestamp,
reserving the line before the state arrives so the popup measures the correct header height.
Shared styles truncate long captions and device names while keeping the menu controls accessible.

## Build and deployment

The production image (`Dockerfile.ui`) builds the app and serves `dist/` with nginx (`nginx.conf`).
The gateway in front of it (`../nginx.conf`) serves the UI and the API on one address
(`https://eta24.ru:3000`), so a production build calls the API on its own origin.

```bash
docker compose up -d --build eta-flow-space-ui     # from the repository root
```

- **Version:** `vite.config.ts` generates it at build time
  (`v.<package.json version>.<YYYYMMDD-HHMMSS Moscow time>[-<git commit>]`); it is shown on the About page.
  The commit is missing in the Docker build, which has no `.git`.
- **Caching:** `index.html` is revalidated on every load, while the hashed bundles in `assets/` are cached for a
  year. A tab opened before a deployment still asks for the old lazy chunks; when one is gone, `src/main.tsx`
  reloads the page once to pick up the new build.
- **New-version notice:** the build also writes `version.json` (the same version). An open tab checks it every
  5 minutes and whenever it comes back into view; after a deployment it shows "Доступна новая версия приложения"
  with an "Обновить" button (`src/components/new-version-notice`). nginx serves `version.json` uncached.
- **Security headers:** a location with its own `add_header` in `nginx.conf` does not inherit the server-level
  ones, so they are repeated there. The Content-Security-Policy is sent by the gateway (no `eval`, no inline or
  foreign scripts).

## Diagrams

A device's diagram (mnemoschema) is an SVG with a plugin script and stylesheet, kept in
`../flow-space-statics/devices/<device code>/` and loaded at run time. Elements with a `data-state` attribute show
values from the device state and open the properties popover on click. Files are fetched with the hash from
`../flow-space-statics/manifest.json` as a cache buster, so run `generate-manifest.sh` there after changing them.

## Project Structure

```
flow-space-ui/
├── src/
│   ├── components/      # Shared components and dialogs (graphs, emergency log, ...)
│   ├── constants/       # API routes, app routes, navigation, icons, constants
│   ├── contexts/        # Auth and settings stores, data access (app-data/), emergency polling
│   ├── helpers/         # State formatting, data schema helpers, map helpers
│   ├── layouts/         # Side navigation layout, single card layout (sign-in)
│   ├── models/          # Types
│   ├── pages/           # Dashboard (diagram, parameters, control), map, reports, about, sign-out
│   ├── services/        # Alarm sound mute manager
│   ├── themes/          # DevExtreme theme
│   ├── utils/           # Dialogs, notifications, Excel export
│   ├── app.tsx          # Providers and the hash router
│   └── main.tsx         # Entry point
├── e2e/                 # Smoke tests (Playwright)
├── Dockerfile.ui        # Production image: build, then nginx
├── nginx.conf           # nginx config of the UI container
├── playwright.config.ts # Smoke test settings
└── vite.config.ts       # Build config, build-time version
```
