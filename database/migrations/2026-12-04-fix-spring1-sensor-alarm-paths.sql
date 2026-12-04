-- Весна-1: correct the nested sensor paths in emergency reasons 20-38.
-- Preserve reason IDs, descriptions, order, other rules and registration metadata.
-- Accept only the known legacy expression or its corrected form; abort on conflicts.
-- Identical reruns leave the row and its timestamps unchanged.
BEGIN;
SET LOCAL lock_timeout = '5s';
SET LOCAL statement_timeout = '15s';

DO $migration$
DECLARE
    room_id integer;
    registration_id integer;
    existing_rules jsonb;
    updated_rules jsonb;
    existing_rule jsonb;
    rule_position bigint;
    managed_id text;
    sensor_field text;
    legacy_expression text;
    desired_expression text;
    managed_fields constant jsonb := $fields${
        "20": "isPressInNetSensorError",
        "21": "isPressOutNetSensorError",
        "22": "isTempInNetSensorError",
        "23": "isTempOutNetSensorError",
        "24": "isPressInNetHighLevel",
        "25": "isPressInNetPreHighLevel",
        "26": "isPressInNetPreLowLevel",
        "27": "isPressInNetLowLevel",
        "28": "isPressOutHighLevel",
        "29": "isPressOutPreHighLevel",
        "30": "isPressOutPreLowLevel",
        "31": "isPressOutLowLevel",
        "32": "isTempInNetPreHighLevel",
        "33": "isTempInNetPreLowLevel",
        "34": "isTempInNetLowLevel",
        "35": "isTempOutNetHighLevel",
        "36": "isTempOutNetPreHighLevel",
        "37": "isTempOutNetPreLowLevel",
        "38": "isTempOutNetLowLevel"
    }$fields$;
BEGIN
    SELECT id INTO STRICT room_id
    FROM public.device
    WHERE code = 'spring1-boiler-room'
    FOR UPDATE;

    PERFORM id FROM public.emergency WHERE "deviceId" = room_id FOR UPDATE;
    IF (SELECT count(*) FROM public.emergency WHERE "deviceId" = room_id) <> 1 THEN
        RAISE EXCEPTION 'Expected exactly one Spring-1 emergency registration';
    END IF;

    SELECT id, reasons::jsonb INTO registration_id, existing_rules
    FROM public.emergency WHERE "deviceId" = room_id;

    IF existing_rules IS NULL OR jsonb_typeof(existing_rules) <> 'array' THEN
        RAISE EXCEPTION 'Expected an array of Spring-1 emergency reasons';
    END IF;
    IF EXISTS (
        SELECT 1 FROM jsonb_array_elements(existing_rules) AS r(reason)
        WHERE jsonb_typeof(reason) <> 'object'
           OR jsonb_typeof(reason->'id') IS DISTINCT FROM 'number'
           OR reason->>'id' !~ '^[0-9]+$'
    ) THEN
        RAISE EXCEPTION 'Malformed Spring-1 emergency reason or ID';
    END IF;
    IF EXISTS (
        SELECT 1 FROM jsonb_array_elements(existing_rules) AS r(reason)
        GROUP BY reason->>'id' HAVING count(*) > 1
    ) THEN
        RAISE EXCEPTION 'Duplicate Spring-1 emergency reason IDs';
    END IF;

    updated_rules := existing_rules;
    FOR managed_id, sensor_field IN SELECT key, value FROM jsonb_each_text(managed_fields)
    LOOP
        SELECT reason, position INTO existing_rule, rule_position
        FROM jsonb_array_elements(existing_rules) WITH ORDINALITY AS r(reason, position)
        WHERE reason->>'id' = managed_id;

        IF NOT FOUND THEN
            RAISE EXCEPTION 'Missing Spring-1 sensor emergency reason %', managed_id;
        END IF;

        legacy_expression := format('state.%s === true', sensor_field);
        -- collect-device-state stores these flags under sensors. The legacy top-level
        -- path is undefined, so it cannot detect an asserted flag. Guard historical
        -- states without sensors while still requiring an exact boolean true.
        desired_expression := format('state.sensors && state.sensors.%s === true', sensor_field);
        IF existing_rule->>'expression' IS DISTINCT FROM legacy_expression
           AND existing_rule->>'expression' IS DISTINCT FROM desired_expression THEN
            RAISE EXCEPTION 'Conflicting Spring-1 sensor emergency reason %', managed_id;
        END IF;

        updated_rules := jsonb_set(updated_rules,
            ARRAY[(rule_position - 1)::text, 'expression'], to_jsonb(desired_expression));
    END LOOP;

    IF updated_rules IS DISTINCT FROM existing_rules THEN
        UPDATE public.emergency
        SET reasons = updated_rules::json,
            "updatedAt" = now()
        WHERE id = registration_id;
        RAISE NOTICE 'Corrected Spring-1 sensor paths in emergency reasons 20-38';
    END IF;
EXCEPTION
    WHEN NO_DATA_FOUND THEN
        RAISE EXCEPTION 'Expected the registered spring1-boiler-room device';
    WHEN TOO_MANY_ROWS THEN
        RAISE EXCEPTION 'Multiple spring1-boiler-room devices; review before applying';
END
$migration$;

COMMIT;
