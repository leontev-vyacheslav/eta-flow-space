# Котельная ЖК ART City — initial mnemoschema

Device code: `art-city-boiler-room`. Intended collector owner: **Node-RED A**.
The device is not yet present in the checked-in A export. This first step prepares
the SVG/CSS layout from the user-supplied old-dispatcher screenshot, dated
**22 November 2026, 10:24:58**. Its displayed readings and boiler states are historical
reference material, not current telemetry.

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
  It stays dimmed to **0.4**, with blank readings until weather integration.

Essential styling is embedded in the SVG for standalone viewing. The scoped CSS
adds whole-symbol valve hover, including both gas-valve lobes and all three
mixing-valve lobes, stems and actuators. Accessible labels use ARIA without native
title tooltips. The weather widget reserves the shared display contract; its
controller ownership is `art-city-boiler-room`.

## State contract to establish next

The current assets have **no `data-state` bindings** and no invented schema.
Date/time and readings are placeholders; grey pumps/burners are neutral artwork,
not evidence that equipment is stopped. No alarm severity is derived from the
old screenshot's `BoilerState1/2/3` or «НОРМА» captions.

Before binding, obtain the controller protocol/register map or old dispatcher
mapping and establish the exact readings, units, pump identities, boiler-status
codes, valve feedback and available alarm flags. The removed frequency-drive
artwork and readings do not establish a state-contract requirement.

Add the collector/schema and device registration as separate integration work.
No Node-RED flow, database row or production deployment is part of this layout.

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

This verifies the static layout. Dashboard loading, property popovers, live state
styling and controller behavior require the later registration/state contract.
Previews and check output are in `.previews/art-city-boiler-room/`; the maintained
[UI work report](../../../.reports/2026-11-ui-work-report/README.md) includes an
image and relative links to the verification files. Changes are local and undeployed.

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
