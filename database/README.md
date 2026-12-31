# Database schema

`schema.sql` is the schema of the production database (`eta_flow_space_database`): tables, sequences, constraints,
indexes, the `cleanup()` retention procedure and the `pg_stat_statements` extension. No data. It is the reference;
the web API's Sequelize models only describe it and no longer create tables (`synchronize` is off).

**Fresh install:** `docker-compose.yaml` mounts `schema.sql` into the database container's
`/docker-entrypoint-initdb.d/`, so Postgres applies it when it starts with an empty data folder
(`./flow-space-data`). An existing database is never touched by it.

## Local development

For a lightweight, human-readable backup with only the latest device and emergency
state per device, run `bash .tools/database-backup/lightweight-backup.sh` through
the existing developer tunnel. It saves a timestamped SQL file in the Git-ignored
`flow-space-backups/` directory and verifies it in disposable PostgreSQL before
publishing. See [the backup tool](../.tools/database-backup/README.md) for settings,
verification and restore usage.

For an isolated local PostgreSQL deployment, run
`bash .tools/local-development/local-development.sh up`. It uses port **55432**, a separate Docker
volume, and this reference schema with synthetic demo users and measurements.
The same helper starts a separate local Redis on port **56379**. See
[the local development helper](../.tools/local-development/README.md) for connection values,
stop/start commands, and limitations.

## Changing the schema

1. Write the change as a new file `migrations/YYYY-MM-DD-what-it-does.sql`. Files are applied once, by hand, in
   name order; there is no tracking table.
2. Apply it on the server:
   ```bash
   docker exec -i eta-flow-space-database psql -v ON_ERROR_STOP=1 -U postgres -d eta_flow_space_database < database/migrations/YYYY-MM-DD-what-it-does.sql
   ```
3. Refresh `schema.sql` from the database and commit it together with the migration:
   ```bash
   docker exec eta-flow-space-database pg_dump -U postgres -d eta_flow_space_database --schema-only --no-owner --no-privileges \
     | grep -v '^\\\(un\)\?restrict ' > database/schema.sql
   ```
   (The `\restrict` lines carry a random key that changes on every dump.)
4. If a model in `flow-space-web-api/src/database/models` is affected, update it in the same commit.

## Enable or disable a device

The prepared `2026-12-29-add-device-enabled.sql` migration adds `device."isEnabled"`.
Existing and newly registered devices default to `true`. Apply the migration before
deploying the API and reporting service, then deploy the shared Node-RED helper used by instances A/B/C.
The migration has been verified only against disposable PostgreSQL; it has **not
been applied to production**. The reference schema includes the column for fresh installs.

Manage the flag directly in the database, using the device's unique code:

```sql
UPDATE public.device
SET "isEnabled" = false, "updatedAt" = now()
WHERE code = 'your-device-code';
```

Set it to `true` to resume monitoring. Disabled devices receive no new PostgreSQL
device-state history, skip alarm processing, and disappear from API device/flow
lists, map data, linked-device state/report menus and alarm lists. Device-specific
API routes and accounting reports reject access while disabled; PDF emergency
summaries also exclude disabled devices. Existing history, diagram selectors,
access links and settings are retained for re-enabling.

The API reads the flag from PostgreSQL for history dispatch and route access.
Node-RED skips Redis state writes once the five-minute device-metadata sync has
propagated the flag. Disabled devices stay in that metadata cache so legacy flow
indexes do not shift. Existing Redis state expires under its normal TTL. UI metadata
responses are cached for up to five minutes; reload the UI after this interval.
A saved startup link to a disabled device falls back to the first enabled device.
All-disabled accounts keep the existing empty state.

This setting controls monitoring and storage. Hardware polling schedules and
shared weather collection continue running.

## Applied migrations

| File | Applied on production |
|---|---|
| `2026-10-05-drop-sequelize-meta.sql` | 2026-10-05 |
| `2026-10-06-add-device-order.sql` | yes (verified 2026-10-07) |
| `2026-10-06-add-tsarevo1-boiler-room.sql` | yes (verified 2026-10-07) |
| `2026-10-06-rename-tsarevo-to-tsarevo2.sql` | yes (verified 2026-10-07) |
| `2026-10-07-drop-unused-emergency-state-indexes.sql` | yes (verified 2026-10-07) |
| `2026-10-07-unique-user-device-link.sql` | yes (verified 2026-10-07) |
| `2026-10-08-add-spring2-vkt.sql` | yes (verified 2026-10-08) |
| `2026-10-08-add-tsarevo1-km5.sql` | yes (verified 2026-10-08) |
| `2026-10-08-link-tsarevo1-users.sql` | yes (verified 2026-10-09) |
| `2026-10-09-add-device-type.sql` | yes (verified 2026-10-09) |
| `2026-10-09-emergency-rules-device-code.sql` | yes (verified 2026-10-09) |
| `2026-10-09-remove-is-connected-from-meter-states.sql` | yes (verified 2026-10-11, incl. the second run) |
| `2026-10-09-add-tsarevo1-tv7.sql` | yes (verified 2026-10-10) |
| `2026-10-10-fix-mercury230-current-scale.sql` | yes (verified 2026-10-11, incl. the second run) |
| `2026-10-10-null-vzljot026-zero-pressures.sql` | yes (verified 2026-10-11) |
| `2026-10-11-irvis-state-names-and-flags.sql` | yes (verified 2026-10-11) |
| `2026-10-11-device-code-unique.sql` | yes (verified 2026-10-11) |
| `2026-10-11-uniform-device-codes.sql` | yes (verified 2026-10-11) |
| `2026-10-11-rename-spring2-vkt-to-vkt7.sql` | yes (verified 2026-10-11) |
| `2026-10-11-spring1-and-flow-codes.sql` | yes (verified 2026-10-11) |
| `2026-10-11-spring1-display-names.sql` | yes (verified 2026-10-11) |
| `2026-10-12-user-settings-map-objects-off.sql` | yes (verified 2026-10-12) |
| `2026-10-12-link-tsarevo1-tv7-users.sql` | yes (verified 2026-10-12) |
| `2026-10-13-user-settings-all-devices.sql` | not needed any more: on 2026-10-13 no stored settings had the old key |
| `2026-10-15-replace-tsarevo1-km5-418200-with-413498.sql` | yes (verified 2026-10-15) |
| `2026-10-15-delete-tsarevo1-km5-418200-history.sql` | yes (verified 2026-10-15) |
| `2026-10-15-add-tsarevo1-mercury230.sql` | yes (verified 2026-10-15) |
| `2026-10-15-add-tsarevo1-vkt7.sql` | yes (verified 2026-10-15) |
| `2026-10-15-tsarevo1-vkt7-gas-per-boiler.sql` | yes (verified 2026-10-15) |
| `2026-10-16-remove-tsarevo1-tv7.sql` | yes (verified 2026-10-16) |
| `2026-10-22-spring2-boiler-alarm-emergency.sql` | yes (verified 2026-10-22) |
| `2026-10-22-spring2-pump-sensor-relay-emergencies.sql` | yes (all 11 reasons verified by a read-only query on 2026-11-18; application date unknown) |
| `2026-10-27-add-gagarin-boiler-room.sql` | not yet |
| `2026-11-07-add-object-location-locality.sql` | yes (applied and verified 2026-11-07) |
| `2026-11-07-normalize-locality-abbreviations.sql` | yes (applied and verified 2026-11-07, including a second run) |
| `2026-11-08-add-kama-river-mouth-watcher.sql` | not yet |
| `2026-11-08-remove-boiler-is-working.sql` | not yet |
| `2026-11-09-link-latest-boiler-rooms-to-boiler-watcher.sql` | yes (applied and verified 2026-11-09) |
| `2026-11-11-add-muslum-boiler-rooms.sql` | yes (applied and verified 2026-11-11) |
| `2026-11-11-add-muslum-emergencies.sql` | yes (applied and verified 2026-11-11) |
| `2026-11-11-link-muslum-boiler-room-users.sql` | yes (applied and verified 2026-11-11; sign-in and device access checked) |
| `2026-11-13-update-muslum-watcher-access.sql` | yes (applied and verified 2026-11-13; 10-character password reset, both watcher accounts linked to Muslum-7/9, sign-in and device access checked) |
| `2026-11-13-reset-boiler-watcher-password.sql` | yes (applied and verified 2026-11-13; 10-character password reset, sign-in and all 21 existing device links checked) |
| `2026-11-13-add-muslum-emergency-rules.sql` | not yet; 43 reasons for Muslum-7 and 41 for Muslum-9, validated with the API evaluator and isolated PostgreSQL 17 |
| `2026-11-16-add-nurlat-5-boiler-room.sql` | yes (applied and verified 2026-11-16; device 35, flow 13, own mnemoschema and both shared watcher links) |
| `2026-11-16-add-nurlat-5-location.sql` | yes (applied and verified 2026-11-16; location 15, address and supplied coordinates; production API list/detail checked) |
| `2026-11-17-add-nurlat-boiler-watcher.sql` | yes (applied and verified 2026-11-17; user 8, 10-character password, Nurlat-5 access for both watcher accounts; sign-in and access isolation checked) |
| `2026-11-17-add-nurlat-5-emergency-rules.sql` | yes (applied and verified 2026-11-17; emergency 25, 80 reasons covering 93 PLC flags, three-minute history interval; live API and stored emergency history checked; 124 evaluator and 12 isolated PostgreSQL checks passed) |
| `2026-11-18-spring2-sensor-status-emergencies.sql` | not yet; all 22 SensorStatus fields, seven existing rules extended and 15 added; 141 evaluator and 25 isolated PostgreSQL checks passed |
| `2026-11-24-tsarevo2-boiler-control-link-emergency.sql` | yes (exact reason 33 verified by a read-only query on 2026-12-24; application date unknown); combined ЩУК reason when any of four links is exactly false |
| `2026-11-28-constrain-object-location-coordinates.sql` | yes (applied and verified 2026-11-28; both range checks validated, all 13 locations unchanged; 33 disposable PostgreSQL checks passed) |
| `2026-12-04-fix-spring1-sensor-alarm-paths.sql` | yes (applied and verified 2026-12-04; reasons 20–38 now use `state.sensors`; 178 API evaluator and 23 disposable PostgreSQL checks passed) |
| `2026-12-05-add-spring2-vkt7-accounting-report.sql` | not yet; registers the heat accounting sheet for `spring2-vkt7-289452`; 35 report/migration integration checks passed; deploy the reporting endpoint before applying |
| `2026-12-16-add-art-city-boiler-room.sql` | yes (applied and verified 2026-12-16; device 36, flow 14, location 16 from old-system building 420, own diagram and both shared watcher links; 23 isolated PostgreSQL checks and both watchers' API list/detail passed) |
| `2026-12-16-link-art-city-nodered-a-flow.sql` | yes (applied and verified 2026-12-16; flow 14 linked to A tab `1a5b55e16eff1d30`; 11 isolated PostgreSQL checks passed; other registration metadata preserved) |
| `2026-12-18-art-city-display-text-without-quotes.sql` | yes (applied and verified 2026-12-18; quotation marks removed from device 36 and flow 14 names/descriptions; isolated PostgreSQL checks cover preservation, idempotence and conflict rollback) |
| `2026-12-20-add-chatter-boiler-room.sql` | yes (applied and verified 2026-12-20, device 37, flow 15, location 17) |
| `2026-12-21-rename-chatter-state-properties.sql` | not yet; renames the seven Chatter boolean fields in history; deploy the collector and static schema before applying |
| `2026-12-24-fix-tsarevo2-pump-emergencies.sql` | not yet; extends НС1 reason 13 and adds НП1/НП2 reasons 34/35; deploy the corrected collector first; 200 collector/evaluator and 33 disposable PostgreSQL checks passed |
| `2026-12-25-add-statum-emergency-rules.sql` | not yet; extends reasons 13–27 and adds НП1/НП2 32/33 and ЩУК 34; 1,845 evaluator and 72 disposable PostgreSQL checks passed |
| `2026-12-29-add-device-enabled.sql` | not yet; adds the non-null `isEnabled` flag, defaulting to true; deploy the API, reporting service and shared Node-RED helper after applying |
| `2026-12-31-add-verkhny-uslon-boiler-rooms.sql` | reported applied by the user on 2026-12-31; target database and live state not independently verified; both Верхний Услон rooms, locations, diagram selectors and shared watcher links; 24 isolated PostgreSQL checks passed |
| `2026-12-31-link-comfort-nodered-b-flows.sql` | not yet; links Comfort-14/23 to their prepared Node-RED B tab UIDs; apply after registration and before flow deployment; 13 isolated PostgreSQL checks passed |
| `2026-12-31-update-comfort-boiler-room-names.sql` | not yet; updates existing device/flow names to «Котельная Комфорт-14» and «Котельная Комфорт-23»; apply after registration; 13 isolated PostgreSQL checks passed |

The 31 December Верхний Услон migration prepares `comfort-14-boiler-room`
(Комфорт-AMK-1,4-ГД, **55.743111, 48.977720**) and
`comfort-23-boiler-room` (Комфорт-AMK-2,3-ГД, **55.742921, 48.977647**).
Both use locality `с. Верхний Услон`; only the supplied village name is stored
as the address. The nearby positions remain separate locations. Defaults are a
10-minute state TTL/history interval, orders 13/14, own diagram selectors and
access for `admin-boiler-watcher` and `boiler-watcher`. Controller types and flow
UIDs remain unset; emergency registration awaits real telemetry. The migration
is atomic and idempotent, repairs missing links, preserves existing metadata,
and rejects conflicting flow/location/diagram registrations. It also works before
the separate device-enabled migration and preserves existing monitoring flags.
Publish the prepared static assets when applying it; no table or ORM change is
needed. Device-specific details and integration steps are in the
[first room's README](../flow-space-statics/devices/comfort-14-boiler-room/README.md)
and [second room's README](../flow-space-statics/devices/comfort-23-boiler-room/README.md).

Registration reruns intentionally preserve existing names. After registration is
applied, use `2026-12-31-update-comfort-boiler-room-names.sql` to apply the shorter
device and flow display names. This follow-up updates only `name` and `updatedAt`,
preserves timestamps on identical reruns, and rejects missing or conflicting
registrations atomically. Codes, descriptions, coordinates, access, history and
collector bindings remain unchanged. Device/flow API metadata is cached for up
to five minutes; reload the UI after the cache expires.

The separate Comfort UID-link migration associates `comfort-14-boiler-room` with
Node-RED B tab `021b2405a6dd140b` and `comfort-23-boiler-room` with tab
`9f21270bdd564262`. Apply it before deploying the prepared B tabs, then wait for
the normal five-minute device-pool sync and confirm each cached device's UID and
location coordinates. It preserves all existing names, locations, access, history
and settings; identical reruns preserve timestamps. Missing, duplicate, shared or
conflicting flow registrations abort both links atomically. No alarm registration
is added: the starter flows collect timestamp and optional cached weather, and
their availability does not establish a PLC connection. Check B's shared-helper
runtime dependency and follow [its deployment order](../flow-space-nodered-b/README.md#deployment-order).

The 25 December Statum migration extends reasons **13–27** to trigger on equipment
fault status **or** a named numeric alarm code, and adds **32 / 33** for the two
makeup pumps and **34** for communication loss with any of the three ЩУК panels.
It guards missing historical fields, ignores unused network-pump alarm codes and
uses «Авария» for a fault status without a named alarm code, avoiding «Авария … Норма».
The 16 other configured reasons, intervals, metadata, history and dispatcher-owned
reason 100 are preserved. Identical reruns preserve timestamps; conflicting IDs,
rules or registrations abort. The captured registration grows from 31 to 34 reasons.
Statum already supplies the required fields with the correct channel mapping, so no
collector deployment, runtime static asset, schema or ORM change is required.
The migration is prepared locally and has **not been applied** to production. See
the [rule and PostgreSQL verification](../.reports/2026-12-25-statum-emergency-rules/README.md).

The 24 December Tsarevo-2 pump migration changes only emergency registration rules:
reason **13** triggers on network-pump-1 fault status **512** or alarm **8 / 32 / 64**;
new reasons **34 / 35** trigger on the corresponding makeup pump's fault status
**32** or alarm **1 / 2 / 4 / 8 / 64**. These rules guard missing historical fields
and require exact numeric values. Status-only faults use a generic fault description
instead of appending «Норма». Other reasons, metadata, history and dispatcher-owned
reason 100 are preserved. Identical reruns leave timestamps unchanged; conflicting
rules or registrations abort. Deploy Node-RED A's corrected НС1/НС2 alarm assignments
before applying this migration. No schema or ORM model changes are needed.
The change is prepared locally and has **not been applied** to production. See the
[verification report](../.reports/2026-12-24-tsarevo2-pump-fix/README.md).

`chatter-boiler-room` is **Котельная ЖК Беседа**. The ETA24 dump dated 2026-12-04
identifies building **661** on `ул. Мира, Казань, Респ. Татарстан, Россия, 420071`.
District 57 links to city 1, Казань. Location 17 uses locality `г. Казань` and
latitude/longitude **55.85606480, 49.20795523**, rounded from the legacy latitude-first point.

Flow 15 links to Node-RED A tab `4b2fb9f98ef84f13`. The device has list order 12,
a self-referencing diagram selector, a 10-minute state TTL and a 10-minute history interval.
The existing `admin-boiler-watcher` and `boiler-watcher` accounts have access.
Node-RED A polls the Siemens controller every 30 seconds and stores its PLC state with
optional weather. The expanded state schema accepts earlier timestamp/weather-only history.
The history dispatcher retains the 10-minute registration interval. Controller type metadata
and emergency-rule registration remain pending.

The Chatter state-property migration renames pump contacts to `isWorking`/`isAlarm`
and common contacts to `isCH`, `isCO`, `isFireAlarm`, `isSecurityAlarm` and
`isPumpStopButtonPressed`, matching the existing boiler-room naming style.
It targets history by device code, preserves values, nulls, omitted fields, pump
order and row timestamps, and changes nothing on a second run. If both names exist,
the new value takes precedence. Deploy the collector and matching static schema,
then apply the migration so the old collector cannot add more old-name history.
This is a data-only change; the reference SQL schema and ORM models are unchanged.
The migration is prepared locally and has **not been applied** to production.
Offline verification passed 24 collector/schema cases and 16 PostgreSQL 17 history
fixtures, including an unchanged second run and rejection of a missing registration.

The original ART City migration registered `art-city-boiler-room` as `Котельная ЖК "ART CITY"`.
The 18 December display-text migration changes both device/flow names to
`Котельная ЖК ART CITY`, the device description to `Котельная ЖК ART CITY, г. Казань`
and the flow description to `Система мониторинга котельной ЖК ART CITY`.
It preserves identifiers, the Node-RED tab UID, location/address and other metadata;
identical reruns preserve timestamps and unexpected display text aborts the transaction.
Private recovery copies preceded application, and production readback confirms all four
fields. This data-only change requires no service restart or schema/model update.
Device-list/detail and flow-list API responses confirm the text, including ordinary
cached requests after refreshing eight metadata-cache entries containing ART City.
The dedicated viewing session was signed out. See the
[display-text report](../.reports/2026-12-18-art-city-display-text/README.md).
The registration's source is `Business.Building.json`, record **420**, in
`D:\Projects\Eta\ETA24 (2026-12-04#08-55-03).zip.zip`. The old `FullAddress` is retained
verbatim: `Котельная ЖК "ART CITY", Казань, Респ. Татарстан, Россия, 420061`.
The canonical locality is `г. Казань`; coordinates are **55.79492003, 49.18254059**,
rounded from `POINT (55.794920031610594 49.182540591565839)`. The old address editor
writes latitude first, so this source string must not be interpreted as standard
longitude-first WKT.

The device has its own mnemoschema selector, 10-minute state TTL/history interval,
list order 11, and access for `admin-boiler-watcher` and `boiler-watcher`. The initial
registration left the flow UID and controller type NULL. The subsequent UID-link
migration assigns A tab `1a5b55e16eff1d30`, validating the target device/flow and
rejecting an occupied or conflicting tab UID. Identical reruns preserve timestamps.
Controller type remains NULL and emergency monitoring is deferred until controller
telemetry is integrated; timestamp-only collection does not test the PLC link. The
registration transaction preserves metadata on reruns, repairs missing diagram/access links, reuses an exact
matching location and rejects conflicting registrations or locations. It creates no
synthetic states and changes no schema or ORM model.

A private restore-verified backup preceded application. Production readback and
authenticated API list/detail checks for both watchers confirm the registration,
location and diagram selection; both sessions were signed out. The deployed SVG/CSS
already match the workspace. The registration itself enables no telemetry; the later
A flow collects its execution timestamp and optional cached weather, with a matching
minimal state schema. PLC values and equipment bindings remain pending. See the
[registration report](../.reports/2026-12-16-art-city-database/README.md) and
[flow report](../.reports/2026-12-16-art-city-flow/README.md).

The Spring-2 VKT-7 report migration adds «Ведомость учета» for that meter only, using
its device code to resolve the registration and default parameters. It offers the
same current-month, previous-month and all-time choices as the Vzljot report.
Identical reruns preserve IDs and timestamps; missing devices, duplicate reports
and conflicting registrations abort. No schema or ORM change is needed. Deploy
the reporting service's `/api/device/vkt7/accounting-sheets` endpoint before applying
the migration. The existing dashboard menu displays the registered report for the
linked VKT-7 device without a UI change.

The Spring-1 sensor-path migration corrects the four sensor-error rules and 15
pressure/temperature limit rules to read `state.sensors.<flag>`, matching the
controller collector. Missing historical `sensors` objects are guarded, and only
boolean `true` activates a reason. Existing IDs, descriptions, ordering, unrelated
rules and registration metadata are preserved apart from the change timestamp.
Identical reruns change nothing; missing or conflicting managed rules and malformed
or duplicate registrations abort. This is a data-only correction, so no reference
schema, ORM, Node-RED deployment or service restart is needed.
Production readback confirmed exactly 19 expressions changed, with all 38 reason
IDs, descriptions and ordering preserved. A private backup was restored and
verified before application. See the [verification report](../.reports/2026-12-04-spring1-sensor-alarm-fix/README.md).

The coordinate migration adds `object_location_latitude_range_check` for latitude in `[-90, 90]`
and `object_location_longitude_range_check` for longitude in `[-180, 180]`. Existing `NOT NULL`
constraints and eight-decimal precision are preserved. Production preflight found no invalid
coordinates; the before/after row fingerprints matched after application. A private SQL backup
was restored and verified before the change. Disposable PostgreSQL 17.11 checks covered boundaries,
zero, NaN, NULL, invalid inserts/updates, pre-existing invalid rows, transaction rollback and a
fresh schema restore. This migration is applied once; a repeated application fails safely without
changing existing rows or constraints. The ORM now reflects the existing non-nullable columns,
and the weather collector relies on the database for coordinate ranges.

The Tsarevo-2 ЩУК migration appends one combined connection-loss rule to the existing
32-reason registration. It uses `boilerControlLinkStatuses[0..3].isActive === false`, with
guards for missing historical fields, matching the new diagram tile. Existing rules,
the three-minute history interval, registration metadata and other devices are preserved.
Identical reruns change no timestamps; conflicting IDs, duplicate link rules, malformed
lists and missing/duplicate registrations abort. No schema, ORM or collector change is needed.
Production was inspected read-only; the migration is prepared, tested and **not applied**.

The Spring-2 SensorStatus migration covers all boiler outlet/flue temperatures,
diesel levels, boiler-pump current sensors and common temperature/pressure sensors.
Each sensor has one reason for exact numeric status 4, 8, 16 or 32; its dynamic
description names the current alarm, fault, calibration error or overload.
WARNING (2) is excluded for every sensor.
Existing reasons 55–61 retain their IDs and descriptions while gaining the requested alarm/fault
coverage; new reasons use 63–77. The current 43-reason registration would become
58 reasons. Existing numeric limits, unrelated rules, intervals and history remain
unchanged. Persistent sensor faults are deliberately included. Identical reruns
change nothing; conflicting managed IDs, malformed arrays and missing/duplicate
registrations abort. No schema, ORM or application deployment is needed. See the
[migration review and saved-state preview](../.reports/2026-11-18-spring2-sensor-status-emergencies/README.md).

The Nurlat-5 emergency migration creates its missing registration or populates an
existing empty reason list. It covers gas/fire/security, pressure and dry-run
protections, boiler faults/locks, pump start errors and all available sensor faults
and H/L/HH/LL flags. Paired alarm/input flags and each boiler's fault/alarm flags
activate one reason per event; warning and alarm thresholds remain separate.
Connection loss remains the dispatcher's reason 100. Identical reruns preserve all
metadata; conflicting non-empty rules, duplicate registrations and malformed lists
abort. Existing intervals and unrelated registrations are preserved. See the
[verification report](../.reports/2026-11-17-nurlat-5-emergency-rules/README.md).

The Nurlat watcher migration creates `nurlat-boiler-watcher` with operator role 2,
standard initial watcher settings and access only to `nurlat-5-boiler-room` (device 35).
The generated password is 10 characters; only its bcrypt hash (cost 12) is committed.
The readable credential is kept in a private, Git-ignored local file. The existing
`boiler-watcher` already had Nurlat-5 access; its password, settings and other links
were preserved. Reruns restore missing target links without changing credentials.
All 13 isolated PostgreSQL checks passed. Production sign-in, the one-device list,
device details and rejection of unrelated-device access were checked, then signed out.

The Nurlat-5 migration registers `nurlat-5-boiler-room` as `Котельная Нурлат-5`,
linked to Node-RED B tab `93dc403dd0a3e7b1`. It uses the existing boiler-room settings:
10-minute state TTL and history interval, with list order 10. Both `admin-boiler-watcher`
and `boiler-watcher` receive access. The supplied address is РТ, Нурлат,
ул. Ленинградская, 15А, retained in the device description. The registration initially
left the location unset. After the user supplied coordinates, the separate location
migration added locality `г. Нурлат` and position `54.43420093, 50.82059551`
(rounded to the columns' eight decimal places). Controller type remains unset pending
hardware confirmation. Registration reruns preserve existing metadata, restore missing
access/diagram links and reject conflicting identities. The location migration changes
nothing on identical reruns and rejects a different existing location. All 18 isolated
PostgreSQL 17 checks passed; production application was verified against the database
and the configured watcher's API list/detail, followed by sign-out.
The 16 November registration omitted emergency monitoring while telemetry storage
was disabled. Production telemetry was confirmed on 17 November, and the separate
emergency migration above then enabled monitoring. These data migrations require no
schema, ORM, Node-RED deployment or service restart.

The Muslum emergency-rules migration populates only the existing registrations for
`muslum-7-boiler-room` and `muslum-9-boiler-room`. It uses their collected boolean alarm,
warning and sensor-fault flags, following the rules stored for Gagarin, Komarova and Kirov.
It preserves registration IDs and polling intervals. Identical reruns change nothing;
unexpected non-empty rule lists abort the transaction. Connection loss remains the
dispatcher's built-in reason 100. No schema change or application deployment is required.

`object_location.locality` stores the canonical populated locality name, including its type
(for example, `пгт. Камское Устье`). Use the same spelling for locations in the same locality.
NULL means unspecified. Apply the locality migration before deploying the updated API.
