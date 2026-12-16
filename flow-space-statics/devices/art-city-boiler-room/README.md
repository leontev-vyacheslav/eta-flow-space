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
| Device | **36**, `art-city-boiler-room`, `Котельная ЖК "ART CITY"` |
| Flow | **14**, same code; A tab UID `1a5b55e16eff1d30` |
| Location | **16**, `г. Казань`, **55.79492003, 49.18254059** |
| Address | `Котельная ЖК "ART CITY", Казань, Респ. Татарстан, Россия, 420061` |
| Diagram | Self-referencing mnemoschema selector |
| Access | `admin-boiler-watcher` and `boiler-watcher` |
| Defaults | State TTL/history interval 10 minutes; list order 11 |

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
| Supply bypass | Valved connection from the network-pump discharge to the heat-exchanger primary inlet |
| Makeup | One 10 m³ tank, two parallel tank-outlet pumps and a flow sensor on each consumer-return makeup branch |
| Emergency makeup | One standard valve bypassing the tank and tank-outlet pumps |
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

The two consumer circuits retain their «Контур 1» / «Контур 2» descriptions in
the header and accessible connector labels; each pair uses short «Т1» / «Т2»
captions beside the process. The screenshot
does not identify the second circuit's service, so this layout does not assign
it to domestic hot water or another named load. Equipment abbreviations/numbering
are local drawing labels, not confirmed PLC tags.

## Native layout

- Canvas: **1100 × 780**; no equipment-group scaling. Header: `(10, 8)`,
  **1080 × 70**, with a 10-unit radius. Its Spring-2-style structure has the
  «Прочие параметры котельной» heading, date/time at left, weather below,
  six right-aligned **112 × 30** cards with 8-unit gaps, and an upper-right info icon.
  Cards repeat the two pressures and four consumer-leg temperatures; their meaning
  and units come from this site's drawing. The ПЧ cabinet and all its frequency
  readings, including the two header cards, are intentionally removed.
- Boiler bodies: **65 × 70**, at `x=185`, `y=150/260/370/480`.
  Burner bodies: **40 × 30**, radius 5. Captions and accessible labels use
  «Котёл K1» through «Котёл K4», with Latin `K`. Flames await confirmed operating signals.
- Each boiler's horizontal supply/return outlets are **45 units apart**, increased
  by **10** from the original 35: the upper line moves up 5 and the lower down 5.
  Supply axes are `163/273/383/493`; return axes are `208/318/428/538`.
  Circulation-pump centers stay fixed and both connecting stubs are 9 units long.
  The НК captions move up 5 with the upper lines; boiler bodies and burners stay fixed.
- Gas branches and their complete valve assemblies are centered on the boiler
  bodies at **y=185/295/405/515**, moved up **15 units**. The gas tee dots follow
  the branches, and the common header ends at the fourth branch at y=515.
- Boiler supply/return headers: **x=300 / x=350**, with **50 units** of horizontal
  separation (increased from 30). Return branches and the primary-supply crossing
  gap follow the moved header. Connections run straight from the first supply
  outlet at **y=163**, the first return outlet at **y=208**, and the final return
  outlet at **y=538**. The earlier 5-unit steps are removed.
- Pump frames: **27 × 27**, radius 3; rotor radius 10.
  Network-pump centers: `(510, 163/205/247/289)`. The complete bank, its mixing
  valve and supply instruments move up 5 with the straightened upper supply.
- Heat exchangers: local **50 × 70** bodies at `(650,381)` and `(650,476)`.
  Primary and secondary manifolds remain separate on both exchangers.
- Tank: shared **32 × 80** body at `(185,638)`. Solid blue fill is symbolic;
  the screenshot supplies a volume, not a measured level. Its caption is
  «Бак подпитки», with the original 10 m³ volume below it.
- Instruments: **55 × 12**; the two pressure frames are **65 × 12** to fit
  `кгс/см²`. Readings use 9 px text; other text uses 10 px.
- Makeup flow instruments: standard **55 × 12** frames at **(773,351)** /
  **(823,556)**, showing placeholder m³/h values. Horizontal 23-unit stems connect
  their left edges to the vertical makeup pipes at **(750,357)** / **(800,562)**,
  with normal radius-1.5 tee dots. The pipes continue through the former circular
  symbol positions. The upper reading and secondary-pump heading leave НС5 clear.
- Valves: unified 16 × 10 bodies; mixing bodies add a downward third port.
  Actuated valves retain 11-unit stems and 8 × 8 actuators above the pipe.
  All four gas valves now use Nurlat-5 HV5's body/stem/actuator geometry,
  oriented for their horizontal branches. Their neutral grey fill does not
  assert a measured closed position or copy Nurlat's feedback polarity.
  The primary-bypass valve at `(575,360)` uses a complete assembly rotated 90°,
  with its actuator on the right. One complete valve at `(280,610)` replaces
  the two earlier emergency-line symbols; its caption moves above the actuator.
- Own-needs radiator: body at **(668,224.5)**, vertically centered at **y=245.5**
  between the headers at **y=163 / y=328**. Both pipe stubs have equal lengths
  (71.5-unit vertical runs plus 18-unit horizontal runs). The complete radiator
  and caption move together to retain centering after the supply alignment.
- All non-gas pipelines and their dots are **black**; gas remains orange.
  End connectors alone retain red «Т1», blue «Т2», cyan «В1» and orange «Газ»:
  **10 × 10** triangles without outlines, with centered captions below.
  Verbose consumer-direction captions are removed.
- All **58** dots mark actual three-direction tees, including the eight consumer
  instrument stems and two new makeup-flow stems. Deliberate 12-unit gaps separate
  pipe crossings.
- Weather uses the existing Spring-2/Nurlat-5 station artwork without scaling.
  The translated group is at `(6,0)`: effective hitbox `(19,44)`, **27 × 27**;
  artwork `(21,45)`; temperature baseline `(51,54)`; description `(51,57)`,
  **65 × 19**, with 8 px text and two-line wrapping. The readout clip is **68 × 33**.
  Opacity is **1** for available cached weather and **0.4** with blank readings
  when weather is absent. The source remains this site's collector state.

Essential styling is embedded in the SVG for standalone viewing. The scoped CSS
adds whole-symbol valve hover, including both gas-valve lobes and all three
mixing-valve lobes, stems and actuators. Accessible labels use ARIA without native
title tooltips. The weather widget reserves the shared display contract; its
controller ownership is `art-city-boiler-room`.

## State contract to establish next

The header binds collector time, availability and optional weather. The minimal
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

Standalone Chromium checks cover desktop and phone fit, all reading placeholders
and header cards, text clipping/overlap, black pipes/dots, short coloured connectors,
removed artwork, equipment inventory, mixing/gas valve hover and restoration,
and phone actuator/weather tapping: **94 checks passed**, with no browser errors.
Focused checks cover the two flow sensors, their zero-flow typography fixture,
50-unit header spacing, single emergency valve, complete bypass valve and centered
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
image and relative links to the verification files. Production now serves the same
SVG/CSS; these standalone checks do not establish live telemetry behavior.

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
