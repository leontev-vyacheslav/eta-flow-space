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
