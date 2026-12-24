-- Царёво-2: report НС1 alarm codes independently of its fault status, and add НП1/НП2.
-- Deploy the collector's corrected НС1/НС2 alarm association before applying this file.
-- Use named alarm codes only; unused network-pump codes do not establish a fault.
-- Keep reason 13, append reasons 34/35 and preserve all other rules and metadata.
-- Missing historical pump fields do not imply faults. Reason 100 stays dispatcher-owned.
-- Existing device/emergency history retains its original channel associations.
-- Conflicts abort; an identical rerun leaves the registration and timestamps unchanged.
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
    rule_position bigint;
    legacy_rule constant jsonb := $legacy${
        "id": 13,
        "title": "Авария сетевого насоса 1",
        "expression": "state.networkPumps[0].status === 512",
        "description": "`Авария сетевого насоса 1. ${(await dss.getEnumDescription(deviceCode, 'NetworkPumpAlarm', state.networkPumps[0].alarm))}`"
    }$legacy$;
    desired_rules constant jsonb := $rules$[
        {
            "id": 13,
            "title": "Авария сетевого насоса 1",
            "expression": "state.networkPumps && state.networkPumps[0] && (state.networkPumps[0].status === 512 || state.networkPumps[0].alarm === 8 || state.networkPumps[0].alarm === 32 || state.networkPumps[0].alarm === 64)",
            "description": "`Авария сетевого насоса 1. ${state.networkPumps[0].alarm > 0 ? (await dss.getEnumDescription(deviceCode, 'NetworkPumpAlarm', state.networkPumps[0].alarm)) || 'Авария' : 'Авария'}`"
        },
        {
            "id": 34,
            "title": "Авария насоса подпитки 1",
            "expression": "state.supplyPumps && state.supplyPumps[0] && (state.supplyPumps[0].status === 32 || state.supplyPumps[0].alarm === 1 || state.supplyPumps[0].alarm === 2 || state.supplyPumps[0].alarm === 4 || state.supplyPumps[0].alarm === 8 || state.supplyPumps[0].alarm === 64)",
            "description": "`Авария насоса подпитки 1. ${state.supplyPumps[0].alarm > 0 ? (await dss.getEnumDescription(deviceCode, 'SupplyPumpAlarm', state.supplyPumps[0].alarm)) || 'Авария' : 'Авария'}`"
        },
        {
            "id": 35,
            "title": "Авария насоса подпитки 2",
            "expression": "state.supplyPumps && state.supplyPumps[1] && (state.supplyPumps[1].status === 32 || state.supplyPumps[1].alarm === 1 || state.supplyPumps[1].alarm === 2 || state.supplyPumps[1].alarm === 4 || state.supplyPumps[1].alarm === 8 || state.supplyPumps[1].alarm === 64)",
            "description": "`Авария насоса подпитки 2. ${state.supplyPumps[1].alarm > 0 ? (await dss.getEnumDescription(deviceCode, 'SupplyPumpAlarm', state.supplyPumps[1].alarm)) || 'Авария' : 'Авария'}`"
        }
    ]$rules$;
BEGIN
    SELECT id INTO STRICT room_id
    FROM public.device
    WHERE code = 'tsarevo2-boiler-room'
    FOR UPDATE;

    PERFORM id FROM public.emergency WHERE "deviceId" = room_id FOR UPDATE;
    IF (SELECT count(*) FROM public.emergency WHERE "deviceId" = room_id) <> 1 THEN
        RAISE EXCEPTION 'Expected exactly one Tsarevo-2 emergency registration';
    END IF;

    SELECT id, reasons::jsonb INTO registration_id, existing_rules
    FROM public.emergency WHERE "deviceId" = room_id;

    IF existing_rules IS NULL OR jsonb_typeof(existing_rules) <> 'array' THEN
        RAISE EXCEPTION 'Expected an array of Tsarevo-2 emergency reasons';
    END IF;
    IF EXISTS (
        SELECT 1 FROM jsonb_array_elements(existing_rules) AS r(reason)
        WHERE jsonb_typeof(reason) <> 'object'
           OR jsonb_typeof(reason->'id') IS DISTINCT FROM 'number'
           OR reason->>'id' !~ '^[0-9]+$'
    ) THEN
        RAISE EXCEPTION 'Malformed Tsarevo-2 emergency reason or ID';
    END IF;
    IF EXISTS (
        SELECT 1 FROM jsonb_array_elements(existing_rules) AS r(reason)
        GROUP BY reason->>'id' HAVING count(*) > 1
    ) THEN
        RAISE EXCEPTION 'Duplicate Tsarevo-2 emergency reason IDs';
    END IF;
    IF EXISTS (
        SELECT 1 FROM jsonb_array_elements(existing_rules) AS r(reason)
        WHERE reason->>'id' NOT IN ('34', '35')
          AND position('supplyPumps' IN reason->>'expression') > 0
    ) THEN
        RAISE EXCEPTION 'A Tsarevo-2 makeup-pump rule exists at another ID; review before applying';
    END IF;

    updated_rules := existing_rules;
    FOR desired_rule IN SELECT value FROM jsonb_array_elements(desired_rules)
    LOOP
        SELECT reason, position INTO existing_rule, rule_position
        FROM jsonb_array_elements(updated_rules) WITH ORDINALITY AS r(reason, position)
        WHERE reason->'id' = desired_rule->'id';

        IF NOT FOUND THEN
            IF desired_rule->>'id' = '13' THEN
                RAISE EXCEPTION 'Missing Tsarevo-2 emergency reason 13';
            END IF;
            updated_rules := updated_rules || jsonb_build_array(desired_rule);
        ELSE
            IF NOT (existing_rule @> desired_rule)
               AND NOT (desired_rule->>'id' = '13' AND existing_rule @> legacy_rule) THEN
                RAISE EXCEPTION 'Conflicting Tsarevo-2 emergency reason %', desired_rule->>'id';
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
        RAISE NOTICE 'Updated Tsarevo-2 pump reasons: % -> % total reasons',
            jsonb_array_length(existing_rules), jsonb_array_length(updated_rules);
    END IF;
EXCEPTION
    WHEN NO_DATA_FOUND THEN
        RAISE EXCEPTION 'Expected the registered tsarevo2-boiler-room device';
    WHEN TOO_MANY_ROWS THEN
        RAISE EXCEPTION 'Multiple tsarevo2-boiler-room devices; review before applying';
END
$migration$;

COMMIT;
