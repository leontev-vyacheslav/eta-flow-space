-- Link the registered Comfort boiler rooms to their prepared Node-RED B tabs.
-- Apply before deploying the tabs, then wait for the device metadata cache to refresh.
-- Initial collection is timestamp plus optional cached weather; it is not a PLC link test.
-- Identical reruns preserve timestamps. Conflicts roll back both links.
BEGIN;
SET LOCAL lock_timeout = '5s';
SET LOCAL statement_timeout = '15s';

DO $migration$
DECLARE
    room record;
    room_device_id integer;
    room_flow_id integer;
    registered_uid text;
    flow_count integer;
BEGIN
    FOR room IN
        SELECT * FROM (VALUES
            ('comfort-14-boiler-room', '021b2405a6dd140b'),
            ('comfort-23-boiler-room', '9f21270bdd564262')
        ) AS rooms(code, tab_uid)
    LOOP
        PERFORM pg_advisory_xact_lock(hashtext('registration:' || room.code));

        SELECT id, "flowId" INTO room_device_id, room_flow_id
        FROM public.device WHERE code = room.code
        FOR UPDATE;

        IF NOT FOUND THEN
            RAISE EXCEPTION 'Expected the registered % device', room.code;
        END IF;

        SELECT count(*) INTO flow_count FROM public.flow WHERE code = room.code;

        SELECT uid INTO registered_uid
        FROM public.flow WHERE id = room_flow_id AND code = room.code
        FOR UPDATE;

        IF NOT FOUND OR flow_count <> 1 OR EXISTS (
            SELECT 1 FROM public.device WHERE "flowId" = room_flow_id AND id <> room_device_id
        ) THEN
            RAISE EXCEPTION 'Existing boiler room % has an unexpected flow registration', room.code;
        END IF;

        IF EXISTS (SELECT 1 FROM public.flow WHERE uid = room.tab_uid AND id <> room_flow_id) THEN
            RAISE EXCEPTION 'Node-RED tab UID for % is already assigned to another flow', room.code;
        END IF;

        IF registered_uid IS NOT NULL AND registered_uid <> room.tab_uid THEN
            RAISE EXCEPTION 'Boiler room % is already linked to a different Node-RED tab', room.code;
        END IF;

        IF registered_uid IS NULL THEN
            UPDATE public.flow SET uid = room.tab_uid, "updatedAt" = now()
            WHERE id = room_flow_id;
        END IF;
    END LOOP;
END
$migration$;

COMMIT;
