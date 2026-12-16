# Нурлат, котельная №5

## HV5 standard appearance — 30 November 2026

HV5 now uses a white body and blue **#0000FF** actuator outline when
`isGasValveOpenCommand === true`; otherwise the body is grey **#808080** and the
actuator outline is black. The source explicitly defines **0 = close, 1 = open**.
These colours describe the existing command feedback, not measured position;
the property popover retains the original command label. Missing feedback keeps
the neutral grey/black appearance. The other valves retain their existing colours.

The 16 × 10 body, 11-unit stem, 8 × 8 white actuator and rotation about **(140, 281)**
are unchanged. The upright HV5 caption now ends at **x = 116**, leaving the standard
**5-unit gap** before the left actuator edge at **x = 121**. Body/actuator outlines
remain **0.5**, the stem **1**; grouped yellow hover and the single-property popover
apply to both body halves, stem and actuator.

## Unified valve interaction — 20 November 2026

Applied the latest Spring-2/Tsarevo-1 `.valve` grouping and hover rules to
**HV1–HV5 and M1/M2**. All body paths, body state expressions, positions, rotations,
captions and connected pipes are preserved. Each HV stem is now a `valve-stem`
path with pointer events on its stroke; its square actuator becomes a white path
of the same **8 × 8** geometry. Hovering either body half, the stem or actuator
highlights the whole HV assembly. All three lobes of M1/M2 remain in one path.

Every group has its existing ordered body properties and suppresses group
colorizers, so stem/actuator clicks open the same details as the body. HV details
still contain one output-feedback field; M1/M2 retain opening command followed by
closing command. Actuators stay white/black, while the body keeps its original
blue/grey command-feedback fill. No measured-position or alarm meaning is added.
Normal body/actuator outlines are **0.5**, stems **1**, with **1-unit** yellow hover
outlines and state restoration on leave.

See the [shared valve standard](../../../.docs/mnemoschema-components.md#unified-valve-bodies-and-three-way-valves)
and [before/after and browser checks](../../../.reports/2026-11-20-valve-followup/README.md).
These are local static changes, not a production deployment.

The `nurlat-5-boiler-room` tab (`93dc403dd0a3e7b1`) is prepared in
[Node-RED B's flow file](../../../flow-space-nodered-b/flows.json). It follows the existing
boiler-room pattern: a periodic `modbus-read`, sequential `modbus-getter` nodes, one
`data_convert` function per block, `joinData`, and explicit `collect-device-state` mapping.

The controller endpoint is **10.10.3.20:502**, **Modbus TCP**, **unit 1**. All requests use
**function 03 — Read Holding Registers**. The stock Modbus client uses `tcpType: DEFAULT`
(MBAP framing). Its temporary connection address inside B is **127.0.0.1:15020**.

## Parameter source and scope

Source: `.docs/.sources/Карта регистров Нурлат.xlsx`, sheet `Лист1`.
[source-map.json](source-map.json) records the workbook hash, row, `ip_*` variable,
zero-based register, bit, source description, normalized state path and unit conversion
for every collected parameter.

All **146 named rows marked `R`** are collected: **109 BOOL**, **13 INT**, **24 REAL**.
The 83 `R/W` settings, 42 `W` commands and unnamed reserved fields are outside this tab's
scope. Readable command-feedback bits explicitly marked `R`, such as `ip_K1_1_Start`,
remain available as feedback values. There are no Modbus write nodes.

| Read block | Zero-based registers | Words | Decoded fields |
|---|---|---:|---:|
| StatusBits | 0–12 | 13 | 109 |
| AlarmInputs | 15–25 | 11 | 11 |
| RoomMode | 35–36 | 2 | 2 |
| TemperatureTargets | 56–59 | 4 | 2 |
| TemperatureRise | 66–67 | 2 | 1 |
| Temperatures | 92–111 | 20 | 10 |
| PressuresLevels | 112–133 | 22 | 11 |

The sequence reads **74 words in seven requests**, once per **60 seconds**. The client
serializes requests, adds a 150 ms command delay and uses a 4-second request timeout.
Every block validates its response length. A failed read stops the remaining sequence;
only the final successful converter marks the joined message complete. The collector
also requires all 146 named source fields before producing a state. Both debug nodes
are initially inactive.

The workbook's Modbus reference column is independently checked against the numeric
register/bit columns. In particular, alarm/fault bits are decoded at the workbook's
registers 9–12, resolving the inconsistent descriptive labels in the legacy archive.

## Decoding and mapping

Converters preserve the workbook's exact `ip_*` names and native units. BOOL values
become booleans, INT values use signed 16-bit decoding, and REAL values use the CODESYS
layout verified against live data: low 16-bit word first, big-endian bytes within each
word. `Buffer.from(source).swap16().readFloatLE(offset)` decodes a copied buffer.

`collect-device-state` maps each source explicitly and comments its register and meaning.
The state contains **120 booleans**, **2 integer mode/state values**, **24 real values**
and a separate `Date.now()` timestamp. The API supplies `isConnected`.

| State section | Source and meaning |
|---|---|
| `tempOutAir`, `tempRoomAir` | TE1 outdoor air, TE2 room air |
| `tempOutNet`, `tempInNet` | TE9 network supply, TE10 network return |
| `pressOutNet`, `pressInNet`, `pressGas` | PE9 after network pumps, PE10 network return, PE11 gas |
| `pressBoilerCircuit` | PE5 boiler-circuit pressure |
| `heatExchanger` | TE7 after / TE8 before the exchanger and PE8 before the exchanger |
| `levelBoilerMakeupTank`, `levelNetworkMakeupTank` | PE6 and PE7, respectively; current normalized units are percent |
| `boilerRoomMode`, `boilerRoomState` | `ip_Kot_Mode`, `ip_Kot_State`; enum descriptions match the workbook |
| `tempOutNetSetpoint`, `tempBoilersSetpoint`, `boilerCircuitTemperatureRise` | `ip_Cascad_SP_TE_C`, `ip_Cascad_SP_TE_K`, `ip_Cascad_IncT` |
| `boilers[0..1]` | К1.1, К1.2: lock/run/fault, read-only command feedback, alarm-list bit, pump dry-run alarm/input, inlet/outlet temperatures and pressures |
| `boilerValves[0..1]` | M1, M2: opening/closing command feedback |
| `boilerPumps[0..3]` | H1.1, H1.2, H2.1, H2.2: run and start-error status |
| `boilerMakeupPumps[0..1]` | H3.1, H3.2: run and start-error status |
| `networkMakeupPumps[0..1]` | H4.1, H4.2: run and start-error status |
| `networkPumps[0..1]` | H5.1, H5.2: run and start-error status |
| `sensors` | Each TE/PE fault and each available H/L/HH/LL active flag, mapped independently |
| Alarm and valve fields | Independent alarm-list flags, original INT alarm inputs, valve output signals and audible-alarm output signals |

Workbook pressures are **кгс/см²**. The collector converts them to the existing boiler-room
state convention **бар** with `×0.980665`; it does not apply the MPa `×10` conversion used
by some other controllers. Temperature stays °C; level stays metres. Real state values
use seven significant digits. Null/undefined and non-finite real values become null;
valid zero/false values are preserved.

`tempBoilersSetpoint` retains the established boiler-room name for `ip_Cascad_SP_TE_K`.
The workbook's description calls this a network supply target while the variable and
panel label use `TE_K`; the source description is retained without assigning additional
physical meaning. Heat-exchanger measurements likewise retain neutral inlet/outlet names.

`isFault` and `isAlarm` on each boiler come from different PLC bits. Alarm-list booleans
and the original INT alarm inputs also have separate state properties. No alarm is
inferred from measured pressure, temperature, stopped pumps or another flag.

## Optional cached weather

Each complete PLC poll reads `weather:location:<objectLocationId>` through the shared
`getWeatherFromCacheAsync` helper and adds an optional `weather` object before state persistence.
Its fields are `temp` (°C), `pressure` (hPa, sea level), `humidity` (%) and optional
`wind.speed`/`wind.gust` (m/s), `wind.deg` (degrees). Only these fields are copied; the complete
provider response stays in the separate location cache. Wind/gust absent from the response remain
absent; unavailable other numeric fields are `null`. Missing, expired or malformed cache entries
omit `weather`; read errors warn without preventing PLC state storage. The measured `tempOutAir`
remains TE1. New API history samples include weather automatically, while older states without it
remain schema-valid. No migration or history backfill is needed.

Nurlat-5 also copies optional `weather.description` and `weather.icon` strings from the first
entry in the provider's `weather` array, for example `"пасмурно"` and `"04d"`.
Missing, blank or non-string metadata is omitted without discarding numeric weather readings.
Both fields remain optional in the schema, with hidden read-only text editors.

The top panel's weather-station icon uses black **0.5-unit** strokes and a **27 × 27** click target
starting at **(13, 44)**, below the clock; its artwork is translated to **(15, 45)**.
These are the user's revised 20 November coordinates. Its full square is clickable; decorative
artwork does not intercept clicks. The ordered popover shows description, temperature, sea-level
pressure, humidity, wind speed, wind direction and gust speed. Weather schema labels are popover-only
(`editor.visible: false`), so they add no visible controls to the parameters form.
Absent weather dims the icon and opens no empty popover; absent gusts are omitted, and nullable
readings display **—** with their units. Hover uses the existing yellow outline and restores the
normal appearance on pointer leave. Other top-panel cards and bindings remain unchanged.

The weather column now shows **temperature first**, at **(45, 54)**, followed by a
multiline description in a **65 × 19** box at **(45, 57)**. Both use the user's **8 px**
font. The description uses 9-unit line spacing and wraps to at most two lines. When it still exceeds
the available space, an ellipsis indicates the remaining text. Clicking the description or tapping
the station icon shows the full value in the existing popover. Missing values remain blank.

The description uses an SVG `foreignObject` with an XHTML `div` and the existing `data-state-eval`
binding, so no UI bundle or backend changes are required. Hover retains bold feedback. The station
artwork, icon click target, all existing cards and device ownership remain unchanged. The text clip
now extends to a local y=76 (75.8 for Muslum), keeping both description lines inside the header.
See [before/after images and browser checks](../../../.reports/2026-11-20-weather-wrap/README.md).

The UI's nested-property traversal retains the complete `weather.wind.*` path. Deploy the UI
bundle changes as well as the SVG, schema and manifest for these bindings and null formatting.

## Parameters form

The schema's root `ui` enables tabs and defines every group referenced by the
field editors: states (1), alarms and inputs (6), sensors (5), boilers (2), pumps (3),
valves and output signals (4), and operating mode and setpoints (7). These IDs
follow this site's existing assignments. All editors remain read-only.
The dashboard parameters form and map details use these root group definitions.

On 17 November, Playwright reproduced a blank dashboard on opening «Параметры»
because the root `ui` was missing (`Cannot read properties of undefined (reading
'useTabs')`). With the corrected local schema and live API state, all seven groups
and 148 fields rendered on desktop and phone; desktop editors were verified read-only,
and diagram return/reload checks passed. Only the schema request was overridden;
the schema and manifest change has not been deployed.

## Mnemoschema

`mnemo-schema.svg` preserves the supplied legacy topology: К1.1 and К1.2, four boiler
circulation pumps with M1/M2 mixing valves, two parallel heat exchangers, two network
pumps, and independent tank/makeup-pump circuits. It uses the established native component
units from **Кирова, Гагарина, Комарова and Весна-2**. See the
[shared component standard](../../../.docs/mnemoschema-components.md) and its
[machine-readable dimensions](../../../.tools/diagram-renderer/component-standard.json).

The canvas is **880 × 486** (`viewBox="0 4 880 486"`). Boilers are 65 × 70, burners
40 × 30, pump frames 27 × 27, reading boxes 55 × 12 and emergency tiles 43 × 43.
The font scheme accepted on 16 November uses **9 px** for sensor readings and numeric setpoints,
**7 px** for emergency-tile captions, and **10 px** for all other text, including sensor
tags, boiler statuses, timestamps, headings and tank/pump/makeup captions. Multiline
captions use 12-unit baseline spacing, with small caption-position adjustments to avoid
overlap. Component groups have no compensating scale. Equipment dimensions, reading
frames, fonts, strokes and radii follow the current shared standard for further work.
The parameter-panel heading is **«Прочие параметры котельной»**, following
`labels.otherParameters` in the shared profile.
All six top-panel cards are **112 × 30** with **6-unit** gaps, at x =
**158, 276, 394, 512, 630, 748** and y = **40**. Their captions and values are
centered; the row's right edge remains **860**. On 27 November 2026, the final
«Состояние» and «Режим работы» cards were narrowed from 144 to 112 units and
the row was repositioned to preserve its spacing and right alignment.
The taller canvas accommodates the lowered makeup assemblies. Native component sizes
stay fixed; the application's responsive fit, pan, pinch and zoom behaviour remains available.

Both boiler groups are translated 2.65 units upward so their fixed supply and return
pipes have equal 13-unit clearances from the resized body top and bottom. The 65 × 70
bodies, 40 × 30 burners and ten 27 × 27 pump frames retain their previous centers;
connected pipe endpoints meet the resized edges. Gas inlets remain centered, and flame
instances remain 18 × 27.

The upper exchanger fragment is raised 14 units: its primary supply takeoff aligns
with the boiler supply at y = 132. Both exchangers, the network-supply header, TE7/PE8/TE9,
arrow and captions move together. Lower return headers and pumps stay in place, with
extended exchanger connections and the existing crossing bridges retained.

The boiler-pump, network-pump and both makeup summaries use restored rounded white
cards. Each frame and label share the original ordered alarm properties. Normal borders
are grey at 0.5; any associated alarm/input flag gives a red border at 1 and red text.
Labels use the agreed 10 px font. Hovering either the frame or its label highlights the
border in yellow; text retains bold hover feedback. Both targets open the same details.

The two makeup cards are 88 × 44, centered at x = 335 / 745 above HV2/HV4, with their
top at y = 326. Three-line captions retain the standard font and leave five units between
the network card and its return pipe. Boiler-pump cards are 64 × 28; the network-pump
card is 110 × 24. All corners use radius 10. The boiler return elbow is lowered from
y = 330 to 340 to clear the restored second boiler-pump card; its connections are preserved.

Essential fonts and stroke rules are embedded in the SVG for standalone previews. Boiler
and pump strokes are 1 in every state; instrument strokes are 0.25 / 0.5 / 1 for
normal / warning / alarm. Emergency-tile borders stay at 0.5, including hover. Other
hover outlines use 1. Radii are 10, except burner corners 5, pump-frame corners 3 and
junction dots 1.5. The scoped stylesheet retains yellow hover feedback. Pipe bridges
mark crossings; filled dots mark connections. All five parallel pump groups have matching
1.5-radius black junction dots at both common headers. Gas pipework uses Spring-2's approved orange
`#FF9800`. Both gas takeoffs align with the vertical centers of their boiler bodies.
HV5 keeps its actuator on the left and remains upstream of both takeoffs, 25 units below
the lower branch; its label moves together with the valve. The user's removal of the
first gas-junction dot is preserved.

Below ТО1, the primary-return branch at (546, 258) has a junction dot. The bend below
ТО2 at (610, 258) has no dot; the crossing bridge between these points is preserved.

PE6 and PE7 are regular, separate level instruments beside the tanks. Each has
its original 55 × 12 frame, 9 px percentage reading, stem and junction dot connected
to the tank-fill pipe, with its tag below. Their frames are at global (104, 398)
and (544, 398), leaving six units of clearance to the corresponding tank. Sensor
normal/warning/alarm colours and the original six ordered properties remain on the
instrument frames. Tanks show only their graphical filling level.

Both makeup assemblies have the same added spacing. Fill headers, HV1/HV3, level
sensors, sources and upper captions move down 30 units. Tank inlet drops grow from
4 to 16 units, adding 12 more units above the tank bodies and outlet equipment; both
tanks, all four makeup pumps and HV2/HV4 therefore move down 42 units overall. Their
summary cards sit separately above HV2/HV4. Tank and upper-pump captions retain the
30-unit offset to stay above the fill headers. Pump manifolds and both junctions follow;
the fixed boiler/network
connection points remain connected through extended return/makeup pipes.

The Н5 network-pump pair is centered at x = 750.75 in the clear space between the wider
PE9 reading box's right edge at x = 707.5 and the makeup vertical at x = 794. Its common
headers at x = 724.75 / 776.75 leave equal 17.25-unit gaps; pump labels, caption and both
junction dots follow the pair.

PE5, TE8, PE9 and TE10 reading frames share the top edge at y = 297. PE5's side branch
and junction follow its center at y = 303. PE10's upper stem is 16 units, matching the
upper instrument row; TE10's lower stem is 19 units, matching TE8. Their labels and
values move with the frames, preserving the existing properties and diagnostics.

The emergency panel is directly below the parameter panel and contains connection,
security, fire, CO and methane tiles in the Kirov order. Its tiles are native 43 × 43,
with placement translations only. The connection tile binds solely `isConnected` and
turns red when disconnected. Both sound-output tiles are omitted; their fields remain
collected and available in Parameters.

The diagram exposes **146 state leaves**: 144 mapped PLC parameters, `timestamp`, and
API-provided `isConnected`. The complete model still has 148 leaves. Existing ordered
property lists, units, enum meanings and independent alarm/input flags are preserved.
No controller-specific JavaScript plugin is needed.

| Diagram | State binding |
|---|---|
| TE1 / TE2 | Outdoor / room air cards |
| TE3 / TE4; PE1 / PE2 | К1.1 outlet / inlet temperatures and pressures |
| TE5 / TE6; PE3 / PE4 | К1.2 outlet / inlet temperatures and pressures |
| TE7 / TE8; PE8 | Common exchanger outlet / inlet temperatures and inlet pressure |
| TE9 / TE10 | Network supply / return temperatures |
| PE9 / PE10 | Pressure after network pumps / network-return pressure |
| PE5 | Boiler-circuit pressure |
| PE6 / PE7 | Boiler / network makeup-tank levels |
| НК1.1, НК1.2, НК2.1, НК2.2 | `boilerPumps[0..3]` |
| НП3.1, НП3.2; НП4.1, НП4.2; НС5.1, НС5.2 | Boiler makeup, network makeup, network pumps |
| M1 / M2 | `boilerValves[0..1]` opening/closing command feedback |
| HV1 / HV2; HV3 / HV4; HV5 | Tank-fill/makeup output feedback for each circuit; gas-valve output feedback |

Instrument associations come from `source-map.json`. PE9 stays on the pump-discharge side.
PE8 keeps the legacy drawing's upper-header placement and the source description “before
ТОА”, without reinterpreting that channel. Each instrument shows its own sensor-error,
warning and alarm flags. Running/stopped pumps do not generate inferred faults. Boiler
fault/alarm and pump dry-run/input signals remain independent and available in their details.
Valve colouring represents command feedback, not measured valve position. HV5 uses
the standard white/grey body and blue/black actuator outline described above;
the other valves retain blue/grey body colouring.

Pressures retain the existing bar conversion. Tank levels use **percent** after the
21 November normalization: the supplied network level `89.82943` displays as
**89,83 %**. Both 32 × 80 tank symbols now have rounded upper corners (radius 10),
square lower corners and a flat bottom, with solid **#0083CD** water rising from
the bottom. Artwork clamps to 0–100%; numeric readings retain the actual value.
Missing/non-finite levels leave the tank empty without any numeric text or
«Нет данных» caption. The nearby PE6/PE7 instruments display numeric percentages
using the regular 9 px reading style and schema formatting. The standalone
null/undefined text overrides were removed on 30 November; initial SVG text
remains in place until a bound value is formatted. The
reusable tank artwork is defined once as `nurlat5-water-tank` in SVG `<defs>`;
each tank instance uses `<use>` and supplies only the normalized water dash length.
Shared artwork remains unbound, and its background stays opaque. Tank outlines
stay black and highlight yellow on hover; sensor diagnostic colours belong to the
separate instrument frames. Tank and instrument each retain their level/diagnostic
popovers. External pipe connections and surrounding equipment retain their positions.
The requested 30-unit height increase extends the bodies downward from y = 397 to 477, with the canvas
height increased by 30 to retain the bottom margin. Hidden outlet drops extend to
the new bottoms; external pump connections remain at y = 413.
See the [tank verification report](../../../.reports/2026-11-21-water-tank/README.md).
Earlier [reuse](../../../.reports/2026-11-21-water-tank-reuse/README.md) and
[centred-reading](../../../.reports/2026-11-21-water-tank-values/README.md) reports
record the preceding variants. The latest [separate-instrument report](../../../.reports/2026-11-21-water-tank-instruments/README.md)
records the restored regular instruments and graphical-only tanks.
Null numeric readings use a dash; zero readings remain zero. The ambiguous
`tempBoilersSetpoint` keeps the label **Задание TE_K**. The information icon starts with
connection and timestamp, followed by measured boiler-circuit temperature rise.

Verification uses the supplied dump with browser-only device metadata and synthetic state
cases, not new controller polling. The [summary-card report](../../../.reports/2026-11-16-summary-cards/README.md)
records the restored state-aware frames, makeup-card placement and desktop/phone checks.
The [makeup-spacing report](../../../.reports/2026-11-16-makeup-spacing/README.md)
records the lowered assemblies, longer tank inlet drops and expanded canvas. The
[sensor-alignment report](../../../.reports/2026-11-16-sensor-alignment/README.md)
records PE10/TE10 stem lengths and the aligned lower reading row. The
[equipment-dimension report](../../../.reports/2026-11-16-equipment-dimensions/README.md)
records the current 65 × 70 boilers, 40 × 30 burners and 27 × 27 pump frames, with
preserved centers and adjusted pipe endpoints. The [rounded-component report](../../../.reports/2026-11-16-rounded-standard/README.md)
records 55 × 12 sensor frames, the stroke palette, radii and state checks. The
[55-unit reading-width report](../../../.reports/2026-11-16-sensor-width/README.md)
records the preceding widening and longer-value checks. The [font verification report](../../../.reports/2026-11-16-font-trial/README.md)
records the current font roles, layout checks and desktop/phone previews. See the [component-standardization report](../../../.reports/2026-11-15-nurlat-standardization/README.md)
for native 100% and dashboard comparisons, state/interaction checks and phone evidence.
The [initial diagram report](../../../.reports/2026-11-15-nurlat-5-diagram/README.md) preserves
the earlier layout history. Changes remain local until deployment is authorized.

## Persistence and deployment

The [database registration migration](../../../database/migrations/2026-11-16-add-nurlat-5-boiler-room.sql)
was applied and verified in production on **16 November 2026**: device **35**, flow **13**,
its own mnemoschema selector and access for
`admin-boiler-watcher` and `boiler-watcher`. The display name is `Котельная Нурлат-5`;
state TTL and history interval are 10 minutes, with list order 10. The supplied address
is **РТ, Нурлат, ул. Ленинградская, 15А**. After the initial registration without a map
location, the [location migration](../../../database/migrations/2026-11-16-add-nurlat-5-location.sql)
added location **15**, locality `г. Нурлат`, and the user's coordinates
**54.43420093, 50.82059551** (rounded to eight decimal places). Database and production
API list/detail checks confirmed the registration and location; the viewing session was
signed out. All 18 isolated migration checks passed. Controller type remains unassigned.
That registration deferred emergency monitoring until telemetry storage was enabled.
See the [database migration log](../../../database/README.md)
and [verification report](../../../.reports/2026-11-16-nurlat-5-database/README.md).

On **17 November 2026**, the [watcher migration](../../../database/migrations/2026-11-17-add-nurlat-boiler-watcher.sql)
created `nurlat-boiler-watcher` (user **8**) with operator role and access only to this
boiler room. Its generated password has 10 characters and is kept outside Git; the
migration stores only its bcrypt hash. The existing `boiler-watcher` access was confirmed
and preserved. Sign-in, the one-device list, device details, rejection of an unrelated
device and sign-out passed through the production API. All 13 isolated migration
checks passed. See the [watcher verification report](../../../.reports/2026-11-17-nurlat-watcher/README.md).

The current collector has **`DEVICE_CODE = 'nurlat-5-boiler-room'`**. It awaits the
existing storage helper with that code and tab ID before assigning `msg.deviceState`.
Production live telemetry and stored history were confirmed on **17 November 2026**.

The [emergency migration](../../../database/migrations/2026-11-17-add-nurlat-5-emergency-rules.sql)
was applied on **17 November 2026**, creating emergency registration **25** with
**80 reasons covering 93 PLC boolean flags** and a **three-minute** history interval.
It covers CO/CH₄, fire/security, pressure and dry-run protections, boiler faults/locks,
pump start errors and all available sensor faults and H/L/HH/LL threshold flags.
Alarm-list/input pairs and each boiler's fault/alarm pair activate one reason per
event; warning and alarm levels remain separate. Connection loss is the dispatcher's
built-in reason **100**. All 124 evaluator checks and 12 isolated PostgreSQL scenarios
passed. The watcher's live emergency feed and stored emergency history matched the
corresponding captured PLC samples; the session was signed out. See the
[emergency verification report](../../../.reports/2026-11-17-nurlat-5-emergency-rules/README.md).
This task changed database configuration only; it performed no collector deployment
or service restart.

The earlier live validation used a separate disposable Node-RED runtime inside B's container, with an
observer in place of the inactive state debug node. Its initial polling interval was
shortened to 10 seconds for one test cycle; the saved tab uses 60 seconds.

## Temporary forwarding through .249

The forwarding path prepared on **10.10.0.246** is:

```text
Node-RED B 127.0.0.1:15020
  → temporary Node.js TCP/Unix relay inside B
  → /data/.nurlat5-controller.sock (B's shared directory)
  → SSH master on .246, logged in to eta-leo@10.10.0.249
  → 10.10.3.20:502, connected from .249
```

The host path of the Unix socket is
`/home/admin-leo/eta-flow-space/flow-space-nodered-b/.nurlat5-controller.sock`.
The SSH control socket is `/tmp/nurlat5-249-unix-forward.sock` on .246. The relay's PID
file is `/tmp/nurlat5-forward-relay.pid` inside B. The relay listens only on B's loopback;
the Unix socket is group-readable/writable. No firewall rules or persistent service
configuration were changed. The earlier unused Docker-bridge TCP forwarding was closed.

The temporary forwarding was released at the user's request on **2026-11-14**. The
relay had already exited; its stale PID file, the SSH master and both temporary sockets
were removed. Port **15020** was verified free on .246 and inside B. This tab's temporary
client address requires forwarding to be recreated before polling through that address.

The relay disappears when B's container restarts and the SSH session was not installed
as a service. Keep the old `ETA$RealTimeDeviceReader` stopped while this tab polls, because
the previous old-system connection prevented an additional connection from opening.

To stop this forwarding, first disable the new tab if it has been imported. Then run
on **.246**:

```sh
docker exec eta-flow-space-nodered-b sh -c 'kill "$(cat /tmp/nurlat5-forward-relay.pid)"; rm -f /tmp/nurlat5-forward-relay.pid'
ssh -S /tmp/nurlat5-249-unix-forward.sock -O exit eta-leo@10.10.0.249
rm -f /home/admin-leo/eta-flow-space/flow-space-nodered-b/.nurlat5-controller.sock
```

The source flow can later use direct access by changing only its client host/port to
`10.10.3.20:502`, after that route becomes available.

## Verification

The [local report](../../../.reports/2026-11-14-nurlat-5-boiler-room/README.md) contains the
live register capture, complete live state, formatted function sources, importable tab
export and verification results. Checks cover every workbook address and mapped value,
all 109 bit positions, null/undefined preservation, non-finite floats, malformed block
handling, schema/UI-helper compatibility and the guarded/awaited persistence contract.
All 174 pre-existing B nodes remain byte-equivalent as parsed JSON objects.

## Burner glow standard — 17 November 2026

Both burner backgrounds remain **#808080** while stopped or running. The existing
flame instances use Spring-2's orange glow: the same **3-second ease-in-out
infinite** keyframes, scoped to this diagram with a unique animation name. This
replaces the earlier dark running background and inner static flame shadow. The
legacy filter definition is retained, while its inner artwork reference is removed.
Original flame paths, 18 × 27 instances, 40 × 30 burner geometry and hit targets
are unchanged.

Each existing running predicate still controls flame visibility. Boiler-body,
locked/fault and pump colours retain their existing meanings. All ordered
`data-state` lists, hints and other expressions are preserved; only the two
burner fill expressions now assign the constant grey background. The original
full-detail burner popovers remain available. CSS glow artwork passes pointer
events through to those targets.

Before/after screenshots, synthetic state checks and desktop/phone evidence are
recorded in `.reports/2026-11-17-standard-burner-glow/`. These files remain local;
no deployment or controller change is implied.

## Equipment labels — 16 December 2026

The diagram follows the shared [equipment naming standard](../../../.docs/mnemoschema-components.md#equipment-naming).
Only visible captions and matching accessible/alarm labels change; variables,
SVG IDs, bindings, expressions, schemas, collectors, positions and fonts remain unchanged.

| Role | Current diagram labels |
|---|---|
| Boilers | K1.1, K1.2 |
| Boiler pumps | НК1.1, НК1.2, НК2.1, НК2.2 |
| Network pumps | НС5.1, НС5.2 |
| Boiler/network makeup pumps | НП3.1, НП3.2 / НП4.1, НП4.2 |

Existing numeric/dotted suffixes and physical pump numbers are preserved.
Earlier protocol/workbook tag descriptions remain source references.
