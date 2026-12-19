# Diagram renderer

Renders a mnemoschema (`flow-space-statics/devices/<site>/mnemo-schema.svg`) with real device states applied the way
the UI applies them (ru-RU numbers with units from the data schemas, enum texts, colorizers, `data-state-eval`), so a
diagram change can be checked as a picture before it is deployed. Previews go to `.previews/` (git-ignored).

Setup once: `npm install` (Playwright; it uses the Chromium headless shell in `~/.cache/ms-playwright`).

```bash
# latest stored state of every device of a site (production database, read-only, through the SSH tunnel)
../../flow-space-reporting/.venv/bin/python fetch_states.py tsarevo1-boiler-room tsarevo1-boiler-room-states.json
# whole diagram, or a crop given as fractions x0,y0,x1,y1
node render.js tsarevo1-boiler-room tsarevo1-boiler-room-states.json ../../.previews/tsarevo1.png 1.5
node render.js tsarevo1-boiler-room tsarevo1-boiler-room-states.json ../../.previews/tsarevo1-km5.png 3 0.7,0.45,0.95,0.7
# render an older diagram: STATICS=<folder with devices/*> node render.js ...
# info icon offsets from their block frames (Весна-1 reference: 7.35 from the right, 5.92 from the top)
node measure.js tsarevo1-boiler-room
# regenerate flow-space-statics/manifest.json after changing statics
bash gen-manifest.sh
```

## Interactive local web app

Run the normal dashboard with one device's SVG, schema, CSS and optional JavaScript served from
the workspace. The API and other diagrams continue through the existing tunnel on **3002**.
This works in an ordinary browser without Playwright request overrides or production deployment.

From the repository root:

```bash
bash .tools/diagram-renderer/local-app.sh start tsarevo2-boiler-room
bash .tools/diagram-renderer/local-app.sh status
bash .tools/diagram-renderer/local-app.sh logs
bash .tools/diagram-renderer/local-app.sh stop
```

Use another device code to preview its files instead. Open **http://localhost:3000** and select
the device normally; Tsarevo-2's direct URL is **http://localhost:3000/#/dashboard/device/4**.
Only one preview runs at a time. `start` refuses an occupied port or an existing preview;
it does not stop another app. `stop` is safe to repeat.

Requirements: **Node.js 24+**, installed `flow-space-ui` dependencies, Bash, `curl`, `ss`, Linux
user systemd, and the existing API tunnel at **http://localhost:3002**. The chosen device directory
must contain `mnemo-schema.svg` and `data-schema.json`; CSS and JavaScript may be absent.
The helper sets `VITE_API_HOST` for its own process without editing environment or application files.

`local-app.sh` recreates the transient user service **eta-flow-space-diagram-preview.service**,
using the current Node executable and absolute checkout paths. The service keeps running after the
invoking shell/chat ends and restarts on failure. It is not enabled at boot; `stop` removes the
transient unit, while these source files remain reusable. Startup checks the API manifest and waits
for the local diagram to respond; a failed readiness check stops only the service it just created.

`local-app.mjs` uses the existing Vite configuration. A development-only transform directs diagram
static requests to the local app; middleware serves the selected device's files and calculates
fresh manifest hashes, while a proxy forwards other static requests to the tunnel. Saving selected
diagram files reloads open previews. It does not modify the tracked manifest, diagram or UI source.
Logs are available through `logs` or `journalctl --user -u eta-flow-space-diagram-preview.service`.
To run in the foreground, use `node .tools/diagram-renderer/local-app.mjs <device-code>`.

## Component dimensions

The [component standard](../../.docs/mnemoschema-components.md) and
[`component-standard.json`](component-standard.json) record the Kirov/Gagarin/
Komarova/Spring-2 equipment family and the accepted defaults: readings/setpoints
**9 px**, emergency-tile captions **7 px**, all other text **10 px**. Set the root SVG
font size to 10 px and use explicit overrides for those roles and the weather exception
below. Multiline captions use at least 12 units between baselines. The version 2 JSON profile records these values
under `font`; Nurlat-5 is the current typography example. Sensor-reading frames default
to **55 × 12** (`instrument.width` / `instrument.height`), centered on their value and
connection stem. Keep the 9 px value font and adjust neighbouring clearances as needed.
Boiler bodies default to **65 × 70**, burners to **40 × 30** and pump frames to **27 × 27**.
Resize around existing centers and update attached pipe endpoints; flames remain 18 × 27.
Stroke widths use the nearest of **1 / 0.5 / 0.25**; emergency-tile borders always use
**0.5**. Component radii default to **10**, with burner corners **5**, junction dots
**1.5** and pump-frame corners **3**. Existing reference SVGs retain their current
values until an update is requested.

Unconnected pipe crossings use **Nurlat-5-style curved bridges**, with defaults
under `pipe.crossingBridge`: **10-unit span**, **6-unit control offset** and
**3-unit visible rise**. Straight runs remain `<line>` elements; the short curve
uses `<path>` with no fill or pointer events. Follow the
[crossing guide](../../.docs/mnemoschema-components.md#pipe-crossings) for both
orientations, exact endpoint joins and the distinction from connected junctions.

Weather uses the existing Nurlat-5 station artwork with black **0.5-unit** strokes,
a **27 × 27** transparent hitbox and **8 px** text: temperature above a description
wrapped to two lines. The profile's `weather` section records header-relative offsets,
hitbox geometry, text/clip dimensions and missing-data opacity. Follow the
[weather station guide](../../.docs/mnemoschema-components.md#weather-station) for
the shared 65-unit description width, site-specific translations, bindings, controller ownership and browser checks.

Water tanks/vessels default to **32 × 80**, with **10-unit top corners**, a flat
bottom and solid **#0083CD** fill driven by level (0–100%). Nurlat-5 is the first
implementation; its complete tank artwork is a shared SVG definition instantiated
with `<use>`. Tanks display graphical fill only; nearby regular instruments own
numeric readings and sensor diagnostic colours. Missing levels leave tanks empty.
The component guide documents clipping, inherited level styling and instance bindings. Actuated valves use a **16 × 10** bow-tie, an **11-unit** stem and an
**8 × 8** square actuator, without an enclosing frame. The `tank` / `valve` profile
entries and component guide specify their strokes, offsets and rotation conventions.
Valve bodies use a single path for all lobes, including the third port of a mixing
valve. `valve.bodyPath` / `valve.threeWay.bodyPath` record Nurlat-5's local geometry.
Keep stem/actuator paths in one group and verify the whole assembly's hover in the UI;
see [unified valves](../../.docs/mnemoschema-components.md#unified-valve-bodies-and-three-way-valves).

Shared panel wording is stored under `labels`; the boiler-room other-parameters heading
uses `labels.otherParameters`.

Audit native dimensions, typography and ancestor scales:

```bash
# from the repository root; an optional CSS selector limits the output
node .tools/diagram-renderer/measure-components.mjs nurlat-5-boiler-room \
  '#boiler-1-frame,#network-pump-1-frame,#TE9-frame,#TE9-value,#connection-frame'
node .tools/diagram-renderer/measure-components.mjs kirov-boiler-room \
  '#boiler-1-frame,#network-pump-1-frame,#tempOutNet-frame,#tempOutNet-value,#connection-frame'
```

This helper uses the UI's installed `@playwright/test` and its default Chromium resolution.
It reads local SVG/CSS files, launches a disposable browser, and writes JSON to stdout;
it does not change files, authenticate, query device state or contact controllers.
The SVG is measured at native size. The report includes local and effective bounds,
effective font/stroke sizes, and the element/ancestor transforms that produced them.
No `data-state` values are applied, so measurements describe the initial static artwork.
Use the application browser checks for actual readings, state-dependent styling and UX.
