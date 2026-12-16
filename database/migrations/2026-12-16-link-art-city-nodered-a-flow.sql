-- Link the registered ART City device to its new Node-RED A tab.
-- Apply before deploying the tab, then allow the shared device cache to refresh.
-- No emergency registration: timestamp-only collection does not test the PLC link.
BEGIN;
SET LOCAL lock_timeout = '5s';
SET LOCAL statement_timeout = '15s';

DO $migration$
DECLARE
    room_code constant text := 'art-city-boiler-room';
    tab_uid constant text := '1a5b55e16eff1d30';
    device_id integer;
    flow_id integer;
    registered_uid text;
    flow_count integer;
BEGIN
    PERFORM pg_advisory_xact_lock(hashtext('registration:' || room_code));

    SELECT d.id, d."flowId" INTO device_id, flow_id
    FROM public.device d WHERE d.code = room_code
    FOR UPDATE;

    IF device_id IS NULL THEN
        RAISE EXCEPTION 'Expected the registered art-city-boiler-room device';
    END IF;

    SELECT count(*) INTO flow_count FROM public.flow WHERE code = room_code;
    IF flow_count <> 1 OR NOT EXISTS (
        SELECT 1 FROM public.flow WHERE id = flow_id AND code = room_code
    ) OR EXISTS (
        SELECT 1 FROM public.device WHERE "flowId" = flow_id AND id <> device_id
    ) THEN
        RAISE EXCEPTION 'ART City has an unexpected flow registration';
    END IF;

    IF EXISTS (SELECT 1 FROM public.flow WHERE uid = tab_uid AND id <> flow_id) THEN
        RAISE EXCEPTION 'ART City tab UID is already assigned to another flow';
    END IF;

    SELECT uid INTO registered_uid FROM public.flow WHERE id = flow_id FOR UPDATE;
    IF registered_uid IS NOT NULL AND registered_uid <> tab_uid THEN
        RAISE EXCEPTION 'ART City is already linked to a different Node-RED tab';
    END IF;

    IF registered_uid IS NULL THEN
        UPDATE public.flow SET uid = tab_uid, "updatedAt" = now() WHERE id = flow_id;
    END IF;
END
$migration$;

COMMIT;
