-- Remove the quotation marks from ART City's device/flow names and descriptions.
-- Preserve location, identifiers, collector bindings and all other metadata.
-- Identical reruns preserve updatedAt; unexpected descriptions abort the change.
BEGIN;
SET LOCAL lock_timeout = '5s';
SET LOCAL statement_timeout = '15s';

DO $migration$
DECLARE
    room_code constant text := 'art-city-boiler-room';
    old_name constant text := 'Котельная ЖК "ART CITY"';
    new_name constant text := 'Котельная ЖК ART CITY';
    old_description constant text := 'Котельная ЖК "ART CITY", г. Казань';
    new_description constant text := 'Котельная ЖК ART CITY, г. Казань';
    old_flow_description constant text := 'Система мониторинга котельной ЖК "ART CITY"';
    new_flow_description constant text := 'Система мониторинга котельной ЖК ART CITY';
    current_description text;
    current_flow_description text;
    current_name text;
    current_flow_name text;
    room_flow_id integer;
BEGIN
    SELECT name, description, "flowId" INTO current_name, current_description, room_flow_id
    FROM public.device WHERE code = room_code
    FOR UPDATE;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Expected the registered % device', room_code;
    END IF;

    SELECT name, description INTO current_flow_name, current_flow_description
    FROM public.flow WHERE id = room_flow_id AND code = room_code
    FOR UPDATE;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'ART City has an unexpected flow registration';
    END IF;

    IF (current_name IS DISTINCT FROM old_name AND current_name IS DISTINCT FROM new_name)
       OR (current_flow_name IS DISTINCT FROM old_name AND current_flow_name IS DISTINCT FROM new_name) THEN
        RAISE EXCEPTION 'ART City has an unexpected device or flow name';
    END IF;

    IF current_description IS DISTINCT FROM old_description
       AND current_description IS DISTINCT FROM new_description THEN
        RAISE EXCEPTION 'ART City has an unexpected device description';
    END IF;

    IF current_flow_description IS DISTINCT FROM old_flow_description
       AND current_flow_description IS DISTINCT FROM new_flow_description THEN
        RAISE EXCEPTION 'ART City has an unexpected flow description';
    END IF;

    UPDATE public.device
    SET name = new_name, description = new_description, "updatedAt" = now()
    WHERE code = room_code
      AND (name IS DISTINCT FROM new_name OR description IS DISTINCT FROM new_description);

    UPDATE public.flow
    SET name = new_name, description = new_flow_description, "updatedAt" = now()
    WHERE id = room_flow_id AND code = room_code
      AND (name IS DISTINCT FROM new_name OR description IS DISTINCT FROM new_flow_description);
END
$migration$;

COMMIT;
