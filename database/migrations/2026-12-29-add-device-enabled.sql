BEGIN;

-- Existing and newly registered devices remain enabled unless explicitly disabled.
ALTER TABLE public.device ADD COLUMN "isEnabled" boolean DEFAULT true NOT NULL;

COMMENT ON COLUMN public.device."isEnabled" IS 'Enables state storage, alarm processing and visibility in the UI';

COMMIT;
