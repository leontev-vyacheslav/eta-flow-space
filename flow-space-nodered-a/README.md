# Node-RED instance A

This directory is `/data` for `eta-flow-space-nodered-a` (editor port 1895).
The exported tabs cover Tsarevo-1/2, Spring-1/2, Statum, Amirkhana-99, ART City and Chatter. Shared settings,
readers and helpers in this directory are also mounted by instances B and C.

## Device enablement

The shared `storeDeviceStateToCacheAsync` helper skips Redis state writes when cached
device metadata has `isEnabled: false`. The API refreshes this database flag every
five minutes. Disabled registrations stay in the metadata cache, preserving legacy
flow indexes; older metadata without the flag keeps the previous enabled behavior.
Polling and shared weather schedules continue running. See the
[database instructions](../database/README.md#enable-or-disable-a-device) for migration,
deployment order and the reversible database switch. No Node-RED flow edits are required.

## Shared weather state mapping

All 12 weather-enabled controller collectors in A and B use
`getWeatherStateFromCacheAsync(global, deviceCode, flowUid, node)` from
`global.get('helpers')`. It reads the existing location cache and uses the pure
`mapWeatherToState` mapper to return the optional device-state `weather` object.
The lower-level `getWeatherFromCacheAsync` still returns the complete provider response.
All three functions are exported by `src/helpers/get-weather-from-cache.js`.

```js
const weather = await getWeatherStateFromCacheAsync(global, DEVICE_CODE, flowUid, node);
if (weather) {
    deviceState.weather = weather;
}
await storeDeviceStateToCacheAsync(global, DEVICE_CODE, deviceState, flowUid);
```

The mapper preserves valid zeros, nullable optional numbers, first-condition
description/icon and optional wind/gust. Missing or invalid cache entries return
`undefined`; cache errors emit a generic warning and still allow state storage.
Each collector keeps its PLC mappings and independent weather schedule.
The helper refactor is prepared locally and has not been deployed.

## Chatter (ЖК Беседа)

Tab `chatter-boiler-room` (`4b2fb9f98ef84f13`) serves device 37 on database flow 15.
A stock `modbus-read` starts after 5 seconds and polls every **30 seconds** on the
private `chatter-boiler-room-modbus` client. The connection is Modbus TCP at
`46.191.227.116:502`, unit 1, FC03. Each cycle reads **1–12**, then **13–36**, then
**37–50**. These blocks correspond to float starting-byte offsets 0–20, 24–68 and
72–96 in the original response.

Each `data-convert` checks its complete block before triggering the next getter.
The downstream getters preserve message properties. `join-data` groups all 25 PNU
fields by the polling message ID. Incomplete groups expire after 20 seconds and are
discarded by the collector. A complete cycle stores the PLC state and cached weather
in `deviceState:37`.

The shared Weather instance runs independently every 600 seconds with its output
disconnected, following Spring-2. The collector reads available weather after each
complete PLC cycle. The state TTL is 600 seconds, weather TTL 1800 seconds and
PostgreSQL history interval 10 minutes.

The 20 December 2026 production deployment and the schema were verified through both
watcher accounts. The previous timestamp/weather-only history remains valid. Runtime
hours and minutes are collected as separate channels. The old polling service on
machine 249 is disabled. See the [site mapping](../flow-space-statics/devices/chatter-boiler-room/README.md)
for the field/register table. Site diagram and emergency-rule registration remain pending.

## ART City weather and timestamp collector — 16 December 2026

Tab `art-city-boiler-room` has ID **`1a5b55e16eff1d30`**, matching database flow 14
and device 36. It uses the registered building-420 location (location 16).

- `collector timer (60 s)` (`842225d28b23a2b2`) starts after 5 seconds and repeats
  every **60 seconds**. It triggers `collect-device-state` (`00862dcc80bef58c`).
- The collector stores **`timestamp: Date.now()`** plus optional cached weather,
  explicitly mapped using the same weather contract as the other boiler rooms.
  Missing/failed weather reads still permit timestamp storage. The awaited storage
  call uses `DEVICE_CODE='art-city-boiler-room'` and the owning tab UID; unknown
  devices or the wrong tab fail instead of writing to another device.
- `art-city-weather` (`5c813e779e46c7e2`) reuses the unchanged shared `Weather`
  subflow, with **INTERVAL=600** and **DEVICE_CODE=art-city-boiler-room**. Its timer
  starts after 30 seconds; location-cache TTL is **1800 seconds**. A successful cache
  write also triggers the collector so new weather enters the state immediately.
- The state cache is `deviceState:36`, with the registered **600-second TTL**.
  `msg.deviceState` feeds an initially inactive debug node (`a5e274f5bff6859a`).
- The minimal `data-schema.json` describes only timestamp, optional cached weather
  and API-supplied `isConnected`. No PLC fields are fabricated. The timestamp and
  connection indicator describe collector availability, not a PLC link test.

The database UID migration must precede deployment; wait for `device:36` to contain
the new UID after the ordinary five-minute metadata sync. The tab was added through
the running A Admin API with revision checking and deployment type `flows`, preserving
all 202 existing nodes and the shared subflows. No container restart is required.
The schema and its manifest hash accompany this deployment. The controller reader,
equipment mappings, alarm monitoring and equipment bindings remain separate work.

Offline verification covers **16** collector/weather cases and **11** disposable
PostgreSQL UID-migration cases. See the [flow report](../.reports/2026-12-16-art-city-flow/README.md)
for the formatted collector source, importable tab, deployment and live verification.
Live cache/API checks confirm weather and recurring timestamps; the ordinary state
dispatcher has saved the first timestamp-only sample. The viewing session was signed
out. Diagram weather/date bindings are now connected; controller alarms and
equipment bindings remain pending.

## Spring boiler-room weather

Spring-1 and Spring-2 each have one independent `Weather` instance, named `spring1-weather`
and `spring2-weather`. The shared definition and internal node IDs/configuration match B exactly.
The shared default is `INTERVAL=1800`; the current Spring-1/2 instances override it to **600 seconds**
in `flows.json`, with their corresponding controller `DEVICE_CODE`.
The timer starts after 30 seconds and then repeats at the configured interval.

The subflow reads the controller's registered coordinates from the device cache and the existing
`OPENWEATHER_API_KEY` from the inherited container environment. Compose loads this key from the
ignored `.env-flows` file; `.env.example` documents it. No API key is stored in exported flows.
Missing coordinates, device/tab mismatches or missing credentials skip the request.

The full metric provider response is stored at `weather:location:<objectLocationId>` with timestamps
and a TTL of three intervals (1800 seconds for the current overrides, 5400 at the default). Request failures leave previous entries and
their expiry untouched. On each complete PLC poll, the controller collector optionally copies
temperature (°C), sea-level pressure (hPa), humidity (%), available wind speed/gusts (m/s), wind
direction (degrees from), and first-condition description/icon strings into `deviceState.weather`.
Missing weather is omitted; read errors warn while allowing PLC storage. PLC measurements retain
their original meanings. Linked heat, gas and electricity meter collectors are unchanged.

The diagrams retain the station artwork and show 8 px temperature first, with a description that
wraps across up to two lines below it. Missing values remain blank; longer descriptions use an
ellipsis and remain available in full in the popover.
Weather remains owned by the controller when a linked meter is selected. See each site's README
and the [verification report](../.reports/2026-11-20-spring-weather/README.md).

## Tsarevo-2 weather — prepared 24 November 2026

`tsarevo2-weather` reuses the same shared Weather subflow on tab `30c8a42fdf53c9ea`, with
`DEVICE_CODE=tsarevo2-boiler-room` and `INTERVAL=600`, matching the current Spring-2 instance.
The existing collector `6ff8a8318c452aee` optionally enriches its state from that location cache.
All PLC mappings, current timestamps, reader/converter wiring and existing weather instances remain
unchanged. Missing cache and lookup failures preserve PLC storage. The schema adds only optional
weather definitions; existing history remains valid.

These changes are local and undeployed. The live controller state has no weather object yet.
Offline fixtures validate state preservation, optional weather, request ownership and missing-key/
coordinate handling without provider requests or Redis writes. The diagram uses the shared station
and its property popovers. See the
[Tsarevo-2 report](../.reports/2026-11-24-tsarevo2-weather-pressure/README.md).

The existing cache-reader test suite has eight baseline failures because its older instance
assertions still expect `INTERVAL=1800`; the saved A/B flow instances already use `600`. No existing
polling interval was changed for Tsarevo-2. The focused Tsarevo-2 mapping checks pass.

## Tsarevo-2 pump alarms — prepared 24 December 2026

Collector `6ff8a8318c452aee` on tab `30c8a42fdf53c9ea` now assigns `alarmNP_1` to
`networkPumps[0].alarm` (НС1) and `alarmNP_2` to `networkPumps[1].alarm` (НС2).
The two alarm fields previously had reversed sources while status and drive fields
followed pump number. Only those two assignments change; readers, conversions,
wiring, other state fields and cached weather are preserved.

Deploy this collector before applying
[`2026-12-24-fix-tsarevo2-pump-emergencies.sql`](../database/migrations/2026-12-24-fix-tsarevo2-pump-emergencies.sql).
That migration extends reason 13 to cover НС1's named alarm codes independently of
status, and adds reasons 34/35 for the two makeup pumps. Existing stored device and
emergency history keeps its original associations; no historical rows are rewritten.
Preserve newer server/editor changes when deploying this function.

Both changes are prepared locally and have **not been deployed/applied**.
See the [captured-state, evaluator and disposable PostgreSQL checks](../.reports/2026-12-24-tsarevo2-pump-fix/README.md).

## Statum weather — prepared 25 November 2026

`statum-weather` (`737e52d73da1bd97`) reuses the same Weather subflow on tab
`7ada8f3f5d804ee5`, with `DEVICE_CODE=statum-boiler-room` and `INTERVAL=600` seconds.
It sits at editor coordinates **(230,760)**, separately from PLC polling, and uses the existing
registered-location lookup and inherited provider credential. The cache TTL is **1800 seconds**.
No shared subflow, existing node interval or reader/converter wiring changes.

Statum's collector `cfb112985e31021b` now copies the same optional cached-weather fields as
Tsarevo-2 before its awaited state-storage call. Missing weather or lookup errors still allow
the unchanged PLC state to be stored. The optional display schema and diagram were already
prepared in the preceding Statum change; no additional static-asset update is needed.

All 13 focused offline mapping/request/timer/TTL checks pass. The cache-writer suite passes
all seven checks; the cache-reader suite retains the same eight pre-existing interval-assertion
failures (11 passes), reproduced before and after this change. No provider request, production
cache write, flow deployment or restart was performed. See the
[verification and decoded function diff](../.reports/2026-11-25-statum-weather/README.md).

## Verification and deployment

From the repository root:

```bash
node flow-space-nodered-a/src/helpers/get-weather-from-cache.test.js
node flow-space-nodered-a/src/helpers/store-weather-to-cache.test.js
python3 flow-space-nodered-a/flows-diff.py HEAD flow-space-nodered-a/flows.json
python3 flow-space-nodered-a/flows-diff.py HEAD flow-space-nodered-b/flows.json
```

Deploy the affected site schemas/SVGs and static manifest, then synchronize/import the modified A flows
after preserving newer server/editor changes. For the shared weather-state refactor,
synchronize the helper, its index export and the updated A/B flows together.
Helpers are required by `settings.js` at startup, so an ordinary editor flow deployment
does not load a new helper. Each affected instance must load `getWeatherStateFromCacheAsync`
before its updated collectors run; synchronizing the files and restarting that instance
loads its flows and helpers together. Restarts briefly interrupt polling; no restart
or deployment is performed by source editing.

Environment changes require container recreation; an ordinary flow deployment does not reload
the container environment. Existing credentials need no change. Reload the editor after a disk-based
deployment so stale editor state cannot overwrite the exported file.
