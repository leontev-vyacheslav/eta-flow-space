-- Register Котельная ЖК Беседа with the Node-RED A timestamp/weather collector.
-- ETA24 (2026-12-04#08-55-03).zip.zip: Business.Building.Id 661, DistrictId 57, CityId 1 (Казань).
-- FullAddress is verbatim. The legacy editor wrote POINT (latitude longitude).
-- Apply before deploying the A tab. PLC type and emergency rules await telemetry.
BEGIN;
SET LOCAL lock_timeout = '5s';
SET LOCAL statement_timeout = '15s';

DO $migration$
DECLARE
    room_code constant text := 'chatter-boiler-room';
    tab_uid constant text := '4b2fb9f98ef84f13';
    room_name constant text := 'Котельная ЖК Беседа';
    target_address constant text := 'ул. Мира, Казань, Респ. Татарстан, Россия, 420071';
    target_locality constant text := 'г. Казань';
    target_latitude constant numeric(10,8) := 55.85606480349123;
    target_longitude constant numeric(11,8) := 49.207955230722824;
    watcher_name text;
    watcher_count integer;
    flow_count integer;
    flow_id integer;
    device_id integer;
    location_id integer;
    location_count integer;
    selector_count integer;
BEGIN
    PERFORM pg_advisory_xact_lock(hashtext('registration:' || room_code));

    FOREACH watcher_name IN ARRAY ARRAY['admin-boiler-watcher', 'boiler-watcher']
    LOOP
        SELECT count(*) INTO watcher_count FROM public."user"
        WHERE name = watcher_name;

        IF watcher_count <> 1 THEN
            RAISE EXCEPTION 'Expected exactly one % account, found %', watcher_name, watcher_count;
        END IF;
    END LOOP;

    SELECT id, "flowId", "objectLocationId" INTO device_id, flow_id, location_id
    FROM public.device WHERE code = room_code
    FOR UPDATE;

    IF EXISTS (SELECT 1 FROM public.flow WHERE uid = tab_uid AND code IS DISTINCT FROM room_code) THEN
        RAISE EXCEPTION 'Chatter tab UID is already assigned to another flow';
    END IF;

    IF device_id IS NOT NULL THEN
        SELECT count(*) INTO flow_count FROM public.flow WHERE code = room_code;

        IF flow_count <> 1 OR NOT EXISTS (
            SELECT 1 FROM public.flow WHERE id = flow_id AND code = room_code AND uid = tab_uid
        ) OR EXISTS (
            SELECT 1 FROM public.device WHERE "flowId" = flow_id AND id <> device_id
        ) THEN
            RAISE EXCEPTION 'Existing boiler room % has an unexpected flow registration', room_code;
        END IF;
    ELSE
        IF EXISTS (SELECT 1 FROM public.flow WHERE code = room_code) THEN
            RAISE EXCEPTION 'Flow % already exists without its boiler-room device', room_code;
        END IF;

        INSERT INTO public.flow (code, name, description, uid, "createdAt", "updatedAt")
        VALUES (room_code, room_name, 'Система мониторинга котельной ЖК Беседа',
                tab_uid, now(), now())
        RETURNING id INTO flow_id;

        INSERT INTO public.device (code, name, description, "flowId", settings,
                                   "updateStateInterval", "order", "createdAt", "updatedAt")
        VALUES (room_code, room_name, 'Котельная ЖК Беседа, г. Казань', flow_id,
                '{"stateTtl":10}', 10, 12, now(), now())
        RETURNING id INTO device_id;
    END IF;

    IF location_id IS NOT NULL THEN
        IF NOT EXISTS (
            SELECT 1 FROM public.object_location
            WHERE id = location_id AND latitude = target_latitude AND longitude = target_longitude
              AND address = target_address AND locality = target_locality
        ) THEN
            RAISE EXCEPTION 'Chatter already has a different location';
        END IF;
    ELSE
        SELECT count(*), min(id) INTO location_count, location_id
        FROM public.object_location
        WHERE latitude = target_latitude AND longitude = target_longitude
          AND address = target_address AND locality = target_locality;

        IF location_count > 1 THEN
            RAISE EXCEPTION 'Multiple matching Chatter locations found';
        END IF;

        IF location_count = 0 THEN
            INSERT INTO public.object_location (latitude, longitude, address, locality, "createdAt", "updatedAt")
            VALUES (target_latitude, target_longitude, target_address, target_locality, now(), now())
            RETURNING id INTO location_id;
        END IF;

        UPDATE public.device SET "objectLocationId" = location_id, "updatedAt" = now()
        WHERE id = device_id;
    END IF;

    SELECT count(*) INTO selector_count FROM public.mnemoschema_selector WHERE "deviceId" = device_id;

    IF selector_count > 1 OR EXISTS (
        SELECT 1 FROM public.mnemoschema_selector
        WHERE "deviceId" = device_id AND "sourceDeviceId" <> device_id
    ) THEN
        RAISE EXCEPTION 'Existing boiler room % has an unexpected mnemoschema selector', room_code;
    END IF;

    IF selector_count = 0 THEN
        INSERT INTO public.mnemoschema_selector ("deviceId", "sourceDeviceId", "createdAt", "updatedAt")
        VALUES (device_id, device_id, now(), now());
    END IF;

    INSERT INTO public.user_device_link ("userId", "deviceId", "createdAt", "updatedAt")
    SELECT u.id, device_id, now(), now() FROM public."user" u
    WHERE u.name IN ('admin-boiler-watcher', 'boiler-watcher')
    ON CONFLICT ("userId", "deviceId") DO NOTHING;
END
$migration$;

COMMIT;
