# Котельная ЖК ART City — initial mnemoschema

Device code: `art-city-boiler-room`. Intended collector owner: **Node-RED A**.
The A tab collects its execution timestamp and optional cached weather; the PLC
reader and equipment bindings remain pending. The SVG/CSS layout follows the
user-supplied old-dispatcher screenshot, dated
**22 November 2026, 10:24:58**. Its displayed readings and boiler states are historical
reference material, not current telemetry.

## Database registration — 16 December 2026

Registered and verified in production by
[`2026-12-16-add-art-city-boiler-room.sql`](../../../database/migrations/2026-12-16-add-art-city-boiler-room.sql):

| Record | Registration |
| --- | --- |
| Device | **36**, `art-city-boiler-room`, `Котельная ЖК ART CITY` |
| Flow | **14**, same code; A tab UID `1a5b55e16eff1d30` |
| Location | **16**, `г. Казань`, **55.79492003, 49.18254059** |
| Address | `Котельная ЖК "ART CITY", Казань, Респ. Татарстан, Россия, 420061` |
| Diagram | Self-referencing mnemoschema selector |
| Access | `admin-boiler-watcher` and `boiler-watcher` |
| Defaults | State TTL/history interval 10 minutes; list order 11 |

The [18 December display-text migration](../../../database/migrations/2026-12-18-art-city-display-text-without-quotes.sql)
removes the quotation marks from both device/flow names and descriptions. The
device description is `Котельная ЖК ART CITY, г. Казань`; the flow description is
`Система мониторинга котельной ЖК ART CITY`. It is applied and verified in production,
with private recovery copies and isolated PostgreSQL preservation, idempotence and
rollback checks. IDs, collector bindings and the original source address remain.
Device-list/detail and flow-list APIs, including ordinary cached requests after
a scoped metadata-cache refresh, confirm all four fields. The viewing session is
signed out; no service restart was required. Verification is in the
[display-text report](../../../.reports/2026-12-18-art-city-display-text/README.md).

Location source: `D:\Projects\Eta\ETA24 (2026-12-04#08-55-03).zip.zip`,
`Business.Building.json`, **Id 420**. The address is the original `FullAddress`;
no street address was inferred. The source `Location` is
`POINT (55.794920031610594 49.182540591565839)`. The old address editor stores
latitude first; PostgreSQL retains eight decimal places. Controller type remains
unset. No equipment readings or emergency registration are invented; the timestamp
collector is not a PLC link test, so controller alarm monitoring remains deferred.

A restore-verified private backup preceded application. All **23** disposable
PostgreSQL checks passed, including idempotence, link repair and conflict rollback.
Both watchers' authenticated API list/detail confirm this device, location and
diagram selection; both sessions were signed out. Production SVG/CSS match the
workspace. The subsequent timestamp/weather integration is recorded below. Initial
registration evidence is in the
[database registration report](../../../.reports/2026-12-16-art-city-database/README.md).

## Timestamp and weather collection — 16 December 2026

Node-RED A tab **`1a5b55e16eff1d30`** contains a **60-second** timer, the
`collect-device-state` function, an inactive state debug node and `art-city-weather`.
The shared Weather subflow uses **INTERVAL=600** and this controller's device code;
its timer starts after 30 seconds. It caches current metric weather for location 16
under `weather:location:16`, with a **1800-second TTL**. Successful weather caching
also triggers a state collection.

The independent collector starts after 5 seconds and stores its execution timestamp
plus any available cached weather under `deviceState:36` (registered TTL **600 s**).
It uses an explicit device code and validates the owning tab through the shared
helpers. Missing/failed weather reads still permit timestamp storage; zero and
negative temperatures remain valid. No PLC values, equipment states or alarm flags
are generated. API `isConnected` reflects collector availability at this stage.

The minimal [data schema](data-schema.json) requires only `timestamp`, with optional
weather using the existing shared display contract. The database link is applied by
[`2026-12-16-link-art-city-nodered-a-flow.sql`](../../../database/migrations/2026-12-16-link-art-city-nodered-a-flow.sql).
The UID is linked before deployment and the ordinary device-cache refresh must
complete before the tab runs. The schema and its manifest hash accompany the flow.
All 16 offline flow/helper checks and 11 disposable PostgreSQL migration cases pass.
See the [flow deployment report](../../../.reports/2026-12-16-art-city-flow/README.md)
for the formatted collector source, importable tab and live verification.

## Header bindings — 16 December 2026

The header now displays the collected `timestamp` as separate date/time lines and
the optional cached `weather.temp` / `weather.description`. The weather group and
station hitbox expose the standard seven properties in order: description,
temperature, pressure, humidity, wind speed, direction and gusts. The provider icon
does not replace the station artwork. Temperature keeps schema-provided units;
the description wraps to two lines and its popup retains the complete text.

Weather opacity is **1** when the weather object exists and **0.4** when absent;
missing readings stay blank and open no empty popup. The information icon exposes
`isConnected` followed by `timestamp`, describing collector availability rather
than a PLC link. Bound text is clickable, with the established hover feedback and
phone popup width constraints. Geometry, fonts, equipment labels and artwork are
unchanged. No collector, variable name, state schema or database change is involved.

The SVG/CSS and manifest hashes are published without a container restart. Live
desktop/phone checks and browser-only missing/zero/long-text cases are recorded in
the [header binding report](../../../.reports/2026-12-16-art-city-weather-binding/README.md).

## Equipment and routing

| Assembly | Drawing |
| --- | --- |
| Boilers | Four boilers K1–K4, each with a gas branch, burner and supply-to-return circulation pump |
| Direct consumer circuit | Four parallel network pumps, РК1 mixing valve and supply/return legs |
| Own needs | Heating branch after the network pumps, returning to the direct circuit's return |
| Heat-exchanger circuit | РК2 mixing valve, two primary pumps, two parallel heat exchangers and two secondary pumps |
| Supply bypass | Connection from the network-pump discharge to the heat-exchanger primary inlet; the valve is drawn on the lower exchanger feed |
| Makeup | One 10 m³ tank, two parallel tank-outlet pumps and a flow sensor on each consumer-return makeup branch |
| Emergency makeup | One standard valve bypassing the tank and tank-outlet pumps |
| Emergency panel | One «Связь» card bound to API collector availability (`isConnected`) |
| Instruments | Two pressures, temperature/flow on all four consumer legs and two makeup-flow readings |

The diagram depicts **14 pumps**: four boiler circulation, four network, two
heat-exchanger primary, two secondary and two tank-outlet pumps. The two matching
symbols on the return makeup branches are **flow sensors**, following the user's
correction and the source screenshot's m³/h readings. They use standard measurement
frames connected by stems, with continuous pipelines and no circular symbols,
pump frames or ПН3/ПН4 captions.
Their exact collector fields remain to be established. The six
old in-line circle/arrow symbols are removed from the gas/water inlets and four
consumer legs. Flow-reading stems now join the pipelines directly; no separate
meter model or registered device is assumed.

The two consumer circuits use **«Т1.1» / «Т2.1»** and **«Т1.2» / «Т2.2»** on
both header cards and process connectors. The suffix identifies the circuit,
so header cards omit the separate «контур 1» / «контур 2» wording. Accessible
connector labels retain the circuit context and use the matching dotted tag.
Only captions/accessibility text change; SVG IDs and state variables remain.
The screenshot
does not identify the second circuit's service, so this layout does not assign
it to domestic hot water or another named load. Equipment abbreviations/numbering
are local drawing labels, not confirmed PLC tags.

The [18 December circuit-label check](../../../.reports/2026-12-18-art-city-circuit-labels/README.md)
confirms all eight captions and four trimmed pipe endpoints in native, desktop
and phone previews. Fonts, anchors, connector positions and bindings remain;
the longer captions fit the existing canvas. These SVG changes are local and
uncommitted, with the manifest regenerated.

## Native layout

Coordinates below use native SVG units. Header/emergency-panel coordinates match
the canvas directly. Process coordinates are local to `hydraulic-circuit`, which
is translated **(-55.5,0)**: subtract 55.5 from process x coordinates for their
canvas positions. Equipment is translated/rotated without scaling. Readings use
9 px text, ordinary captions 10 px and weather 8 px.

- Canvas: **819.5 × 610**, `viewBox="0 0 819.5 610"`. The emergency column
  initially added 90 units to the previous 785-unit canvas; closing its excess
  gap saves **55.5**, for a net addition of **34.5**. The boiler-height pass saves
  80 from 690; cumulative width is **280.5 below** the original 1100. Process
  contents and equipment dimensions remain unchanged within their translated group.
- Header: **(10,8), 799.5 × 70**, radius 10, right edge x=809.5 aligned with all
  four outlet tips. Four right-aligned **107 × 30** temperature cards keep 8-unit
  gaps and a 10-unit right inset. The two pressure cards are removed; the pipe
  pressure instruments remain. Date/weather move 90 units left with the new
  left edge, retaining their header-relative offsets, bindings and fonts. The
  heading is centered at x=409.75. The cards and information icon move 55.5 units
  left with the new right edge; the icon is at x=791.5.
- Emergency panel: **(10,86), 68 × 325**, radius 10, 0.5-unit outline, matching
  Muslum-7/9's single-column geometry. The two centered **10 px** heading lines
  «Аварийные» / «события» use baselines 100/112. Its sole **43 × 43** card
  starts at **(22.5,120)**, with 7 px «Связь» caption, radius 10 and 0.5-unit
  outline, including hover. The frame reserves **six card positions** at
  y=120/168/216/264/312/360, retaining 5-unit card gaps and 8-unit bottom padding.
  Only «Связь» is drawn; the five remaining positions have no placeholder cards.
  The gas-header centerline is **16.5 units** from the panel's right edge,
  reduced from 72 using Muslum-7/9's panel-to-main-equipment spacing.
  The card binds only API `isConnected`: white when true,
  red when false. Its single-property popover uses the existing schema, describing
  collector availability. No PLC connection or equipment-alarm signal is inferred.
- Boilers: **65 × 70** bodies at **x=185, y=130/220/310/400**. Their pitch is
  **90**, with **20-unit gaps**, reduced from 110/40. Captions are «Котёл K1»–
  «Котёл K4», Latin K, at y=122/212/302/392; each clears the preceding body.
  Burners remain **40 × 30**, radius 5; flames await confirmed operating signals.
- Boiler supply axes: **143/233/323/413**; return axes:
  **188/278/368/458**. Each pair remains **45 units apart**, with equal 9-unit
  circulation-pump stubs. Circulation-pump centers are
  **(270,165.5/255.5/345.5/435.5)**. Complete rows move up 20/40/60/80 units.
- Gas: orange header **local x=150 (canvas x=94.5), y=165–483**, with branches at
  **165/255/345/435**, centered on the boiler bodies. Valve centers stay x=168;
  the 35-unit branches retain 10/9 units of clear pipe beside their 16-unit bodies.
  The 35-unit inlet run is at **y=483**, below the last boiler and **60 units above**
  the water inlet. Its connector/caption stay aligned with В1 at x=120. Gas tee
  dots mark the lower three branches (255/345/435); the first branch and inlet
  elbow have no dot. Valve bodies remain neutral grey with white actuators,
  without asserting measured position or copying another site's feedback polarity.
- Boiler supply/return headers stay **x=295/310**, 15 units apart. The supply
  header ends at y=413. The return header continues to **y=478**, with the last
  boiler branch joining at **(310,458)**; the bottom turn is an unmarked elbow.
  First supply/return outlets and all boiler branches stay straight.
- РК1: **(325,143)**. РК2: **(335,338)**, with its vertical return joining at
  **(335,478)**. The curved crossing bridge around x=310 ends at x=315, leaving
  **12 units** before РК2's left body port at x=327. Its caption at **(352,320)**
  sits beside the actuator to clear the network-return pipe.
- Pump frames: **27 × 27**, radius 3; rotors radius 10. Network pumps are at
  **(405,143/185/227/269)**. The heading **«Сетевые насосы»** is centered below
  the complete bank at **(405,298)**, clear of the return line at **y=308**.
  Primary pumps are at **(405,338/380)**; secondary pumps at **(670,338/380)**.
  Their individual НК/НС labels remain above the frames.
- The **«Первичный контур»** heading is at **(535,295)** over the exchangers,
  clearing the relocated network heading. **«Насосы контура 2»** is at (670,283).
- Heat exchangers: **50 × 70** bodies at **(510,321)** and **(510,416)**.
  ТО1's caption baseline is **318**, between the return line and body; ТО2's
  remains 406. The primary return is at **y=478**, secondary return at **y=473**;
  both exchangers retain separate primary/secondary manifolds.
- Own-needs radiator: **(513,204.5), 60 × 42**, centered at **y=225.5** between
  the supply/return lines at 143/308. Both connections retain equal 71.5-unit
  vertical runs and 18-unit horizontal runs. Body and caption move together.
- The valve identified by `primary-bypass-valve` is at **(470,403.5)**, rotated
  90° with actuator on the right. Its center aligns with the gap between the
  exchanger bodies (y=391–416), **78.5 units below** its previous position.
  The complete 16×10 body now occupies the lower primary-exchanger feed below
  the y=338 junction, with ports at y=395.5/411.5; its old pipe opening is closed.
  The adjacent primary-return pipe moves from x=490 to **495**, leaving **6 units**
  between its centerline and the actuator edge. Its lower tee is (495,478),
  and the crossing bridge at y=433 spans x=490–500. The unconnected crossing at
  y=308 uses a rotated bridge spanning y=303–313. The legacy ID/accessibility name
  and pending PLC mapping are unchanged.
- Instruments: ordinary **55 × 12** frames; pressures **65 × 12** for кгс/см².
  Pressure centers stay x=345/495, frames at y=97 and captions at y=92.
  Consumer temperature/flow centers stay **x=750/815** with a **10-unit frame gap**.
  The final 10×10 triangles span local x=855–865 (canvas 799.5–809.5), 12.5 units
  after the flow frames. All four pipes stop at the triangle's left connection
  point **x=855 (canvas 799.5)**, avoiding black linework beneath the symbol tip.
  The longer dotted captions retain their original anchors/fonts and fit the canvas.
  The compacted primary-supply instruments have **13-unit stems** so their frames
  sit below the network return, without crossing it:

  | Consumer leg | Pipe y | Frame top | Stem length |
  | --- | ---: | ---: | ---: |
  | Circuit 1 supply | 143 | 97 | 34 |
  | Circuit 1 return | 308 | 262 | 34 |
  | Circuit 2 supply | 338 | 313 | 13 |
  | Circuit 2 return | 473 | 427 | 34 |

- Makeup tank: shared **32 × 80** body at **(185,503)**, caption «Бак подпитки»
  and original 10 m³ volume. Solid blue fill is symbolic, not a measured level.
  Water main **y=543**; НП1/НП2 centers **(310,543/585)** retain 42-unit spacing.
  The water inlet runs continuously from x=115 to 185 (70 units); «Блок ХВО» is removed.
- Emergency makeup: one complete valve at **(280,485)** replaces the two earlier
  fittings. Drops to the water main remain **58 units**, with **18** above the
  tank. Its actuator begins at y=466, **8 units below** the last boiler return.
  The bypass pipe at y=485 clears the primary return at y=478 by **7 units**.
  The redundant «Аварийная линия подпитки» / «Насосы подпитки» captions are removed;
  equipment captions, volume and accessible valve name remain.
- Makeup-flow frames: **(532,506)** and **(683,496)**, both **55 × 12**. The first
  faces left from its tee **(610,512)** to frame edge **(587,512)**; its 9 px text
  is counter-rotated upright. The second faces right from **(660,502)** to
  **(683,502)**. Both stems stay 23 units. The first frame clears the water main
  by **25**, the second by **35**. The lowest pump frame ends at y=598.5, leaving
  **11.5 units** of bottom padding.
- All non-gas pipelines/dots are black. Only end connectors use red Т1.1/Т1.2, blue Т2.1/Т2.2,
  cyan В1 and orange Газ: 10×10 triangles with short centered captions below.
  Verbose consumer-direction captions, obsolete circle arrows and ПЧ/frequency
  artwork/readings remain removed.
- **55 dots** comprise **54 tees** and the explicitly requested connected
  four-way junction at **(495,143)**. The four-way meeting at **(470,338)**
  above the relocated valve is intentionally unmarked at the user's request.
  These are local exceptions to the usual tee-only convention. Elbows have
  no dots; **nine curved bridges** identify the other unconnected crossings.
- Weather retains the Spring-2/Nurlat-5 station artwork without scaling. Its
  translated group is (6,0): native hitbox **(19,44), 27×27**, artwork (21,45),
  temperature baseline (51,54), description (51,57), **65×19** with two-line
  wrapping and 8 px text; clip **68×33**.
  Available weather has opacity 1; absent weather is 0.4 with blank readings.
  The source remains this site's collector state.

Essential styling is embedded in the SVG for standalone viewing. The scoped CSS
adds whole-symbol valve hover, including both gas-valve lobes and all three
mixing-valve lobes, stems and actuators. Accessible labels use ARIA without native
title tooltips. The weather widget reserves the shared display contract; its
controller ownership is `art-city-boiler-room`.

## Straight linework

Pipelines, instrument/valve stems, exchanger diagonals and radiator grilles use
explicit SVG `<line x1="..." y1="..." x2="..." y2="...">` elements. The conversion
replaces **48 open paths with 121 lines**. Multi-segment routes keep their existing
IDs, classes and presentation attributes on a `<g>`; single segments keep them
on the line itself. For example, the network return is now:

```xml
<g id="network-return" class="pipe return-pipe">
    <line x1="865" y1="308" x2="325" y2="308"/>
    <line x1="325" y1="308" x2="325" y2="152"/>
</g>
```

Curved/filled symbol shapes, unified valve bodies and standard weather/icon artwork
remain paths. Endpoints, dimensions, transforms, text, bindings and all IDs are
preserved. The shared SVG guide/profile/skill record this markup preference; other
diagrams remain unchanged.

## Crossing bridges — 19 December 2026

Nine plain crossing gaps now use the shared
[Nurlat-5 crossing standard](../../../.docs/mnemoschema-components.md#pipe-crossings)
and profile `pipe.crossingBridge`. Horizontal
bridges have local shape `M-5 0Q0 -6 5 0`: **10-unit span**, 6-unit control offset
and **3-unit actual rise**. Vertical bridges rotate this shape to bulge right.
The reference is Nurlat-5's `boiler-1-return` / `network-supply` pipework.
All curves inherit the existing black 1-unit pipe stroke, have no fill and use
`pointer-events="none"`. They identify unconnected crossings, without junction dots.

| Bridge orientation | Centers in local process coordinates |
| --- | --- |
| Horizontal | (295,188), (295,278), (295,368), (310,338), (495,433), (580,378) |
| Vertical | (470,308), (610,338), (610,473) |

The existing 12-unit gaps close to a 10-unit bridge footprint by moving their
18 neighboring line endpoints inward by one unit. All **121 straight line elements**
remain; only these nine curves use new paths. Route IDs, all 55 junction dots,
labels, bindings, equipment positions, fonts and canvas dimensions are preserved.
The accessible diagram description now describes bridge crossings.

The [before/after report](../../../.reports/2026-12-19-art-city-crossing-bridges/README.md)
records XML/native geometry checks, desktop/phone previews, nearby РК2 hover
restoration and phone actuator touch. These checks pass without browser errors
or unauthorized writes; the viewing session is signed out and temporary preview
stopped. The SVG manifest hash is regenerated. Changes remain local and uncommitted.

## Native size comparison — 18 December 2026

Sizes are SVG user units after ancestor transforms, independent of dashboard zoom.
The named reference files were measured read-only and remain unchanged.

| Diagram | Canvas | Top panel |
| --- | --- | --- |
| Spring-2 | 736 × 485 | 719.1 × 70 |
| Nurlat-5 | 880 × 486 | 872 × 70 |
| ART City | 819.5 × 610 | 799.5 × 70 |

ART City is 83.5 units wider than Spring-2 and 60.5 narrower than Nurlat-5. The
[top-panel change](../../../.reports/2026-12-17-art-city-top-panel/README.md) saves
50 units of width; the emergency column then adds 90, followed by a 55.5-unit gap
reduction. The makeup and boiler-height
adjustments save 90 + 80 of height. The
[panel-spacing report](../../../.reports/2026-12-18-art-city-panel-spacing/README.md)
records the current measurements and previews.

## Emergency panel — 18 December 2026

The single-column panel follows Muslum-7/9's heading, padding and tile dimensions.
Its 325-unit height reserves six positions while only the existing «Связь» card
is drawn. The standard connection icon follows Nurlat-5.
Its group/frame bind only `states['art-city-boiler-room'].isConnected`, preserving
the existing metadata properties on the information icon. This property reports
collector-state availability; the PLC reader remains pending. The existing schema
provides the one-row popover, without adding collector fields or database rules.

The [spacing follow-up](../../../.reports/2026-12-18-art-city-panel-spacing/README.md)
reduces the panel-to-gas-header gap to 16.5 and translates the complete process 55.5 left,
including the pending lower gas inlet. XML checks preserve its contents and all
bindings, labels and symbol sizes. Desktop/phone fit, card body/icon/caption
hover and clicks, white/red connected/disconnected styling, one-row property
details and phone caption touch pass. The translated phone weather widget still
opens all seven properties. Connected/disconnected scenarios use browser-only
response overrides alongside a read-only live API check. No browser errors or
unauthorized writes occurred; the viewing session is signed out and temporary
preview stopped. SVG/CSS manifest entries are regenerated. Changes remain local
and uncommitted.

## State contract to establish next

The header binds collector time, availability and optional weather; the emergency
panel adds the same API availability field as its sole «Связь» card. The minimal
state schema assigns no PLC fields. Process readings remain placeholders;
grey pumps/burners are neutral artwork,
not evidence that equipment is stopped. No alarm severity is derived from the
old screenshot's `BoilerState1/2/3` or «НОРМА» captions.

Before binding, obtain the controller protocol/register map or old dispatcher
mapping and establish the exact readings, units, pump identities, boiler-status
codes, valve feedback and available alarm flags. The removed frequency-drive
artwork and readings do not establish a state-contract requirement.

Database registration and timestamp/weather collection are complete as recorded
above. The PLC reader, equipment state schema and equipment bindings remain
separate integration work.

## Verification

The initial standalone Chromium checks covered desktop and phone fit, all reading placeholders
and header cards, text clipping/overlap, black pipes/dots, short coloured connectors,
removed artwork, equipment inventory, mixing/gas valve hover and restoration,
and phone actuator/weather tapping: **94 checks passed**, with no browser errors.
Those checks covered the two flow sensors, their zero-flow typography fixture,
the then-50-unit header spacing, single emergency valve, complete bypass valve and centered
radiator with equal-length connections. Every boiler outlet pair measures 45 units,
with a centered circulation pump, equal 9-unit stubs and connected boiler ports.
Gas branches and valve centers align with all four boiler-body centers, and the
gas header terminates at the last branch. All valve lobes/stems/actuators restore
their neutral appearance after hover; the changed actuators are tappable on phones.
Caption checks cover «Бак подпитки» and «Котёл K1»–«Котёл K4». The three straight
boiler connections have no former steps, and no ПЧ/frequency element remains.
The weather-artwork comparison matches Nurlat-5 exactly; a separate typography
fixture checks zero temperature and a long description's two-line clamp without
pretending to be controller data. XML/orthogonal-pipe inspection covers **102
segments**, all 58 tees and 187 unique IDs: no missing/extra/duplicate dots or
unseparated four-way crossings.

This verifies the static layout. Header weather/metadata popovers are verified in
the binding report above. Equipment popovers, live equipment styling and controller
behavior require the remaining state contract and integration. Database/API checks
are recorded separately above.
Previews and check output are in `.previews/art-city-boiler-room/`; the maintained
[UI work report](../../../.reports/2026-11-ui-work-report/README.md) includes an
image and relative links to the verification files. The latest local layout is
recorded in the [boiler-height report](../../../.reports/2026-12-17-art-city-boiler-height/README.md):
boiler gaps measure 20, the network heading sits below its bank, and the process
clears the panel by 5 units. Equipment sizes, IDs, bindings, fonts and the complete
header remain. New readout stems and adjusted captions clear the close return
pipe. The pipe audit confirms 102 segments, 54 tees and two intentional shared
junctions, with 56 valid dots and no unintended joins. Desktop/phone fit, moved
valve hover/restoration, phone actuator touch and weather popup checks pass.
No browser errors or unauthorized writes occurred; the viewing session was signed
out. These pending layout changes are local and have not been deployed.

The subsequent [line-element refactor](../../../.reports/2026-12-17-art-city-line-elements/README.md)
preserves every named element's bounds and all 121 stroke endpoints/styles. The
line-based pipe audit retains 102 pipe/instrument segments and 56 valid dots.
All eight converted valve stems retain whole-symbol hover/restoration; desktop,
phone actuator touch and weather popup checks pass. The raster comparison differs
only at 19 corner pixels out of 1,915,400 in the 2× preview, where separate line
caps replace path joins. Geometry and layout are unchanged.

The [18 December valve alignment](../../../.reports/2026-12-18-art-city-valve-alignment/README.md)
moves the complete valve down 78.5 units to the exchanger-gap center (403.5),
onto the lower exchanger feed. The adjacent return pipe shifts right 5 units
for actuator clearance, and the redundant dot above the valve is removed.
Native measurements, the 102-segment/55-dot audit and desktop/phone checks pass,
including whole-symbol hover/restoration and phone actuator touch. Canvas size,
all 180 IDs, bindings, labels and symbol dimensions remain unchanged. No browser
errors or unauthorized writes occurred; the viewing session was signed out and
the temporary preview stopped. These changes remain local and uncommitted.

The [18 December gas-inlet move](../../../.reports/2026-12-18-art-city-gas-inlet/README.md)
places «Газ» below the last boiler at y=483, aligned with В1 and 60 units above
it. The header now feeds from below; its first branch is an unmarked elbow,
and the last branch gains the tee dot. All labels from `7e217e8`, bindings and
unrelated geometry are preserved. Native/pipe checks and desktop/phone previews
pass without browser errors or unauthorized writes; the viewing session is signed
out and temporary preview stopped. This follow-up remains local and uncommitted.

## Equipment labels — 16 December 2026

The diagram follows the shared [equipment naming standard](../../../.docs/mnemoschema-components.md#equipment-naming).
Only visible captions and matching accessible/alarm labels change; variables,
SVG IDs, bindings, expressions, schemas, collectors, positions and fonts remain unchanged.

| Role | Current diagram labels |
|---|---|
| Boilers | K1–K4 |
| Boiler-side pumps | НК1–НК6 |
| Network/consumer-side pumps | НС1–НС6 |
| Makeup pumps | НП1–НП2 |

The primary heat-exchanger pair continues boiler-pump numbering as НК5/НК6;
the secondary pair continues network numbering as НС5/НС6, avoiding duplicate names.
