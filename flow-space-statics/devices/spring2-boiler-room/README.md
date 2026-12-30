# Котельная ЖК Весна-2 — mnemoschema

## Direct inlet/outlet joins — 30 December 2026

The four external pipe ends now meet their existing triangular connectors
exactly, following the shared [end-connector rule](../../../.docs/mnemoschema-components.md#pipeline-colours-and-end-connectors).
Only the attached line endpoints move; connector geometry, flow direction,
captions, equipment, state bindings and the other pipe endpoints are preserved.
The slightly sloped gas and source-water pipes also meet the marker centerlines.

| Connector | Contact point after all transforms | Contact on triangle | Previous endpoint gap (x / y) |
|---|---|---|---|
| Г1 | (−28.6, 456.5) | Right-facing tip | 6 / −0.3 |
| Т1 | (616, 374.3) | Base midpoint | −3.3 / 0 |
| Т2 | (615, 413.5) | Left-facing tip | −2.3 / 0 |
| В1 | (616, 469.2) | Left-facing tip | −3.3 / 0.2 |

Previous gaps are signed endpoint-minus-contact offsets in native SVG units.
All four contacts now have zero offset on both axes. The existing marker
sizes, colours and «Г1» caption remain local legacy artwork.
See [before/after previews and native checks](../../../.reports/2026-12-30-spring2-connectors/README.md).
Changes are local and undeployed.

## Boiler working-state charts — 27 December 2026

The shared `BoilerModel.properties.isWorking.ui.chart` now enables the chart
icon beside «Работа котла» for all four boilers. It uses Spring-1's established
`stepline` series and discrete string categories `false`, `true`. Existing body,
burner and warning-icon bindings open the indexed property's history through
the normal graph dialog; the controller graph selector also includes these fields.

This completes the working-state diagram binding below by adding its missing
chart metadata. Only this metadata and the schema manifest hash change.
See [real-history previews and checks](../../../.reports/2026-12-27-spring2-working-charts/README.md).
Changes remain local and undeployed.

## Boiler working-state details — 27 December 2026

Each boiler body, burner and warning icon now opens the matching indexed
`boilers[i].isWorking` property first, displayed as «Работа котла: Да/Нет».
It is followed by the existing `state` and five alarm properties, in their
original relative order. All three targets share the same seven-property list.
The flame already followed this boolean and keeps its original expression.

Changing burners from a single alarm binding to a full property list disables
automatic single-property colouring. Each burner therefore explicitly retains
its original `isBurnerFailure` stroke: red on alarm, `#808080` otherwise.
The grey fill, yellow hover feedback, flame visibility and body/warning alarm
predicates remain unchanged. No properties are inferred from the state enum.
The owning collector `6d7a267c53a1ac48` maps `WorkingBoiler_1`–`_4` to the
four indexed booleans. This task changes SVG bindings and its manifest hash.

See [live desktop/phone checks and browser-only state fixtures](../../../.reports/2026-12-27-spring2-working-bindings/README.md).
Geometry, CSS, schema, collector and SVG CRLF line endings are preserved.
Changes are local and undeployed.

## Numeric boiler-state charts — 27 December 2026

The shared `BoilerModel.properties.state.ui.chart` enables history charts for
all four `boilers[0..3].state` properties. Click a boiler body, then the chart
icon beside «Состояние котла»; the fields also enter the existing controller
graph selector. The series is `stepline`, with a discrete string axis ordered
as `1`, `2`, `4`, `8`, `16`, `32`, `64`, `128`. Axis labels and tooltips show
raw codes; the normal property popover retains its existing enum descriptions.

This first version changes chart metadata and the matching manifest hash.
No UI code, collection logic, enum meanings or database migration changes.
Local browser checks use real production history and only a local schema override.
The observed daily codes were 16 / 2 / 0 / 1 for boilers 1–4. Code 0 is absent
from `BoilerState.enum`; the existing chart adds it as a separate category after
128. Its meaning is unresolved, and this change does not assign one.

See [desktop/phone-width previews and verification](../../../.reports/2026-12-27-spring2-state-charts/README.md).
Changes are local and undeployed.

## Crossing bridges — 19 December 2026

Nine unconnected crossings now follow the shared
[Nurlat-5 bridge standard](../../../.docs/mnemoschema-components.md#pipe-crossings)
and profile `pipe.crossingBridge`. Four water bridges retain black strokes and
five gas bridges retain orange strokes. Each has a 10-unit span, 6-unit quadratic
control offset and 3-unit actual rise, with no fill or pointer events. Straight
pipe sections remain the original `<line>` elements.

Centers below are native SVG coordinates after ancestor transforms. The three
slightly sloped network-pump branches determine their bridge centers to 0.001 units.

| Route / orientation | Crossing centers |
| --- | --- |
| Water supply, horizontal | (73.099,374.3), (118.699,374.3), (164.399,374.3), (220,374.3) |
| Gas branches, horizontal | (210.8,190.7), (500.3,190.7) |
| Gas risers, vertical | (173.5,289.2), (460.4,289), (220,413.5) |

At (220,374.3), both pipes previously had gaps. The gas riser is now continuous,
and the water line has the bridge. The existing `gas-main-rise-2` / `-3` IDs
remain; no junction dot is added. Other connected junctions and marker geometry
are preserved. The change adds nine unbound curves and adjusts 20 endpoint
coordinates, keeping all 97 original line elements, labels, bindings, expressions,
styles, equipment positions, canvas dimensions and CRLF line endings.

The [before/after report](../../../.reports/2026-12-19-spring2-crossing-bridges/README.md)
records native geometry/contact checks and the focused desktop/phone verification.
All 37 measured original endpoint contacts are preserved. Nearby НС2 hover
restoration and desktop/phone property popups pass, including the existing
linked-device heading. No browser errors or unauthorized writes occurred; the
viewing session is signed out and temporary preview stopped. The SVG manifest
entry accompanies these local, uncommitted changes; production deployment remains
separate.

## Unified ЗК1–ЗК4 — 20 November 2026

The four `boiler-output-valve-*` groups now follow the
[shared valve standard](../../../.docs/mnemoschema-components.md#unified-valve-bodies-and-three-way-valves).
Each vertical bow-tie is one **10 × 16** path, replacing its two separately bound
polygons. The **11-unit** left stem and white **8 × 8** square actuator remain
separate paths in the same `.valve` group. Hovering either body half, the stem or
actuator highlights all three parts together and restores their state colours on leave.

`boilerOutputValves[i].state` still owns each valve: **1 = open**, **2 = closed**.
The body retains white/grey fills and the actuator blue/black outlines. Its normal
outline stays **0.5**, with **1-unit** yellow hover outlines. The group has the same
property and `data-colorizer-hint="none"`; stem clicks therefore open the same
single-property popover as the body and actuator. The actuator uses the `stroke`
hint without the enum's unrelated stroke-width mapping.

Body centres in effective root coordinates remain **(118.7, 267.3)**,
**(263.2, 267.2)**, **(407.7, 267.1)** and **(552.7, 267)**. Existing group
translations, pipe endpoints and upright captions keep their positions, including
the five-unit caption-to-actuator gap. Other equipment, bindings, schemas and
controller/meter ownership are unchanged. The SVG retains CRLF endings.

See [before/after previews and verification](../../../.reports/2026-11-20-unified-valves/README.md).
These are local static-asset changes; production deployment is not established.

## Cached weather — 20 November 2026

Instance A now has one `spring2-weather` instance of the shared `Weather` subflow:
`INTERVAL=1800`, `DEVICE_CODE=spring2-boiler-room`. It uses the controller's registered location,
the inherited `OPENWEATHER_API_KEY`, and the full `weather:location:<objectLocationId>` cache
with a 5400-second TTL. Each complete controller poll optionally adds `weather.temp` (°C),
`pressure` (sea-level hPa), `humidity` (%), available `wind.speed`/`gust` (m/s) and `wind.deg`
(degrees from), plus first-condition `description`/`icon` strings. Missing weather is omitted;
read errors do not prevent PLC storage. Controller measurements and both meter collectors
retain their existing meanings and behavior. Weather schema fields are optional and their editors hidden.

Inside the header's existing `translate(-70, 0)`, the icon uses **translate(-26, 4)** to match the
latest Nurlat-5 reference. Its effective hitbox is **(-83, 48)**, size **27 × 27**, and artwork
starts at **(-81, 49)**. The weather column now shows **temperature first**, at **(-51, 58)**, followed by a
multiline description in a **65 × 19** box at **(-51, 61)**. Both use the user's **8 px**
font. The description uses 9-unit line spacing and wraps to at most two lines. When it still exceeds
the available space, an ellipsis indicates the remaining text. Clicking the description or tapping
the station icon shows the full value in the existing popover. Missing values remain blank.

The description uses an SVG `foreignObject` with an XHTML `div` and the existing `data-state-eval`
binding, so no UI bundle or backend changes are required. Hover retains bold feedback. The station
artwork, icon click target, all existing cards and device ownership remain unchanged. The text clip
now extends to a local y=76 (75.8 for Muslum), keeping both description lines inside the header.
See [before/after images and browser checks](../../../.reports/2026-11-20-weather-wrap/README.md).

Existing cards, timestamp, canvas, topology, linked-device
bindings and CRLF endings are preserved. The new weather target belongs to the controller,
including when a linked meter is selected.
See [previews, verification and deployment notes](../../../.reports/2026-11-20-spring-weather/README.md).

This is one shared diagram for the controller and two measuring devices. The
current [component standard](../../../.docs/mnemoschema-components.md) was applied
on 16 November 2026. The controller's process topology and all three devices'
state contracts remain unchanged.

## Device and property ownership

| Device | Code | Verified device ID | Distinct bound properties |
|---|---|---:|---:|
| Boiler-room controller | `spring2-boiler-room` | 9 | 100 |
| IRVIS gas meter, serial 29804 | `spring2-irvis-29804` | 17 | 7 |
| VKT-7 heat calculator, serial 289452 | `spring2-vkt7-289452` | 24 | 13 |

The saved diagram has **123 bound elements / 120 distinct properties**. The
original 119 bound elements retain their ordered `data-state` lists, format hints
and colourizer hints. Four additional header bindings mirror the existing TE5
and PE1 readings and their sensor-status fields. Popovers and graph actions resolve properties through their owning
device code, independently of the currently selected device.

The seven `data-device` targets are also preserved: the controller's information
icon and two panel borders; each meter's information icon and panel border. The
existing `mnemo-schema.js` selection pulse retains its timing, colour and abort
cleanup, with the standard 1-unit stroke. The root keeps its legacy `Layer_1` ID;
CSS is scoped with `spring2-mnemoschema` to avoid affecting other application SVGs.

Controller pressures use **bar**. The IRVIS working flow uses **р.м3/ч** and its
pressure uses **кПа**; the VKT-7 flows use **м³/ч**. These units remain supplied by
each device's schema. This change does not alter collectors, schemas, channel
assignments, history, alarms or database registrations.

## Local geometry

The canvas is **`-98 8 736 485`**. The initial standardized width was 636 units;
on **17 November 2026** it increased by **100**. The widening initially adds **25** units to each of
the four gaps from the emergency panel through the boiler assemblies. A later **15-unit left shift** of
the process brings it closer to the fixed emergency panel; boiler assemblies 1–4
are now **10 / 35 / 60 / 85** units right of the initial standardized layout,
including their pumps, valves, relays, sensors, captions, burners and flames.
The height and native component dimensions stay the same. The dashboard retains its normal responsive fit and zoom/pan behaviour.
There are no compensating scales on equipment, panels, tiles or text; normalized
symbol instances retain their original internal artwork.

| Component | Native geometry |
|---|---|
| Four boiler bodies | 65 × 70; translated right by 10 / 35 / 60 / 85 from the initial standardized layout |
| Burners / flame instances | 40 × 30, radius 5 / 18 × 27 |
| Eight pump frames / five relay frames | 27 × 27, radius 3; rotor radius 10 and inner ring radius 10 |
| Reading frames | 55 × 12, centred value/tag; value baseline at top + 9 |
| VKT-7 flow frames / IRVIS working-flow frame | 70 × 12 / 80 × 12 for their value and unit lengths |
| Four boiler-output valves | Vertical 10 × 16 bow-tie, 11-unit stem to the left, square 8 × 8 actuator |
| Other-parameters panel | x = −92, y = 12, width 719.1, height 70; radius 10 |
| Alarm panel | x = −92, y = 90, width 112, height 228; radius 10 |
| Eight alarm tiles | 43 × 43, radius 10, two columns at x = −84 / −31; rows y = 114 / 165 / 216 / 267 |
| Alarm icon instances | 24 × 25, with the existing artwork retained in symbols |

All pipe endpoints affected by resizing follow the new body, pump, relay or valve
ports. Boiler gas inlets retain their original lower-body height, around y = 190.7,
so gas branches stay clear of the circulation pumps. This is a local routing
exception to centring an inlet vertically on the boiler. Crossing markers, junctions,
manifolds and flow directions remain part of the existing circuit.

After the later left shifts, the network-pump group and gas meter are 10 units
right of the initial standardized layout. The heat meter, right-side instrument
block and makeup assembly are 55 units right: they move **30 units left**, then
another **15 units left** with the full process (**45 units total** from the
preceding layout). Shared manifolds and the makeup inlet connect these
assemblies. Gas branches retain separate crossings around the following boiler
pumps and water manifolds, now depicted with the curved bridges described above.
The header grows by 100 units, its heading moves 50 units and its information icon
100 units; card labels move 1 unit upward for label/value clearance on phones.

Within the right-side instrument block, the controller supply/return temperature
assemblies retain their 10-unit extra offset from PE1/PE2. The boiler flue
readings centre within the bodies; their decorative waves move 12 units upward
so they do not cover values. Makeup-pump and source-water-relay captions are
centred above their own symbols. DT1/DT2 remain measured-level cards in the
header; this diagram does not show separate water vessels.

The subsequent 17 November refinements merge each TE1–TE4 take-off with its
boiler-pump branch junction: one radius-1.5 dot per connection and a **10-unit**
horizontal sensor stem. Frames, values and tags move together to align with the
shared junction. Their native frame size and value baseline remain unchanged.
The separate former sensor dots are removed; no bound element is removed.

The left main vertical supply pipe is now at **x = 33.6**: the requested 10-unit
left correction is followed by the 15-unit process translation; both horizontal
corner segments follow it. ЗК1–ЗК4 captions are upright to the left of their own valve actuators, with a **5-unit** gap from
the caption end anchor to the actuator. The central gas rise and makeup-water
riser first move equally ten units right, then follow the 15-unit process shift.
Their final positions are **x = 220 / 234.8** respectively. The gas
outlet, makeup inlet, junction dots and crossing centers follow these moves;
the gas/water risers retain their 14.8-unit separation.

The final compaction keeps the other-parameters header, emergency panel and
**T1/T2/B1 outlet triangles and captions fixed**. The pictured VKT-7/instrument/
makeup block moves 45 units left in total, while all other process assemblies
move 15 units left. Pipe endpoints stretch or shorten to preserve connections at
the differently translated assemblies and fixed outlets. No component is resized;
the canvas remains 736 × 485. Earlier junction merges, sensor stems, valve-label
clearances and crossing locations move coherently with their owning assemblies.

The seven-card header row is right-aligned inside `parameter-cards`, whose
common translation is **267.9 units right**. Its visible order is **T12 / TE5 /
PE1 / T11 / gas pressure / DT1 / DT2**. T12 moves **168.6 units left** within the
row so the two new cards follow it. The four cards to the right retain their
positions; the last card keeps its **6.5-unit** right inset, matching Muslum-7/9.
The new cards match T12's **76.9 × 30.1** geometry, radius 10, label/value sizes
and baselines. TE5 binds `tempOutNet` with `statusTempOutNetSensor`; PE1 binds
`pressOutNet` with `statusPressOutNetSensor`. Units remain °C and bar, supplied
by the controller schema. These are intentional duplicate displays: the original
pipe instruments and their bindings stay unchanged. Sensor warning/fault colours,
property popovers and graph actions follow the same existing controller fields.
Date/time use Kirov's upper-left placement: global anchors **(−83, 28)** and
**(−78, 41)**, corresponding to a 9-unit left inset for the date, a 5-unit time
indent and 13-unit line spacing. Fonts, formatting, letter spacing and connection
colouring are unchanged. The panel border, heading, information icon and all
process geometry retain their positions.

Readings use **9 px**, emergency captions **7 px**, and other text **10 px**.
Equipment and hover strokes are **1**, emergency borders remain **0.5** through
alarm/hover, and sensor borders retain **0.25 / 0.5 / 1** normal/warning/alarm
semantics. The standard heading is **«Прочие параметры котельной»**.

## Site-specific state behaviour

Keep Spring-2's existing enum and Boolean predicates. Boiler bodies retain white
fill and black/red outlines from their existing fault flags. Burner fault outlines,
working-flame visibility and flame animation remain separate. Pump operation,
stopped and fault meanings come from Spring-2's schemas; valve triangles retain
their open/closed fills and the actuators their state-coloured outlines. No running,
locked or alarm interpretation is transferred from another boiler-room controller.

## Verification

Structural checks preserve all original 119 bindings, ordered lists, units, selection targets,
legacy IDs, original shared icon/flame artwork and CRLF line endings. All 120
property paths resolve against the appropriate local device schema. Regenerate
`flow-space-statics/manifest.json` after changing the assets.

The actual local application was checked through the read-only API tunnel with
local SVG/CSS/JS overrides and a saved live snapshot containing all three devices.
Browser-only synthetic responses cover additional states. Evidence is kept in
`.reports/2026-11-16-spring2-standardization/` and `.previews/spring2-standardization/`.
The 17 November width adjustment has its own before/after, native gap measurements,
pipe-connectivity checks and desktop/phone evidence in
`.reports/2026-11-17-spring2-spacing/`. All 119 `data-state` and 37 `data-state-eval`
attributes remain exactly as in the initial standardized version. These checks
and files are local; they do not establish production deployment.
The later sensor-junction, pipe and valve-caption refinements are recorded in
`.reports/2026-11-17-spring2-layout-refinements/`, with a fresh baseline of the
accepted wider diagram. The same 119 bindings and 37 expressions are preserved.

The final 30 + 15 unit block/process translations are recorded in
`.reports/2026-11-17-spring2-compact/`, including exact before/after measurements,
fixed-outlet checks, connectivity and desktop/phone evidence.

The final right-aligned parameter-card row and upper-left timestamps are recorded
in `.reports/2026-11-17-spring2-header/`, with before/after desktop and phone
measurements and header popover/connection checks.

The TE5/PE1 header-card addition is recorded in
`.reports/2026-11-17-spring2-supply-cards/`. It adds four bound elements and no new
state properties, expressions, schema fields or collector mappings.

## Equipment labels — 16 December 2026

The diagram follows the shared [equipment naming standard](../../../.docs/mnemoschema-components.md#equipment-naming).
Only visible captions and matching accessible/alarm labels change; variables,
SVG IDs, bindings, expressions, schemas, collectors, positions and fonts remain unchanged.

| Role | Current diagram labels |
|---|---|
| Boilers | K1–K4 |
| Boiler pumps | НК1–НК4 |
| Network pumps | НС1–НС3 |
| Source-water drive caption | ЧРП НВ |

The legacy `makeup-pump-*` SVG IDs and `sourceWaterPumps` state fields are
preserved. The source-water role is reflected only in the existing drive caption.
