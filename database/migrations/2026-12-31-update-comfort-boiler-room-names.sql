-- Apply after the Comfort boiler-room registration has already been run.
-- Registration reruns preserve existing names; this migration updates them.
-- Only device/flow names and their updatedAt timestamps change.
-- Identical reruns preserve timestamps. Registration conflicts roll back both rooms.
BEGIN;
SET LOCAL lock_timeout = '5s';
SET LOCAL statement_timeout = '15s';

DO $migration$
DECLARE
    room record;
    room_device_id integer;
    room_flow_id integer;
    flow_count integer;
BEGIN
    FOR room IN
        SELECT * FROM (VALUES
            ('comfort-14-boiler-room', 'Котельная Комфорт-14'),
            ('comfort-23-boiler-room', 'Котельная Комфорт-23')
        ) AS rooms(code, name)
    LOOP
        PERFORM pg_advisory_xact_lock(hashtext('registration:' || room.code));

        SELECT id, "flowId" INTO room_device_id, room_flow_id
        FROM public.device WHERE code = room.code
        FOR UPDATE;

        IF NOT FOUND THEN
            RAISE EXCEPTION 'Expected the registered % device', room.code;
        END IF;

        SELECT count(*) INTO flow_count FROM public.flow WHERE code = room.code;

        PERFORM 1 FROM public.flow WHERE id = room_flow_id AND code = room.code
        FOR UPDATE;

        IF NOT FOUND OR flow_count <> 1 OR EXISTS (
            SELECT 1 FROM public.device WHERE "flowId" = room_flow_id AND id <> room_device_id
        ) THEN
            RAISE EXCEPTION 'Existing boiler room % has an unexpected flow registration', room.code;
        END IF;

        UPDATE public.device
        SET name = room.name, "updatedAt" = now()
        WHERE id = room_device_id AND name IS DISTINCT FROM room.name;

        UPDATE public.flow
        SET name = room.name, "updatedAt" = now()
        WHERE id = room_flow_id AND name IS DISTINCT FROM room.name;
    END LOOP;
END
$migration$;

COMMIT;
