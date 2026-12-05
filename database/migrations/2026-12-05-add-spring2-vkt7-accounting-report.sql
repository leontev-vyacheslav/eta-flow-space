-- Register the heat accounting sheet only for Spring-2's VKT-7.
-- Deploy the reporting service with /device/vkt7/accounting-sheets before applying.
-- Resolve the device by code; identical reruns preserve the report and timestamps.
BEGIN;
SET LOCAL lock_timeout = '5s';
SET LOCAL statement_timeout = '15s';

DO $migration$
DECLARE
    target_device_id integer;
    existing_report public.report%ROWTYPE;
    desired_settings jsonb;
BEGIN
    SELECT id INTO STRICT target_device_id
    FROM public.device
    WHERE code = 'spring2-vkt7-289452'
    FOR UPDATE;

    desired_settings := jsonb_build_object(
        'initialParams', jsonb_build_object('periodType', 'month', 'deviceId', target_device_id),
        'parameters', $parameters$[
            {
                "dataField": "periodType",
                "description": "Тип периода",
                "type": "string",
                "editorType": "dxSelectBox",
                "dataSource": {"type": "items"},
                "ui": {
                    "label": {"location": "top", "showColon": true, "text": "Тип периода"},
                    "editorOptions": {
                        "readOnly": false,
                        "valueExpr": "value",
                        "displayExpr": "description",
                        "items": [
                            {"id": 1, "value": "month", "description": "Текущий месяц"},
                            {"id": 2, "value": "previous_month", "description": "Предыдущий месяц"},
                            {"id": 3, "value": "all_time", "description": "За все время"}
                        ]
                    }
                }
            }
        ]$parameters$::jsonb
    );

    IF (SELECT count(*) FROM public.report
        WHERE "deviceId" = target_device_id
          AND (code = 'accounting-sheet' OR url = '/device/vkt7/accounting-sheets')) > 1 THEN
        RAISE EXCEPTION 'Multiple Spring-2 VKT-7 accounting reports; review before applying';
    END IF;

    SELECT * INTO existing_report
    FROM public.report
    WHERE "deviceId" = target_device_id
      AND (code = 'accounting-sheet' OR url = '/device/vkt7/accounting-sheets')
    FOR UPDATE;

    IF FOUND THEN
        IF existing_report.code IS DISTINCT FROM 'accounting-sheet'
           OR existing_report.url IS DISTINCT FROM '/device/vkt7/accounting-sheets'
           OR existing_report.settings::jsonb IS DISTINCT FROM desired_settings THEN
            RAISE EXCEPTION 'Conflicting Spring-2 VKT-7 accounting report; review before applying';
        END IF;
    ELSE
        INSERT INTO public.report (code, description, "deviceId", url, settings, "createdAt", "updatedAt")
        VALUES ('accounting-sheet', 'Ведомость учета', target_device_id,
                '/device/vkt7/accounting-sheets', desired_settings::json, now(), now());
    END IF;
EXCEPTION
    WHEN NO_DATA_FOUND THEN
        RAISE EXCEPTION 'Expected the registered spring2-vkt7-289452 device';
    WHEN TOO_MANY_ROWS THEN
        RAISE EXCEPTION 'Multiple spring2-vkt7-289452 devices; review before applying';
END
$migration$;

COMMIT;
