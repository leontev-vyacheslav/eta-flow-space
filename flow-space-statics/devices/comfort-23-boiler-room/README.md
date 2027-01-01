# Котельная Комфорт-23

Registration was **reported applied by the user on 31 December 2026**; the
target database and live state have not been independently verified. Static
assets and the initial Node-RED B timestamp/weather flow remain prepared locally
and undeployed. Controller polling has not been configured or verified.

| Field | Prepared value |
| --- | --- |
| Device and flow code | `comfort-23-boiler-room` |
| Display name | `Котельная Комфорт-23` |
| Full supplied name | Блочно-модульная котельная Комфорт-AMK-2,3-ГД |
| Locality | `с. Верхний Услон` |
| Address | `село Верхний Услон` (no street address supplied) |
| Latitude, longitude | **55.742921, 48.977647** |
| PostgreSQL coordinate precision | Eight decimal places; supplied values retained exactly |
| List order | 14 |
| State TTL / history interval | 10 minutes / 10 minutes |
| Access | Existing `admin-boiler-watcher` and `boiler-watcher` accounts |
| Diagram selector | This device's own placeholder diagram |
| Prepared Node-RED owner / tab UID | B / `9f21270bdd564262` |
| Controller type | Unset pending hardware confirmation |

The shared [registration migration](../../../database/migrations/2026-12-31-add-verkhny-uslon-boiler-rooms.sql)
creates both rooms atomically, assigns IDs through the existing sequences, and
keeps their nearby map positions separate. It requires exactly one of each shared
watcher account. Identical reruns preserve metadata/timestamps and restore missing
location, diagram and access links. Conflicting flow, location or diagram identities
abort the transaction. Existing names, settings, flow UIDs and monitoring flags are
preserved. New devices inherit the database's normal enabled default.

Registration reruns preserve existing names. Apply the separate
[name-update migration](../../../database/migrations/2026-12-31-update-comfort-boiler-room-names.sql)
after registration to set both device and flow names to the latest short names.
It changes only names and the timestamps of rows that actually change, and is
safe to rerun. It passed 13 isolated PostgreSQL checks covering name updates,
idempotence, preservation and conflict rollback. The follow-up has not been
applied by Codex.

## Starter state and diagram

The [default data schema](data-schema.json) contains only `isConnected`, optional
`timestamp` (Unix milliseconds) and optional cached `weather`. The API supplies
connection status from collector-state availability; it does not test the PLC link.
The initial offline state has no timestamp or weather; the prepared collector
adds its execution time and optional cached weather. Editors
are read-only. Status and timestamp have property orders 0 and 1, followed by
the standard weather orders 10–80. Weather definitions, hidden editors, units and
chart metadata follow the existing ART City starter schema.

The [SVG](mnemo-schema.svg) and [scoped CSS](mnemo-schema.css) provide a neutral
placeholder with no invented equipment, readings or alarms. The canvas is
`0 4 736 485` (Spring-2 width/height, with this diagram's existing origin);
the header frame is `(4, 8)`, `728 × 70`, radius 10. It uses the
standard heading, date/time, top-right information icon, and the unchanged Nurlat-5
weather station artwork. Weather offsets match the shared profile: 27 × 27 hitbox
at `(13, 44)`, artwork at `(15, 45)`, 8 px temperature at `(45, 54)`, and 65 × 19
two-line description at `(45, 57)`. Missing weather stays blank and dimmed to 0.4.
The information popup orders connection status before timestamp; the weather popup
uses description, temperature, pressure, humidity, wind speed, direction and gusts.

## Node-RED B starter collector

Prepared tab UID: **`9f21270bdd564262`**, label `comfort-23-boiler-room`.
The [B export](../../../flow-space-nodered-b/flows.json) contains a 60-second
collector timer (starts after 5 seconds), explicit `collect-device-state`, inactive
state debug and independent `comfort-23-weather` instance (600 seconds,
starts after 30 seconds; output disconnected). The weather cache expires after
1800 seconds; state storage uses the registered TTL (default 600 seconds).

The collector stores only `timestamp` plus optional standard cached `weather`.
It neither reads a PLC nor publishes `isConnected`; the API adds that flag from
collector-state availability. Weather failures still permit timestamp storage,
while device-code/tab mismatches and storage failures reject the write. No PLC
values, alarm flags, controller model or gateway addresses are guessed.

Apply [the UID-link migration](../../../database/migrations/2026-12-31-link-comfort-nodered-b-flows.sql)
before deployment and wait for the device pool's normal five-minute refresh.
The existing shared `getWeatherStateFromCacheAsync` export must be available in
B's runtime. If the documented shared-helper refactor is still undeployed, include
that helper deployment and a B restart in the authorized deployment; importing
flow JSON alone does not reload helpers. Existing B Weather definitions and
settings are reused. See [B's deployment order](../../../flow-space-nodered-b/README.md#deployment-order).

## Verification — 31 December 2026

The shared migration passed **24 isolated PostgreSQL 17 checks**, covering exact
coordinates, both watcher links, idempotence, metadata preservation, missing-link
repair, conflict rollback and compatibility before the device-enabled migration.
Both schemas passed valid/invalid state fixtures, including the initial offline
state without timestamp/weather. Every SVG binding resolves against its own schema;
XML parsing and manifest hashes pass. The existing five UI data-helper tests pass.

The real local dashboard passed desktop and phone checks for both rooms using
intercepted synthetic responses only: placeholder, read-only parameter form,
connection popup, missing weather, zero/negative temperatures, long description
and weather/description popups. No browser errors or unexpected network requests
were observed. No production API, database or controller was contacted.
[Local preview and evidence](../../../.previews/2026-12-31-verkhny-uslon/README.md).

The new B flow work additionally passed **43 offline Node checks** and **13
isolated PostgreSQL UID-link checks**. All 218 pre-existing B nodes remain
unchanged. The all-B weather regression preserves its PLC assertions for schemas
that define PLC temperature and allows the two timestamp-only starter schemas.
[Flow report, importable tabs and collector code](../../../.previews/2026-12-31-comfort-b-flows/README.md).

## Next integration steps

1. Apply the name-update migration if needed, then the UID-link migration and
   wait for device metadata sync. Registration is already reported applied.
2. Deploy the prepared Node-RED B tab and updated schema/manifest after checking
   runtime helper availability and current editor drift, as described below.
3. Confirm controller model, gateway/protocol, connection settings, register map
   and equipment layout. Add confirmed PLC channels to the collector/schema and
   replace the equipment placeholder.
4. Verify actual collected state before registering alarm rules. No emergency row
   is prepared, avoiding connection-loss alarms before telemetry exists.

No numeric device/flow/location IDs, gateway addresses, PLC channels, equipment
counts or alarm rules have been guessed. These records need no table or ORM change.

## Canvas dimensions — 1 January 2027

Both Comfort diagrams use Spring-2's **736 × 485** viewBox dimensions. Their own
origin `(0, 4)` is retained rather than copying Spring-2's layout-specific
`(-98, 8)` origin. The header expands to 728 units with four-unit side insets;
its heading is at x=368 and the information icon moves to x=712, preserving its
right inset. Placeholder text follows the canvas centre, at x=368 and baselines
260.5/280.5. Header height, fonts, weather artwork/hitbox/readout geometry, state
bindings, IDs and CSS remain unchanged. The enlarged blank canvas is available
for later equipment layout; no equipment is inferred.

XML comparison confirms only eight geometry attributes on six elements change;
all bindings, IDs, fonts and other artwork are preserved. Both diagrams passed
local desktop/phone browser checks with synthetic data, including the moved
information popup and weather popup. No browser errors or external requests were
observed. Only the two SVG manifest hashes change. The change remains undeployed.
[Before/after previews and measurements](../../../.previews/2027-01-01-comfort-viewbox/README.md).
