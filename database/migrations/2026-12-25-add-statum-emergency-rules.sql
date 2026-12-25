-- Statum: extend equipment reasons 13-27, add НП1/НП2 (32/33) and combined ЩУК (34).
-- Fault status OR a named numeric alarm code triggers one reason per equipment/channel.
-- Guard historical fields and use a fault description instead of "Норма" for status-only faults.
-- Keep the site's correct collector mapping, other rules, metadata, intervals and history.
-- Exact false among the three ЩУК links means lost communication; missing/null is unknown.
-- Reason 100 stays dispatcher-owned. Accept known legacy/desired rules; reject conflicts.
-- Identical reruns preserve the registration JSON and its timestamps.
BEGIN;
SET LOCAL lock_timeout = '5s';
SET LOCAL statement_timeout = '15s';

DO $migration$
DECLARE
    room_id integer;
    registration_id integer;
    existing_rules jsonb;
    updated_rules jsonb;
    desired_rule jsonb;
    existing_rule jsonb;
    legacy_rule jsonb;
    rule_position bigint;
    legacy_rules constant jsonb := $legacy$[
    {
        "id": 13,
        "expression": "state.networkPumps[0].status === 512",
        "title": "Авария сетевого насоса 1",
        "description": "`Авария сетевого насоса 1. ${(await dss.getEnumDescription(deviceCode, 'NetworkPumpAlarm', state.networkPumps[0].alarm))}`"
    },
    {
        "id": 14,
        "expression": "state.networkPumps[0].statusFc === 8",
        "title": "Авария ЧРП сетевого насоса 1",
        "description": "`Авария ЧРП сетевого насоса 1. ${(await dss.getEnumDescription(deviceCode,'VariableFrequencyDriveAlarm', state.networkPumps[0].alarmFc))}`"
    },
    {
        "id": 15,
        "expression": "state.networkPumps[1].status === 512",
        "title": "Авария сетевого насоса 2",
        "description": "`Авария сетевого насоса 2. ${(await dss.getEnumDescription(deviceCode, 'NetworkPumpAlarm', state.networkPumps[1].alarm))}`"
    },
    {
        "id": 16,
        "expression": "state.networkPumps[1].statusFc === 8",
        "title": "Авария ЧРП сетевого насоса 2",
        "description": "`Авария ЧРП сетевого насоса 2. ${(await dss.getEnumDescription(deviceCode,'VariableFrequencyDriveAlarm', state.networkPumps[1].alarmFc))}`"
    },
    {
        "id": 17,
        "expression": "state.networkPumps[2].status === 512",
        "title": "Авария сетевого насоса 3",
        "description": "`Авария сетевого насоса 3. ${(await dss.getEnumDescription(deviceCode, 'NetworkPumpAlarm', state.networkPumps[2].alarm))}`"
    },
    {
        "id": 18,
        "expression": "state.networkPumps[2].statusFc === 8",
        "title": "Авария ЧРП сетевого насоса 3",
        "description": "`Авария ЧРП сетевого насоса 3. ${(await dss.getEnumDescription(deviceCode,'VariableFrequencyDriveAlarm', state.networkPumps[2].alarmFc))}`"
    },
    {
        "id": 19,
        "expression": "state.networkPumps[3].status === 512",
        "title": "Авария сетевого насоса 4",
        "description": "`Авария сетевого насоса 4. ${(await dss.getEnumDescription(deviceCode, 'NetworkPumpAlarm', state.networkPumps[3].alarm))}`"
    },
    {
        "id": 20,
        "expression": "state.networkPumps[3].statusFc === 8",
        "title": "Авария ЧРП сетевого насоса 4",
        "description": "`Авария ЧРП сетевого насоса 4. ${(await dss.getEnumDescription(deviceCode,'VariableFrequencyDriveAlarm', state.networkPumps[3].alarmFc))}`"
    },
    {
        "id": 21,
        "expression": "state.sourceWaterPumps[0].status === 512",
        "title": "Авария насоса исх. воды 1",
        "description": "`Авария насоса исх. воды 1. ${(await dss.getEnumDescription(deviceCode, 'NetworkPumpAlarm', state.sourceWaterPumps[0].alarm))}`"
    },
    {
        "id": 22,
        "expression": "state.sourceWaterPumps[0].statusFc === 8",
        "title": "Авария ЧРП насоса исх. воды 1",
        "description": "`Авария ЧРП насоса исх. воды 1. ${(await dss.getEnumDescription(deviceCode, 'VariableFrequencyDriveAlarm', state.sourceWaterPumps[0].alarmFc))}`"
    },
    {
        "id": 23,
        "expression": "state.sourceWaterPumps[1].status === 512",
        "title": "Авария насоса исх. воды 2",
        "description": "`Авария насоса исх. воды 2. ${(await dss.getEnumDescription(deviceCode, 'NetworkPumpAlarm', state.sourceWaterPumps[1].alarm))}`"
    },
    {
        "id": 24,
        "expression": "state.sourceWaterPumps[1].statusFc === 8",
        "title": "Авария ЧРП насоса исх. воды 2",
        "description": "`Авария ЧРП насоса исх. воды 2. ${(await dss.getEnumDescription(deviceCode, 'VariableFrequencyDriveAlarm', state.sourceWaterPumps[1].alarmFc))}`"
    },
    {
        "id": 25,
        "expression": "state.boilers[0].status === 6",
        "title": "Авария котла 1",
        "description": "`Авария котла 1. ${(await dss.getEnumDescription(deviceCode, 'BoilerAlarm', state.boilers[0].alarm))}`"
    },
    {
        "id": 26,
        "expression": "state.boilers[1].status === 6",
        "title": "Авария котла 2",
        "description": "`Авария котла 2. ${(await dss.getEnumDescription(deviceCode, 'BoilerAlarm', state.boilers[1].alarm))}`"
    },
    {
        "id": 27,
        "expression": "state.boilers[2].status === 6",
        "title": "Авария котла 3",
        "description": "`Авария котла 3. ${(await dss.getEnumDescription(deviceCode, 'BoilerAlarm', state.boilers[2].alarm))}`"
    }
]$legacy$;
    desired_rules constant jsonb := $rules$[
    {
        "id": 13,
        "title": "Авария сетевого насоса 1",
        "expression": "state.networkPumps && state.networkPumps[0] && (state.networkPumps[0].status === 512 || state.networkPumps[0].alarm === 8 || state.networkPumps[0].alarm === 32 || state.networkPumps[0].alarm === 64)",
        "description": "`Авария сетевого насоса 1. ${state.networkPumps[0].alarm === 8 || state.networkPumps[0].alarm === 32 || state.networkPumps[0].alarm === 64 ? (await dss.getEnumDescription(deviceCode, 'NetworkPumpAlarm', state.networkPumps[0].alarm)) || 'Авария' : 'Авария'}`"
    },
    {
        "id": 14,
        "title": "Авария ЧРП сетевого насоса 1",
        "expression": "state.networkPumps && state.networkPumps[0] && (state.networkPumps[0].statusFc === 8 || state.networkPumps[0].alarmFc === 1 || state.networkPumps[0].alarmFc === 2 || state.networkPumps[0].alarmFc === 4 || state.networkPumps[0].alarmFc === 8 || state.networkPumps[0].alarmFc === 16 || state.networkPumps[0].alarmFc === 32 || state.networkPumps[0].alarmFc === 64 || state.networkPumps[0].alarmFc === 128)",
        "description": "`Авария ЧРП сетевого насоса 1. ${state.networkPumps[0].alarmFc === 1 || state.networkPumps[0].alarmFc === 2 || state.networkPumps[0].alarmFc === 4 || state.networkPumps[0].alarmFc === 8 || state.networkPumps[0].alarmFc === 16 || state.networkPumps[0].alarmFc === 32 || state.networkPumps[0].alarmFc === 64 || state.networkPumps[0].alarmFc === 128 ? (await dss.getEnumDescription(deviceCode, 'VariableFrequencyDriveAlarm', state.networkPumps[0].alarmFc)) || 'Авария' : 'Авария'}`"
    },
    {
        "id": 15,
        "title": "Авария сетевого насоса 2",
        "expression": "state.networkPumps && state.networkPumps[1] && (state.networkPumps[1].status === 512 || state.networkPumps[1].alarm === 8 || state.networkPumps[1].alarm === 32 || state.networkPumps[1].alarm === 64)",
        "description": "`Авария сетевого насоса 2. ${state.networkPumps[1].alarm === 8 || state.networkPumps[1].alarm === 32 || state.networkPumps[1].alarm === 64 ? (await dss.getEnumDescription(deviceCode, 'NetworkPumpAlarm', state.networkPumps[1].alarm)) || 'Авария' : 'Авария'}`"
    },
    {
        "id": 16,
        "title": "Авария ЧРП сетевого насоса 2",
        "expression": "state.networkPumps && state.networkPumps[1] && (state.networkPumps[1].statusFc === 8 || state.networkPumps[1].alarmFc === 1 || state.networkPumps[1].alarmFc === 2 || state.networkPumps[1].alarmFc === 4 || state.networkPumps[1].alarmFc === 8 || state.networkPumps[1].alarmFc === 16 || state.networkPumps[1].alarmFc === 32 || state.networkPumps[1].alarmFc === 64 || state.networkPumps[1].alarmFc === 128)",
        "description": "`Авария ЧРП сетевого насоса 2. ${state.networkPumps[1].alarmFc === 1 || state.networkPumps[1].alarmFc === 2 || state.networkPumps[1].alarmFc === 4 || state.networkPumps[1].alarmFc === 8 || state.networkPumps[1].alarmFc === 16 || state.networkPumps[1].alarmFc === 32 || state.networkPumps[1].alarmFc === 64 || state.networkPumps[1].alarmFc === 128 ? (await dss.getEnumDescription(deviceCode, 'VariableFrequencyDriveAlarm', state.networkPumps[1].alarmFc)) || 'Авария' : 'Авария'}`"
    },
    {
        "id": 17,
        "title": "Авария сетевого насоса 3",
        "expression": "state.networkPumps && state.networkPumps[2] && (state.networkPumps[2].status === 512 || state.networkPumps[2].alarm === 8 || state.networkPumps[2].alarm === 32 || state.networkPumps[2].alarm === 64)",
        "description": "`Авария сетевого насоса 3. ${state.networkPumps[2].alarm === 8 || state.networkPumps[2].alarm === 32 || state.networkPumps[2].alarm === 64 ? (await dss.getEnumDescription(deviceCode, 'NetworkPumpAlarm', state.networkPumps[2].alarm)) || 'Авария' : 'Авария'}`"
    },
    {
        "id": 18,
        "title": "Авария ЧРП сетевого насоса 3",
        "expression": "state.networkPumps && state.networkPumps[2] && (state.networkPumps[2].statusFc === 8 || state.networkPumps[2].alarmFc === 1 || state.networkPumps[2].alarmFc === 2 || state.networkPumps[2].alarmFc === 4 || state.networkPumps[2].alarmFc === 8 || state.networkPumps[2].alarmFc === 16 || state.networkPumps[2].alarmFc === 32 || state.networkPumps[2].alarmFc === 64 || state.networkPumps[2].alarmFc === 128)",
        "description": "`Авария ЧРП сетевого насоса 3. ${state.networkPumps[2].alarmFc === 1 || state.networkPumps[2].alarmFc === 2 || state.networkPumps[2].alarmFc === 4 || state.networkPumps[2].alarmFc === 8 || state.networkPumps[2].alarmFc === 16 || state.networkPumps[2].alarmFc === 32 || state.networkPumps[2].alarmFc === 64 || state.networkPumps[2].alarmFc === 128 ? (await dss.getEnumDescription(deviceCode, 'VariableFrequencyDriveAlarm', state.networkPumps[2].alarmFc)) || 'Авария' : 'Авария'}`"
    },
    {
        "id": 19,
        "title": "Авария сетевого насоса 4",
        "expression": "state.networkPumps && state.networkPumps[3] && (state.networkPumps[3].status === 512 || state.networkPumps[3].alarm === 8 || state.networkPumps[3].alarm === 32 || state.networkPumps[3].alarm === 64)",
        "description": "`Авария сетевого насоса 4. ${state.networkPumps[3].alarm === 8 || state.networkPumps[3].alarm === 32 || state.networkPumps[3].alarm === 64 ? (await dss.getEnumDescription(deviceCode, 'NetworkPumpAlarm', state.networkPumps[3].alarm)) || 'Авария' : 'Авария'}`"
    },
    {
        "id": 20,
        "title": "Авария ЧРП сетевого насоса 4",
        "expression": "state.networkPumps && state.networkPumps[3] && (state.networkPumps[3].statusFc === 8 || state.networkPumps[3].alarmFc === 1 || state.networkPumps[3].alarmFc === 2 || state.networkPumps[3].alarmFc === 4 || state.networkPumps[3].alarmFc === 8 || state.networkPumps[3].alarmFc === 16 || state.networkPumps[3].alarmFc === 32 || state.networkPumps[3].alarmFc === 64 || state.networkPumps[3].alarmFc === 128)",
        "description": "`Авария ЧРП сетевого насоса 4. ${state.networkPumps[3].alarmFc === 1 || state.networkPumps[3].alarmFc === 2 || state.networkPumps[3].alarmFc === 4 || state.networkPumps[3].alarmFc === 8 || state.networkPumps[3].alarmFc === 16 || state.networkPumps[3].alarmFc === 32 || state.networkPumps[3].alarmFc === 64 || state.networkPumps[3].alarmFc === 128 ? (await dss.getEnumDescription(deviceCode, 'VariableFrequencyDriveAlarm', state.networkPumps[3].alarmFc)) || 'Авария' : 'Авария'}`"
    },
    {
        "id": 21,
        "title": "Авария насоса исх. воды 1",
        "expression": "state.sourceWaterPumps && state.sourceWaterPumps[0] && (state.sourceWaterPumps[0].status === 512 || state.sourceWaterPumps[0].alarm === 8 || state.sourceWaterPumps[0].alarm === 32 || state.sourceWaterPumps[0].alarm === 64)",
        "description": "`Авария насоса исх. воды 1. ${state.sourceWaterPumps[0].alarm === 8 || state.sourceWaterPumps[0].alarm === 32 || state.sourceWaterPumps[0].alarm === 64 ? (await dss.getEnumDescription(deviceCode, 'NetworkPumpAlarm', state.sourceWaterPumps[0].alarm)) || 'Авария' : 'Авария'}`"
    },
    {
        "id": 22,
        "title": "Авария ЧРП насоса исх. воды 1",
        "expression": "state.sourceWaterPumps && state.sourceWaterPumps[0] && (state.sourceWaterPumps[0].statusFc === 8 || state.sourceWaterPumps[0].alarmFc === 1 || state.sourceWaterPumps[0].alarmFc === 2 || state.sourceWaterPumps[0].alarmFc === 4 || state.sourceWaterPumps[0].alarmFc === 8 || state.sourceWaterPumps[0].alarmFc === 16 || state.sourceWaterPumps[0].alarmFc === 32 || state.sourceWaterPumps[0].alarmFc === 64 || state.sourceWaterPumps[0].alarmFc === 128)",
        "description": "`Авария ЧРП насоса исх. воды 1. ${state.sourceWaterPumps[0].alarmFc === 1 || state.sourceWaterPumps[0].alarmFc === 2 || state.sourceWaterPumps[0].alarmFc === 4 || state.sourceWaterPumps[0].alarmFc === 8 || state.sourceWaterPumps[0].alarmFc === 16 || state.sourceWaterPumps[0].alarmFc === 32 || state.sourceWaterPumps[0].alarmFc === 64 || state.sourceWaterPumps[0].alarmFc === 128 ? (await dss.getEnumDescription(deviceCode, 'VariableFrequencyDriveAlarm', state.sourceWaterPumps[0].alarmFc)) || 'Авария' : 'Авария'}`"
    },
    {
        "id": 23,
        "title": "Авария насоса исх. воды 2",
        "expression": "state.sourceWaterPumps && state.sourceWaterPumps[1] && (state.sourceWaterPumps[1].status === 512 || state.sourceWaterPumps[1].alarm === 8 || state.sourceWaterPumps[1].alarm === 32 || state.sourceWaterPumps[1].alarm === 64)",
        "description": "`Авария насоса исх. воды 2. ${state.sourceWaterPumps[1].alarm === 8 || state.sourceWaterPumps[1].alarm === 32 || state.sourceWaterPumps[1].alarm === 64 ? (await dss.getEnumDescription(deviceCode, 'NetworkPumpAlarm', state.sourceWaterPumps[1].alarm)) || 'Авария' : 'Авария'}`"
    },
    {
        "id": 24,
        "title": "Авария ЧРП насоса исх. воды 2",
        "expression": "state.sourceWaterPumps && state.sourceWaterPumps[1] && (state.sourceWaterPumps[1].statusFc === 8 || state.sourceWaterPumps[1].alarmFc === 1 || state.sourceWaterPumps[1].alarmFc === 2 || state.sourceWaterPumps[1].alarmFc === 4 || state.sourceWaterPumps[1].alarmFc === 8 || state.sourceWaterPumps[1].alarmFc === 16 || state.sourceWaterPumps[1].alarmFc === 32 || state.sourceWaterPumps[1].alarmFc === 64 || state.sourceWaterPumps[1].alarmFc === 128)",
        "description": "`Авария ЧРП насоса исх. воды 2. ${state.sourceWaterPumps[1].alarmFc === 1 || state.sourceWaterPumps[1].alarmFc === 2 || state.sourceWaterPumps[1].alarmFc === 4 || state.sourceWaterPumps[1].alarmFc === 8 || state.sourceWaterPumps[1].alarmFc === 16 || state.sourceWaterPumps[1].alarmFc === 32 || state.sourceWaterPumps[1].alarmFc === 64 || state.sourceWaterPumps[1].alarmFc === 128 ? (await dss.getEnumDescription(deviceCode, 'VariableFrequencyDriveAlarm', state.sourceWaterPumps[1].alarmFc)) || 'Авария' : 'Авария'}`"
    },
    {
        "id": 25,
        "title": "Авария котла 1",
        "expression": "state.boilers && state.boilers[0] && (state.boilers[0].status === 6 || state.boilers[0].alarm === 1 || state.boilers[0].alarm === 2 || state.boilers[0].alarm === 4 || state.boilers[0].alarm === 8 || state.boilers[0].alarm === 16 || state.boilers[0].alarm === 32 || state.boilers[0].alarm === 64 || state.boilers[0].alarm === 128 || state.boilers[0].alarm === 256 || state.boilers[0].alarm === 512 || state.boilers[0].alarm === 1024 || state.boilers[0].alarm === 2048 || state.boilers[0].alarm === 4096)",
        "description": "`Авария котла 1. ${state.boilers[0].alarm === 1 || state.boilers[0].alarm === 2 || state.boilers[0].alarm === 4 || state.boilers[0].alarm === 8 || state.boilers[0].alarm === 16 || state.boilers[0].alarm === 32 || state.boilers[0].alarm === 64 || state.boilers[0].alarm === 128 || state.boilers[0].alarm === 256 || state.boilers[0].alarm === 512 || state.boilers[0].alarm === 1024 || state.boilers[0].alarm === 2048 || state.boilers[0].alarm === 4096 ? (await dss.getEnumDescription(deviceCode, 'BoilerAlarm', state.boilers[0].alarm)) || 'Авария' : 'Авария'}`"
    },
    {
        "id": 26,
        "title": "Авария котла 2",
        "expression": "state.boilers && state.boilers[1] && (state.boilers[1].status === 6 || state.boilers[1].alarm === 1 || state.boilers[1].alarm === 2 || state.boilers[1].alarm === 4 || state.boilers[1].alarm === 8 || state.boilers[1].alarm === 16 || state.boilers[1].alarm === 32 || state.boilers[1].alarm === 64 || state.boilers[1].alarm === 128 || state.boilers[1].alarm === 256 || state.boilers[1].alarm === 512 || state.boilers[1].alarm === 1024 || state.boilers[1].alarm === 2048 || state.boilers[1].alarm === 4096)",
        "description": "`Авария котла 2. ${state.boilers[1].alarm === 1 || state.boilers[1].alarm === 2 || state.boilers[1].alarm === 4 || state.boilers[1].alarm === 8 || state.boilers[1].alarm === 16 || state.boilers[1].alarm === 32 || state.boilers[1].alarm === 64 || state.boilers[1].alarm === 128 || state.boilers[1].alarm === 256 || state.boilers[1].alarm === 512 || state.boilers[1].alarm === 1024 || state.boilers[1].alarm === 2048 || state.boilers[1].alarm === 4096 ? (await dss.getEnumDescription(deviceCode, 'BoilerAlarm', state.boilers[1].alarm)) || 'Авария' : 'Авария'}`"
    },
    {
        "id": 27,
        "title": "Авария котла 3",
        "expression": "state.boilers && state.boilers[2] && (state.boilers[2].status === 6 || state.boilers[2].alarm === 1 || state.boilers[2].alarm === 2 || state.boilers[2].alarm === 4 || state.boilers[2].alarm === 8 || state.boilers[2].alarm === 16 || state.boilers[2].alarm === 32 || state.boilers[2].alarm === 64 || state.boilers[2].alarm === 128 || state.boilers[2].alarm === 256 || state.boilers[2].alarm === 512 || state.boilers[2].alarm === 1024 || state.boilers[2].alarm === 2048 || state.boilers[2].alarm === 4096)",
        "description": "`Авария котла 3. ${state.boilers[2].alarm === 1 || state.boilers[2].alarm === 2 || state.boilers[2].alarm === 4 || state.boilers[2].alarm === 8 || state.boilers[2].alarm === 16 || state.boilers[2].alarm === 32 || state.boilers[2].alarm === 64 || state.boilers[2].alarm === 128 || state.boilers[2].alarm === 256 || state.boilers[2].alarm === 512 || state.boilers[2].alarm === 1024 || state.boilers[2].alarm === 2048 || state.boilers[2].alarm === 4096 ? (await dss.getEnumDescription(deviceCode, 'BoilerAlarm', state.boilers[2].alarm)) || 'Авария' : 'Авария'}`"
    },
    {
        "id": 32,
        "title": "Авария насоса подпитки 1",
        "expression": "state.supplyPumps && state.supplyPumps[0] && (state.supplyPumps[0].status === 32 || state.supplyPumps[0].alarm === 1 || state.supplyPumps[0].alarm === 2 || state.supplyPumps[0].alarm === 4 || state.supplyPumps[0].alarm === 8 || state.supplyPumps[0].alarm === 64)",
        "description": "`Авария насоса подпитки 1. ${state.supplyPumps[0].alarm === 1 || state.supplyPumps[0].alarm === 2 || state.supplyPumps[0].alarm === 4 || state.supplyPumps[0].alarm === 8 || state.supplyPumps[0].alarm === 64 ? (await dss.getEnumDescription(deviceCode, 'SupplyPumpAlarm', state.supplyPumps[0].alarm)) || 'Авария' : 'Авария'}`"
    },
    {
        "id": 33,
        "title": "Авария насоса подпитки 2",
        "expression": "state.supplyPumps && state.supplyPumps[1] && (state.supplyPumps[1].status === 32 || state.supplyPumps[1].alarm === 1 || state.supplyPumps[1].alarm === 2 || state.supplyPumps[1].alarm === 4 || state.supplyPumps[1].alarm === 8 || state.supplyPumps[1].alarm === 64)",
        "description": "`Авария насоса подпитки 2. ${state.supplyPumps[1].alarm === 1 || state.supplyPumps[1].alarm === 2 || state.supplyPumps[1].alarm === 4 || state.supplyPumps[1].alarm === 8 || state.supplyPumps[1].alarm === 64 ? (await dss.getEnumDescription(deviceCode, 'SupplyPumpAlarm', state.supplyPumps[1].alarm)) || 'Авария' : 'Авария'}`"
    },
    {
        "id": 34,
        "title": "Нет связи с ЩУК",
        "expression": "state.boilerControlLinkStatuses && ((state.boilerControlLinkStatuses[0] && state.boilerControlLinkStatuses[0].isActive === false) || (state.boilerControlLinkStatuses[1] && state.boilerControlLinkStatuses[1].isActive === false) || (state.boilerControlLinkStatuses[2] && state.boilerControlLinkStatuses[2].isActive === false))",
        "description": "Нет связи с одним или несколькими ЩУК котлов 1–3"
    }
]$rules$;
BEGIN
    SELECT id INTO STRICT room_id
    FROM public.device
    WHERE code = 'statum-boiler-room'
    FOR UPDATE;

    PERFORM id FROM public.emergency WHERE "deviceId" = room_id FOR UPDATE;
    IF (SELECT count(*) FROM public.emergency WHERE "deviceId" = room_id) <> 1 THEN
        RAISE EXCEPTION 'Expected exactly one Statum emergency registration';
    END IF;

    SELECT id, reasons::jsonb INTO registration_id, existing_rules
    FROM public.emergency WHERE "deviceId" = room_id;

    IF existing_rules IS NULL OR jsonb_typeof(existing_rules) <> 'array' THEN
        RAISE EXCEPTION 'Expected an array of Statum emergency reasons';
    END IF;
    IF EXISTS (
        SELECT 1 FROM jsonb_array_elements(existing_rules) AS r(reason)
        WHERE jsonb_typeof(reason) <> 'object'
           OR jsonb_typeof(reason->'id') IS DISTINCT FROM 'number'
           OR reason->>'id' !~ '^[0-9]+$'
    ) THEN
        RAISE EXCEPTION 'Malformed Statum emergency reason or ID';
    END IF;
    IF EXISTS (
        SELECT 1 FROM jsonb_array_elements(existing_rules) AS r(reason)
        GROUP BY reason->>'id' HAVING count(*) > 1
    ) THEN
        RAISE EXCEPTION 'Duplicate Statum emergency reason IDs';
    END IF;
    IF EXISTS (
        SELECT 1 FROM jsonb_array_elements(existing_rules) AS r(reason)
        WHERE reason->>'id' NOT IN ('32', '33')
          AND position('supplyPumps' IN reason->>'expression') > 0
    ) THEN
        RAISE EXCEPTION 'A Statum makeup-pump rule exists at another ID; review before applying';
    END IF;
    IF EXISTS (
        SELECT 1 FROM jsonb_array_elements(existing_rules) AS r(reason)
        WHERE reason->>'id' <> '34'
          AND position('boilerControlLinkStatuses' IN reason->>'expression') > 0
    ) THEN
        RAISE EXCEPTION 'A Statum boiler-control link rule exists at another ID; review before applying';
    END IF;

    updated_rules := existing_rules;
    FOR desired_rule IN SELECT value FROM jsonb_array_elements(desired_rules)
    LOOP
        SELECT value INTO legacy_rule FROM jsonb_array_elements(legacy_rules)
        WHERE value->'id' = desired_rule->'id';

        SELECT reason, position INTO existing_rule, rule_position
        FROM jsonb_array_elements(updated_rules) WITH ORDINALITY AS r(reason, position)
        WHERE reason->'id' = desired_rule->'id';

        IF NOT FOUND THEN
            IF legacy_rule IS NOT NULL THEN
                RAISE EXCEPTION 'Missing Statum emergency reason %', desired_rule->>'id';
            END IF;
            updated_rules := updated_rules || jsonb_build_array(desired_rule);
        ELSE
            IF NOT (existing_rule @> desired_rule)
               AND (legacy_rule IS NULL OR NOT (existing_rule @> legacy_rule)) THEN
                RAISE EXCEPTION 'Conflicting Statum emergency reason %', desired_rule->>'id';
            END IF;
            updated_rules := jsonb_set(updated_rules,
                ARRAY[(rule_position - 1)::text], existing_rule || desired_rule);
        END IF;
    END LOOP;

    IF updated_rules IS DISTINCT FROM existing_rules THEN
        UPDATE public.emergency
        SET reasons = updated_rules::json,
            "updatedAt" = now()
        WHERE id = registration_id;
        RAISE NOTICE 'Updated Statum emergency reasons: % -> % total reasons',
            jsonb_array_length(existing_rules), jsonb_array_length(updated_rules);
    END IF;
EXCEPTION
    WHEN NO_DATA_FOUND THEN
        RAISE EXCEPTION 'Expected the registered statum-boiler-room device';
    WHEN TOO_MANY_ROWS THEN
        RAISE EXCEPTION 'Multiple statum-boiler-room devices; review before applying';
END
$migration$;

COMMIT;
