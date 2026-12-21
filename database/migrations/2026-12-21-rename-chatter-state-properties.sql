-- Chatter boolean state fields follow the existing boiler-room is... names.
-- Deploy the collector and matching static schema, then run this history migration.
-- Only old keys change; booleans, JSON nulls, missing fields, pump order and row
-- timestamps are preserved. If both names exist, the new value takes precedence.
-- Repeated runs leave already-renamed history untouched. No schema/ORM change.
BEGIN;

DO $migration$
DECLARE
    room_id integer;
    old_key text;
    new_key text;
BEGIN
    SELECT id INTO STRICT room_id
    FROM public.device
    WHERE code = 'chatter-boiler-room';

    FOR old_key, new_key IN
        SELECT * FROM (VALUES
            ('methaneAlarmFlag', 'isCH'),
            ('carbonMonoxideAlarmFlag', 'isCO'),
            ('fireAlarmFlag', 'isFireAlarm'),
            ('securityAlarmFlag', 'isSecurityAlarm'),
            ('pumpStopButtonPressedFlag', 'isPumpStopButtonPressed')
        ) AS names(old_name, new_name)
    LOOP
        UPDATE public.device_state
        SET state = (state - old_key) || CASE
            WHEN state ? new_key THEN '{}'::jsonb
            ELSE jsonb_build_object(new_key, state -> old_key)
        END
        WHERE "deviceId" = room_id
          AND jsonb_typeof(state) = 'object'
          AND state ? old_key;
    END LOOP;

    FOR old_key, new_key IN
        SELECT * FROM (VALUES
            ('runningFlag', 'isWorking'),
            ('alarmFlag', 'isAlarm')
        ) AS names(old_name, new_name)
    LOOP
        UPDATE public.device_state AS ds
        SET state = jsonb_set(ds.state, '{networkPumps}', (
            SELECT jsonb_agg(
                CASE
                    WHEN jsonb_typeof(pump.value) = 'object' AND pump.value ? old_key
                    THEN (pump.value - old_key) || CASE
                        WHEN pump.value ? new_key THEN '{}'::jsonb
                        ELSE jsonb_build_object(new_key, pump.value -> old_key)
                    END
                    ELSE pump.value
                END ORDER BY pump.ordinality
            )
            FROM jsonb_array_elements(ds.state -> 'networkPumps')
                WITH ORDINALITY AS pump(value, ordinality)
        ), false)
        WHERE ds."deviceId" = room_id
          AND EXISTS (
              SELECT 1
              FROM jsonb_array_elements(CASE
                  WHEN jsonb_typeof(ds.state -> 'networkPumps') = 'array'
                  THEN ds.state -> 'networkPumps'
                  ELSE '[]'::jsonb
              END) AS pump(value)
              WHERE jsonb_typeof(pump.value) = 'object' AND pump.value ? old_key
          );
    END LOOP;
END
$migration$;

COMMIT;
