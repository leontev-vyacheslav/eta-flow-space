# Котельная ЖК Беседа

Device `chatter-boiler-room` is registered as device 37, flow 15, location 17,
with Node-RED A tab `4b2fb9f98ef84f13`. Legacy identifiers are building 661,
access point 1118, measurement device 2137 and channel 2834.

Polling uses one shared stock Modbus TCP client at `46.191.227.116:502`, unit 1.
A stock `modbus-read` starts after 5 seconds and repeats every **30 seconds**.
The three sequential FC03 blocks are **1–12**, **13–36** and **37–50**, with counts
12, 24 and 14. They cover all 25 float32 values in low-word-first order. The groups
0–20, 24–68 and 72–96 identify the corresponding float starting-byte offsets in the
original full response.

Each checked `data-convert` output goes to `join-data` and triggers the next getter.
The first converter creates polling-cycle metadata that both downstream getters
preserve. The join waits for 25 PNU fields grouped by the polling message ID.
Partial groups time out after 20 seconds and the collector discards them. A complete
cycle feeds `collect-device-state` and the debug output. Float32 values retain seven
significant digits. Nonfinite numeric channels and unknown binary contact codes become null.

Weather uses location 17 and the shared Weather subflow every 600 seconds. Its output
is disconnected, following Spring-2. Each completed PLC cycle reads available cached
weather and stores the time of its successful poll. The state TTL is 600 seconds,
weather TTL 1800 seconds and database history interval 10 minutes. The old polling
service on machine 249 is disabled.

The data schema includes units, read-only editors and charts for numeric fields.
The added PLC properties are optional so earlier timestamp/weather-only history remains
valid. Runtime hours and minutes keep their individual legacy channels. A field in the
legacy register description incorrectly calls address 49 the pump-stop button. The
channel template and live values identify this pair as supply pressure.

| Registers | State field | Meaning | Unit |
|---|---|---|---|
| 1–2 | `pressInNet` | Давление обратки | бар |
| 3–4 | `tempOutNet` | Температура подачи | °С |
| 5–6 | `tempInNet` | Температура обратки | °С |
| 7–8 | `tempOutAir` | Температура наружного воздуха | °С |
| 9–10 | `pressOutSrcW` | Давление исходной воды | бар |
| 11–12 | `levelDt1` | Процент заполнения подземного резервуара ДТ | % |
| 13–14 | `networkPumps[0].operatingTimeHours` | Наработка сетевого насоса 1 (часы) | ч |
| 15–16 | `networkPumps[0].operatingTimeMinutes` | Наработка сетевого насоса 1 (минуты) | мин |
| 17–18 | `networkPumps[1].operatingTimeHours` | Наработка сетевого насоса 2 (часы) | ч |
| 19–20 | `networkPumps[1].operatingTimeMinutes` | Наработка сетевого насоса 2 (минуты) | мин |
| 21–22 | `networkPumps[2].operatingTimeHours` | Наработка сетевого насоса 3 (часы) | ч |
| 23–24 | `networkPumps[2].operatingTimeMinutes` | Наработка сетевого насоса 3 (минуты) | мин |
| 25–26 | `networkPumps[0].isWorking` | Режим работы (сетевой насос №1) |  |
| 27–28 | `networkPumps[1].isWorking` | Режим работы (сетевой насос №2) |  |
| 29–30 | `networkPumps[2].isWorking` | Режим работы (сетевой насос №3) |  |
| 31–32 | `networkPumps[0].isAlarm` | Авария (сетевой насос №1) |  |
| 33–34 | `networkPumps[1].isAlarm` | Авария (сетевой насос №2) |  |
| 35–36 | `networkPumps[2].isAlarm` | Авария (сетевой насос №3) |  |
| 37–38 | `isCH` | Метан |  |
| 39–40 | `isCO` | Угарный газ |  |
| 41–42 | `isFireAlarm` | Гранит. Пожар |  |
| 43–44 | `isSecurityAlarm` | Гранит. Тревога |  |
| 45–46 | `networkPumpsMode` | Режим насосов |  |
| 47–48 | `isPumpStopButtonPressed` | Кнопка останова насосов |  |
| 49–50 | `pressOutNet` | Давление подачи | бар |

Running and alarm contacts use 0/1 encoding. The collector stores them as booleans,
with true meaning running, alarm active or button pressed. Their `is...` names match
the existing boiler-room state conventions. Common pump mode remains
0 for manual and 1 for automatic. PLC outdoor temperature is `tempOutAir`; weather
provider temperature is `weather.temp`.

The boolean-property rename is prepared locally. Deploy the collector and matching
schema, then apply `database/migrations/2026-12-21-rename-chatter-state-properties.sql`
to rename earlier history. The migration preserves values and is safe to repeat.


## Mnemoschema prepared 21 December 2026

The new SVG follows the supplied old-system picture: three BOSCH boilers, three
boiler circulation pumps, three parallel network pumps,
the three-way mixing valve, the diesel reservoir, two source-water pumps,
water treatment and two makeup pumps. The measured supply is `OutNet`; return
is `InNet`. Pipelines are black except orange gas; red/blue/cyan are limited to
end connectors. The old circular direction arrows are omitted; heat-meter flow,
pressure and temperature readings use matching rectangular instruments.

Only confirmed controller channels are bound. Each network pump opens its working
contact, alarm contact, runtime hours and runtime minutes in that order. Alarm
contacts use true = active; the connection tile uses false = unavailable.
The header shows outdoor PLC temperature, the common pump mode and the pump-stop
button. Its three cards share `y=40`, a 30-unit height, 8-unit gaps and a 10-unit
right inset, following the accepted ART City card-row arrangement. The outdoor
card is 112 units wide; the two longer pump cards are 180 units wide. The information
icon starts with `isConnected`, then `timestamp`. PLC `tempOutAir` remains separate
from cached `weather.temp`; the old outdoor wall/sensor assembly is removed.
The diesel tank uses `levelDt1` as a percentage,
clamped to 0–100; missing level empties the graphical fill. Its popover includes
the level and sample timestamp, and its numeric reading is a separate instrument.

Boilers, boiler/source-water/makeup pumps and the mixing valve remain static:
the current collector has no operation, alarm, position or boiler-temperature
channels for them. The Vzljot-42 measurement section retains the old picture's
flow/pressure/temperature order, with blank readings and no invented device
bindings. Both rows use three 55 × 12 instrument frames, 5-unit gaps, centred
readings and vertical stems to their respective pipes. Flow units remain `т/ч`.
Its 185-unit frame fits these instruments. Integration requires the
actual heat-meter registration and channels.
No boiler flames or equipment controls are inferred from the common PLC readings.

The boilers use Spring-2's body/burner geometry: the K1–K3 labels sit 4 units above
and left-aligned to the 65 × 70 frames. Grey 40 × 30 burners have 1-unit black
outlines and offsets `(12.5, 37.1)` from their boiler frames. Gas and diesel branches
enter the left frame edge, respectively 20 units below the top and 20 units above
the bottom. BOSCH remains an internal manufacturer label. The three symbols
previously drawn as fuel pumps are removed: these pumps do not exist on this site.
Their fuel branch pipes remain connected without pump symbols.

The emergency column follows ART City's current frame, two-line heading, 12.5-unit
side padding, 43-unit tiles and 5-unit row gaps. The five tile origins are
`(22.5, 120/168/216/264/312)`; the 325-unit frame reserves a sixth row without a
placeholder tile. The gas inlet feeds from below the panel; outdoor temperature
is in the top panel, leaving the emergency column clear.

The existing `networkPumpsMode` enum moved into `$defs.NetworkPumpsMode` so the
application shows Ручной / Автоматический in the diagram and property popovers.
Its values 0 / 1 / null and their meanings are unchanged; no history migration is
needed for this schema-only presentation correction.

Native layout coordinates (SVG user units):

| Assembly | Position / size |
|---|---|
| Canvas | `0 0 940 645`; header `(10, 8)`, `920 × 70` |
| Boilers K1–K3 | `(160, 132.5/222.5/312.5)`, bodies `65 × 70`, burners `40 × 30`; pitch 90, clear gap 20 |
| Boiler pumps НК1–НК3 | Centres `(295, 167.5/257.5/347.5)`; equal 9-unit pipe stubs |
| Boiler outlet pairs | Right edge `x=225`; supply `y=145/235/325`, return `y=190/280/370`; separation 45, equal 12.5-unit top/bottom insets |
| Network pumps НС1–НС3 | Centres `(515, 145/190/235)` |
| Source-water pumps НВ1–НВ2 | Centres `(190, 570/605)` |
| Makeup pumps НП1–НП2 | Centres `(485, 570/605)` |
| Diesel tank | `(800, 395)`, `32 × 80`; level instrument `(788.5, 374)`, `55 × 12` |
| Heat-meter device panel | `(570, 86)`, `185 × 134`; solid 0.5-unit grey outline, 10-unit radius |
| Device information icon / caption | Icon `(736.8, 91)`, `13.2 × 13.2`; caption baseline `(662.5, 215)` |
| Siemens readings | No enclosing frame; caption baseline `(840, 215)` |
| Measurement pipe axes | Supply `y=145`; return `y=195`; separation 50 |
| Main return cross-pipe | `x=395–590`, `y=295`; 23 units below the network-pump caption baseline; left boiler header continues to `y=370` |
| Heat-meter instrument rows | Frame origins `x=575/635/695`, `y=110/160`; `55 × 12`, centres `602.5/662.5/722.5` |
| Emergency panel | `(10, 86)`, `68 × 325`; five `43 × 43` tiles in one column |
| Header cards | Outdoor `(432, 40)`, `112 × 30`; pump mode `(552, 40)`, stop button `(740, 40)`, both `180 × 30` |
| Gas inlet | Connector `(20, 483)`; header `x=94.5`, 16.5 units right of the panel |
| Diesel header | `x=110`, from `y=182.5` to `y=515`, connected to the reservoir |
| Boiler fuel ports | Left edge `x=160`; gas `y=152.5/242.5/332.5`, diesel `y=182.5/272.5/362.5`; equal 20-unit top/bottom insets |

All 24 junction dots are tees with three connected pipe directions. The five
unconnected crossings use 10-unit curved bridges centred at `(365, 190)`,
`(365, 280)`, `(110, 242.5)`, `(110, 332.5)` and `(525, 515)`.
The weather widget uses the standard fixed station and seven-property popover:
hitbox `(19, 44)`, artwork `(21, 45)`, temperature `(51, 54)`, description
`(51, 57)` with a 65-unit width and a 68-unit readout clip.

The mnemoschema and its matching schema/manifest are local and undeployed.

Verification of the original layout passed for XML/native geometry, all 34 state paths and all 24 tee dots,
plus seven focused desktop/phone browser scenario groups. The earlier live preview used the API's
existing stored state; the comparable preview and alarm cases used explicit
browser-only fixtures. Prior level-limit, earlier-history and long-weather checks
remain recorded in the initial browser report.
Phone popovers support wrapped labels, touch scrolling and closing. The viewing
session was signed out. The flow-instrument/header revision was checked separately
with fully intercepted fixture API/session responses because the tunnel was unavailable:
desktop and 390px phone card layout, reading/frame popovers, hover restoration,
mode/stop state styling, zero/omitted values and weather/pump popovers pass. Null
numeric temperatures retain the application's existing zero formatting.
All 34 bound paths, process pipes, weather, tank and alarms are preserved.
See the [diagram report](../../../.reports/2026-12-21-chatter-mnemoschema/README.md)
for screenshots and checks.


## Device-panel refinement · 22 December 2026

The measurement-section supply/return separation is reduced from 170 to **50**
units. The return pipe, its connector and all five associated instruments move
up together by 120 units; the return drop still joins the same boiler header.
The upper row and the remaining process layout are unchanged.

The Vzljot-42 section now follows Spring-2's separate-device style: a solid
rounded transparent frame, bottom-centred device name and top-right information
icon. The frame and icon follow `devicePanel` in the shared component profile.
The meter has no confirmed device registration/channels yet, so the information
icon is standard blue (#0072C6) at full opacity and remains unbound, with no
controller metadata substituted for meter state. Actual integration will bind its own `isConnected`, `timestamp` and useful
meter totals, and add its real `data-device` code for selection highlighting.

The Siemens outline is removed; its four bound reading instruments and caption
remain. This is the owning boiler-room controller, rather than a separate meter
panel. All existing state paths, expressions and property ordering are preserved.
Desktop/390px-phone geometry, popovers, hover restoration and icon clearance pass.
The viewing session was signed out; changes remain local and undeployed. See the
[device-panel report](../../../.reports/2026-12-22-chatter-device-panels/README.md)
for comparable screenshots and the source/browser checks.


## Boiler fuel inlets · 22 December 2026

Diesel now enters each boiler from the left, alongside gas. The gas entry is
20 units below the top and the diesel entry 20 units above the bottom; both end
at the boiler frame edge. The former diesel bottom-entry drops are removed.
The two gas crossing bridges and four header tee dots move with their branches.
The diesel reservoir connection, equipment, readings and state bindings remain.

Native/XML checks and five desktop/390px-phone browser groups pass, including
port geometry/colours, existing pump hover/popovers and phone taps. Comparison
screenshots use explicit browser-only fixtures; the current stored API state
also rendered successfully. The viewing session is signed out and the temporary
preview is stopped. See the [fuel-inlet report](../../../.reports/2026-12-22-chatter-fuel-inlets/README.md).


## Boiler outlet symmetry and spacing · 22 December 2026

Following ART City's 90-unit boiler pitch and 45-unit outlet separation, the clear
body gaps are reduced from 35 to **20 units**, while supply/return separation
increases from 35 to **45 units**. Each outlet is **12.5 units** from its nearest
boiler edge. The 27-unit circulation pumps stay centred with **9-unit stubs**
above and below. Pump captions keep their clearance above the supply pipes.

The first boiler is centred between the existing supply axis `y=145` and its new
return axis `y=190`, keeping a straight supply connection to the valve/network
manifold. The other rows follow at 90-unit intervals. Gas/diesel branches move
with each boiler and retain their equal 20-unit outer insets. Connected tees and
crossing bridges follow the new pipes. Header, measurement section, network
pumps, reservoir and remaining process layout retain their positions and bindings.
These spacing choices are local to Chatter.

See the [outlet-layout report](../../../.reports/2026-12-22-chatter-boiler-outlets/README.md)
for source checks and desktop/phone evidence.


## Raised return pipeline · 22 December 2026

The horizontal return connection below «Сетевые насосы» moves from `y=435` to
`y=295`, leaving 23 units below the label baseline. The right return drop and
mixing-valve return shorten to this level; the makeup connection extends upward
to meet it. The left header continues down to the lowest boiler return at
`(395,370)`. Its former tee dot moves up to `(395,295)`; the lowest connection is
now a two-segment elbow. The other moved tees are `(425,295)` and `(525,295)`.
All 24 dots remain actual tees. Boiler spacing, fuel entries and other equipment
positions and bindings retain their accepted geometry.

See the [return-pipeline report](../../../.reports/2026-12-22-chatter-return-header/README.md)
for the updated preview and source/browser checks.
