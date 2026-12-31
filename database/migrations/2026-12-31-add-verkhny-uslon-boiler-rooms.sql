-- Prepare the two user-supplied Верхний Услон boiler rooms.
-- Room 1: Комфорт-AMK-1,4-ГД, 55.743111, 48.977720.
-- Room 2: Комфорт-AMK-2,3-ГД, 55.742921, 48.977647.
-- No controller, Node-RED tab or emergency rules are known yet.
-- Apply together with the prepared static assets; production application is separate.
-- Reruns preserve metadata and repair missing location/diagram/access links.
BEGIN;
SET LOCAL lock_timeout = '5s';
SET LOCAL statement_timeout = '15s';

DO $migration$
DECLARE
    room record;
    target_locality constant text := 'с. Верхний Услон';
    target_address constant text := 'село Верхний Услон';
    watcher_name text;
    watcher_count integer;
    flow_count integer;
    flow_id integer;
    device_id integer;
    location_id integer;
    location_count integer;
    selector_count integer;
BEGIN
    FOREACH watcher_name IN ARRAY ARRAY['admin-boiler-watcher', 'boiler-watcher']
    LOOP
        SELECT count(*) INTO watcher_count FROM public."user"
        WHERE name = watcher_name;

        IF watcher_count <> 1 THEN
            RAISE EXCEPTION 'Expected exactly one % account, found %', watcher_name, watcher_count;
        END IF;
    END LOOP;

    FOR room IN
        SELECT * FROM (VALUES
            ('comfort-14-boiler-room', 'Котельная Комфорт-14',
             'Блочно-модульная котельная Комфорт-AMK-1,4-ГД',
             55.743111::numeric(10,8), 48.977720::numeric(11,8), 13),
            ('comfort-23-boiler-room', 'Котельная Комфорт-23',
             'Блочно-модульная котельная Комфорт-AMK-2,3-ГД',
             55.742921::numeric(10,8), 48.977647::numeric(11,8), 14)
        ) AS rooms(code, name, description, latitude, longitude, list_order)
    LOOP
        PERFORM pg_advisory_xact_lock(hashtext('registration:' || room.code));

        SELECT id, "flowId", "objectLocationId" INTO device_id, flow_id, location_id
        FROM public.device WHERE code = room.code
        FOR UPDATE;

        IF device_id IS NOT NULL THEN
            SELECT count(*) INTO flow_count FROM public.flow WHERE code = room.code;

            IF flow_count <> 1 OR NOT EXISTS (
                SELECT 1 FROM public.flow WHERE id = flow_id AND code = room.code
            ) OR EXISTS (
                SELECT 1 FROM public.device WHERE "flowId" = flow_id AND id <> device_id
            ) THEN
                RAISE EXCEPTION 'Existing boiler room % has an unexpected flow registration', room.code;
            END IF;
        ELSE
            IF EXISTS (SELECT 1 FROM public.flow WHERE code = room.code) THEN
                RAISE EXCEPTION 'Flow % already exists without its boiler-room device', room.code;
            END IF;

            INSERT INTO public.flow (code, name, description, uid, "createdAt", "updatedAt")
            VALUES (room.code, room.name, room.description, NULL, now(), now())
            RETURNING id INTO flow_id;

            INSERT INTO public.device (code, name, description, "flowId", settings,
                                       "updateStateInterval", "order", "createdAt", "updatedAt")
            VALUES (room.code, room.name, room.description || ', ' || target_locality, flow_id,
                    '{"stateTtl":10}', 10, room.list_order, now(), now())
            RETURNING id INTO device_id;
        END IF;

        IF location_id IS NOT NULL THEN
            IF NOT EXISTS (
                SELECT 1 FROM public.object_location
                WHERE id = location_id AND latitude = room.latitude AND longitude = room.longitude
                  AND address = target_address AND locality = target_locality
            ) THEN
                RAISE EXCEPTION 'Boiler room % already has a different location', room.code;
            END IF;
        ELSE
            SELECT count(*), min(id) INTO location_count, location_id
            FROM public.object_location
            WHERE latitude = room.latitude AND longitude = room.longitude
              AND address = target_address AND locality = target_locality;

            IF location_count > 1 THEN
                RAISE EXCEPTION 'Multiple matching locations found for %', room.code;
            END IF;

            IF location_count = 0 THEN
                INSERT INTO public.object_location (latitude, longitude, address, locality, "createdAt", "updatedAt")
                VALUES (room.latitude, room.longitude, target_address, target_locality, now(), now())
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
            RAISE EXCEPTION 'Existing boiler room % has an unexpected mnemoschema selector', room.code;
        END IF;

        IF selector_count = 0 THEN
            INSERT INTO public.mnemoschema_selector ("deviceId", "sourceDeviceId", "createdAt", "updatedAt")
            VALUES (device_id, device_id, now(), now());
        END IF;

        INSERT INTO public.user_device_link ("userId", "deviceId", "createdAt", "updatedAt")
        SELECT u.id, device_id, now(), now() FROM public."user" u
        WHERE u.name IN ('admin-boiler-watcher', 'boiler-watcher')
        ON CONFLICT ("userId", "deviceId") DO NOTHING;
    END LOOP;
END
$migration$;

COMMIT;
