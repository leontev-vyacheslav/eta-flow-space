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
| Diagram selector | This device's own process mnemoschema |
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

The [SVG](mnemo-schema.svg) and [scoped CSS](mnemo-schema.css) show the common
process layout from the user-supplied photograph, approved for both Comfort rooms.
Equipment readings and operating states remain unbound until PLC signals are
confirmed. The canvas is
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
3. Confirm controller model, gateway/protocol, connection settings and register
   map. Add verified PLC channels to the collector/schema, then bind the pictured
   equipment and instruments to this device's own state.
4. Verify actual collected state before registering alarm rules. No emergency row
   is prepared, avoiding connection-loss alarms before telemetry exists.

Equipment counts and original numbering follow the supplied picture. Numeric
device/flow/location IDs, gateway addresses, PLC channels and alarm rules have
not been guessed. These records need no table or ORM change.

## Canvas dimensions — 1 January 2027

Both Comfort diagrams use Spring-2's **736 × 485** viewBox dimensions. Their own
origin `(0, 4)` is retained rather than copying Spring-2's layout-specific
`(-98, 8)` origin. The header expands to 728 units with four-unit side insets;
its heading is at x=368 and the information icon moves to x=712, preserving its
right inset. The initial placeholder text followed the canvas centre at x=368 and baselines
260.5/280.5; the photographed process layout has since replaced it. Header height, fonts, weather artwork/hitbox/readout geometry, state
bindings, IDs and CSS remain unchanged. The canvas now accommodates the photographed process layout documented below.

XML comparison confirms only eight geometry attributes on six elements change;
all bindings, IDs, fonts and other artwork are preserved. Both diagrams passed
local desktop/phone browser checks with synthetic data, including the moved
information popup and weather popup. No browser errors or external requests were
observed. Only the two SVG manifest hashes change. The change remains undeployed.
[Before/after previews and measurements](../../../.previews/2027-01-01-comfort-viewbox/README.md).

## Process layout from the supplied picture — 1 January 2027

The user confirmed that this picture is the main process section for **both**
Comfort mnemoschemas. The same geometry is used in each SVG, with the device's
own original timestamp/weather/status bindings preserved. No photographed reading,
flame, pump colour or warning indication is treated as current telemetry.

| Source equipment/tag | Diagram label and representation |
| --- | --- |
| Boilers K1, K2, K3 | Three 65 × 70 bodies with 40 × 30 neutral burners |
| Pumps K6.1, K6.2 | НК6.1, НК6.2, parallel primary-circuit bank |
| Pump K5 | НК5, boiler-circuit bypass |
| Pumps K7.1, K7.2 | НС7.1, НС7.2, network-supply bank |
| Pumps K8.1, K8.2 | НС8.1, НС8.2, heat-exchanger/network-circulation bank |
| Pumps K19.1, K19.2 | НВ19.1, НВ19.2, source-water bank |
| Boiler valves K9.1, K9.2, K10 | ЗК9.1, ЗК9.2, ЗК10, preserving the original suffixes |
| HV1 | One unified three-way mixing body; no unconfirmed actuator is added |
| Two unnumbered makeup valves | Separate actuated primary/network makeup branches |
| Heat exchanger | 32 × 60 four-port rectangle and diagonal, local to this layout |
| TE1, TE3, TE5, TE7, TE8 | Five unbound 55 × 12 temperature instruments, °C |
| PE5 | Unbound 55 × 12 source-water pressure instrument, МПа as shown in the picture |
| TE11 | Unbound 112 × 30 outdoor-temperature card in the header, separate from provider weather |

The nine pumps use 27 × 27 frames, 10-unit radius circles and the source flow
orientations. New temperature/pressure readings use 9 px text; ordinary captions
remain 10 px. The captured numeric values are replaced with unknown-value dashes.
Grey pump/valve/burner artwork represents an **unmapped** state, not a confirmed
stop, fault or valve position. New process symbols and TE11 have no `data-state`
or invented state expressions; the existing schema, collector and alarm rules
are unchanged. Static symbols support grouped hover without an empty data popup.

The three boilers share primary supply/return headers. НК6.1/НК6.2 feed the heat
exchanger's primary side; НК5 is the boiler bypass. The secondary hot leg enters
HV1, whose lower port receives the network-return mixing branch. НС7.1/НС7.2
serve the supply outlet; НС8.1/НС8.2 form the return-side heat-exchanger loop,
with discharge routed below that bank to the exchanger's lower secondary port.
НВ19.1/НВ19.2 feed a common source-water manifold with separately valved makeup
branches into the primary return and secondary return.

All 58 non-gas pipe segments are black `<line>` elements. Twenty-four junction dots
mark actual three-direction tees; two-segment elbows have no dots. The layout has
no unconnected crossings, so no crossing bridges are needed. Red Т1, blue Т2 and
cyan В1 connectors use 10 × 10 triangles, no outline, 19-unit caption offsets and
zero gap/axis offset at their pipe contacts. No gas line, tank, equipment count,
physical valve number or alarm channel absent from the source has been invented.

The standard weather artwork and existing popover order remain intact. TE11 is
placed in the top panel instead of reproducing the photographed wall/sensor
assembly, following the shared PLC outdoor-temperature convention. The source
UI's captured warning glyph and cursor are not process equipment.

Validation passes for both diagrams: 117 unique SVG IDs, unchanged established
header bindings, standard native component sizes, 44 matching equipment/terminal
pipe ports, 58 black process-pipe segments, six sensor legs and 24 three-way tees. The complete process
fits x≈20.62–715.27 / y=98–457.5 in the approved canvas. Four real-dashboard
synthetic-data desktop/phone scenarios pass, including whole-symbol hover,
existing popups, no empty equipment popup, offline state and absent weather.
Five existing UI data-helper tests also pass. No deployment or live equipment
check was performed. [Full report and PNG previews](../../../.reports/2027-01-01-comfort-mnemoschemas/README.md).

## Actuated-valve correction — 1 January 2027

The first process draft measured the control stem from the valve body's bounding
edge, leaving a 5-unit gap at its waist and placing the actuator 5 units too far
left. All five two-way actuated valves now match the actual Spring-2 and
Tsarevo-1 components: one unified vertical body, an 11-unit stem **from the pipe
axis**, and an 8 × 8 white actuator whose inner edge is 11 units left of the axis
(outer edge 19 units left). The side caption retains its 5-unit gap before the
actuator. Body, stem and actuator are direct children of the same `.valve` group;
the stem has `pointer-events="stroke"`.

This applies to ЗК9.1, ЗК9.2, ЗК10 and both makeup valves. Their pipe-axis centres,
body ports, original labels and unbound neutral states are preserved; HV1 is
unchanged. The reference comparison checks actual path contours, the stem's
contact at the waist, endpoints and actuator offsets, not just bounding sizes.
Desktop and phone checks pass for both rooms, including all corrected valves'
whole-symbol hover/restoration and clicks/taps without empty popups. Existing
status/weather popups, missing weather and offline styling also pass.
[Reference comparison and enlarged before/after details](../../../.previews/2027-01-01-comfort-valves/README.md).

## Instrument connections — 1 January 2027

Sensor legs are process pipes. All six instrument legs now share the black
1-unit pipe style; their reading-frame outlines remain 0.25 units. Every sensor
joins a three-direction tee with a radius-1.5 dot. The topology audit includes
sensor legs instead of treating them as decorative reading-frame strokes.

TE3, TE5 and TE8 move 10 units right as complete aligned assemblies to avoid
four-way joins at the existing boiler and makeup connections. The other three
instruments retain their positions. Current tap positions are:

| Instrument | Pipe tap (x, y) |
| --- | --- |
| TE1 | 78.5, 139 |
| TE3 | 176.5, 139 |
| TE5 | 264.5, 139 |
| TE7 | 365, 139 |
| TE8 | 350, 320 |
| PE5 | 246.5, 423 |

Both diagrams have 117 unique IDs, 58 unchanged main process-pipe segments plus
six sensor legs, and 24 dots at exactly the 24 tees. No four-way joins, missing,
extra or duplicate dots remain. XML comparison preserves all equipment, valves,
pipes, header and bindings outside the requested instrument changes. Native
canvas bounds are unchanged. Both rooms pass local synthetic-data desktop/phone
checks for computed leg/frame strokes, tap alignment, existing valve hover,
header/weather popups, neutral states, offline styling and missing weather.
The shared component profile, guide and mnemoschema skill now state this rule.
[Before/after details and audit](../../../.previews/2027-01-01-comfort-instruments/README.md).
