-- Protect personal explanations copied from notes into question analysis.
-- Apply once in the Supabase SQL Editor for the project's question_progress table.
-- Normal progress updates may keep the current explanation, but changing or
-- deleting a non-empty explanation requires the explicit revision protocol.

CREATE OR REPLACE FUNCTION public.guard_note_derived_question_analysis()
RETURNS trigger
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = public, pg_temp
AS $$
DECLARE
  old_text text := '';
  new_text text := '';
  old_revision integer := 0;
  new_revision integer := 0;
  new_locked boolean := false;
BEGIN
  IF TG_OP = 'DELETE' THEN
    old_text := COALESCE(OLD.data ->> 'analysisOverride', '');
    IF old_text <> '' THEN
      RAISE EXCEPTION 'Protected personal analysis cannot be deleted'
        USING ERRCODE = 'P0001';
    END IF;
    RETURN OLD;
  END IF;

  new_text := COALESCE(NEW.data ->> 'analysisOverride', '');
  new_revision := COALESCE(NULLIF(NEW.data ->> 'analysisOverrideRevision', '')::integer, 0);
  new_locked := COALESCE((NEW.data ->> 'analysisOverrideLocked')::boolean, false);

  IF TG_OP = 'INSERT' THEN
    IF new_text <> '' AND (new_revision <> 1 OR NOT new_locked) THEN
      RAISE EXCEPTION 'A new personal analysis must start as locked revision 1'
        USING ERRCODE = 'P0001';
    END IF;
    RETURN NEW;
  END IF;

  old_text := COALESCE(OLD.data ->> 'analysisOverride', '');
  old_revision := COALESCE(NULLIF(OLD.data ->> 'analysisOverrideRevision', '')::integer, 1);

  IF old_text <> '' THEN
    IF new_text = '' THEN
      RAISE EXCEPTION 'Protected personal analysis cannot be cleared'
        USING ERRCODE = 'P0001';
    END IF;
    IF NOT new_locked THEN
      RAISE EXCEPTION 'Protected personal analysis must remain locked'
        USING ERRCODE = 'P0001';
    END IF;
    IF new_revision < old_revision THEN
      RAISE EXCEPTION 'Protected personal analysis revision cannot move backwards'
        USING ERRCODE = 'P0001';
    END IF;
    IF new_text IS DISTINCT FROM old_text AND new_revision <> old_revision + 1 THEN
      RAISE EXCEPTION 'Changing protected personal analysis requires the next revision'
        USING ERRCODE = 'P0001';
    END IF;
  ELSIF new_text <> '' THEN
    IF new_revision <> 1 OR NOT new_locked THEN
      RAISE EXCEPTION 'A new personal analysis must start as locked revision 1'
        USING ERRCODE = 'P0001';
    END IF;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS question_progress_protect_note_analysis ON public.question_progress;

CREATE TRIGGER question_progress_protect_note_analysis
BEFORE INSERT OR UPDATE OR DELETE ON public.question_progress
FOR EACH ROW
EXECUTE FUNCTION public.guard_note_derived_question_analysis();
