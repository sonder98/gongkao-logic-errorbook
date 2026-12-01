-- Harden note-derived personal explanations at the database boundary.
-- Apply once in Supabase SQL Editor after the 20261201 protection migration.
-- Ordinary progress writes may preserve a lock but cannot create, alter or clear it.

CREATE OR REPLACE FUNCTION public.guard_note_derived_question_analysis()
RETURNS trigger
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = ''
AS $$
DECLARE
  v_context text;
  v_old_text text := '';
  v_new_text text := '';
  v_old_revision integer := 0;
  v_new_revision integer := 0;
  v_new_locked boolean := false;
  v_authorized boolean := false;
BEGIN
  IF TG_OP = 'DELETE' THEN
    IF COALESCE(OLD.data ->> 'analysisOverride', '') <> '' THEN
      RAISE EXCEPTION 'Protected personal analysis cannot be deleted' USING ERRCODE = 'P0001';
    END IF;
    RETURN OLD;
  END IF;

  v_context := current_setting('app.note_analysis_replace', true);
  v_authorized := v_context IS NOT NULL
    AND v_context = COALESCE(auth.uid()::text, '') || ':' || NEW.question_id;
  v_new_text := COALESCE(NEW.data ->> 'analysisOverride', '');
  v_new_revision := COALESCE(NULLIF(NEW.data ->> 'analysisOverrideRevision', '')::integer, 0);
  v_new_locked := COALESCE((NEW.data ->> 'analysisOverrideLocked')::boolean, false);

  IF TG_OP = 'INSERT' THEN
    IF v_new_text <> '' THEN
      IF NOT v_authorized OR v_new_revision <> 1 OR NOT v_new_locked THEN
        RAISE EXCEPTION 'A personal analysis can only be created by the authenticated note-replacement action' USING ERRCODE = 'P0001';
      END IF;
    ELSIF v_new_revision <> 0 OR v_new_locked THEN
      RAISE EXCEPTION 'Invalid empty personal-analysis lock metadata' USING ERRCODE = 'P0001';
    END IF;
    RETURN NEW;
  END IF;

  v_old_text := COALESCE(OLD.data ->> 'analysisOverride', '');
  v_old_revision := COALESCE(NULLIF(OLD.data ->> 'analysisOverrideRevision', '')::integer, 1);

  IF v_old_text <> '' THEN
    IF v_new_text = '' THEN
      RAISE EXCEPTION 'Protected personal analysis cannot be cleared' USING ERRCODE = 'P0001';
    END IF;
    IF v_new_text IS DISTINCT FROM v_old_text
       OR v_new_revision IS DISTINCT FROM v_old_revision
       OR NOT v_new_locked THEN
      IF NOT v_authorized OR v_new_revision <> v_old_revision + 1 OR NOT v_new_locked THEN
        RAISE EXCEPTION 'Changing protected personal analysis requires the authenticated note-replacement action' USING ERRCODE = 'P0001';
      END IF;
    END IF;
  ELSIF v_new_text <> '' THEN
    IF NOT v_authorized OR v_new_revision <> 1 OR NOT v_new_locked THEN
      RAISE EXCEPTION 'A personal analysis can only be created by the authenticated note-replacement action' USING ERRCODE = 'P0001';
    END IF;
  ELSIF v_new_revision <> 0 OR v_new_locked THEN
    RAISE EXCEPTION 'Invalid empty personal-analysis lock metadata' USING ERRCODE = 'P0001';
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS question_progress_protect_note_analysis ON public.question_progress;
CREATE TRIGGER question_progress_protect_note_analysis
BEFORE INSERT OR UPDATE OR DELETE ON public.question_progress
FOR EACH ROW EXECUTE FUNCTION public.guard_note_derived_question_analysis();

CREATE OR REPLACE FUNCTION public.replace_question_analysis(
  p_question_id text,
  p_note text,
  p_expected_version bigint DEFAULT NULL
)
RETURNS TABLE(question_id text,data jsonb,version bigint,updated_at timestamptz,conflict boolean)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_user_id uuid := auth.uid();
  v_row public.question_progress%rowtype;
  v_data jsonb;
  v_revision integer;
BEGIN
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Authentication required' USING ERRCODE = '28000';
  END IF;
  IF p_question_id IS NULL OR length(trim(p_question_id)) = 0 THEN
    RAISE EXCEPTION 'question_id is required' USING ERRCODE = '22023';
  END IF;
  IF p_note IS NULL OR length(trim(p_note)) = 0 OR length(p_note) > 20000 THEN
    RAISE EXCEPTION 'A non-empty note of at most 20000 characters is required' USING ERRCODE = '22023';
  END IF;

  SELECT qp.* INTO v_row FROM public.question_progress AS qp
   WHERE qp.user_id = v_user_id AND qp.question_id = p_question_id FOR UPDATE;

  IF NOT FOUND THEN
    IF p_expected_version IS NOT NULL THEN
      RETURN QUERY SELECT p_question_id,NULL::jsonb,NULL::bigint,NULL::timestamptz,true;
      RETURN;
    END IF;
    v_data := jsonb_build_object('analysisOverride',p_note,'analysisOverrideLocked',true,
      'analysisOverrideRevision',1,'note','');
    PERFORM set_config('app.note_analysis_replace',v_user_id::text||':'||p_question_id,true);
    INSERT INTO public.question_progress(user_id,question_id,data,version)
    VALUES(v_user_id,p_question_id,v_data,1)
    ON CONFLICT(user_id,question_id) DO NOTHING
    RETURNING * INTO v_row;
    IF NOT FOUND THEN
      SELECT qp.* INTO v_row FROM public.question_progress AS qp
       WHERE qp.user_id=v_user_id AND qp.question_id=p_question_id FOR UPDATE;
      RETURN QUERY SELECT v_row.question_id,v_row.data,v_row.version,v_row.updated_at,true;
      RETURN;
    END IF;
    RETURN QUERY SELECT v_row.question_id,v_row.data,v_row.version,v_row.updated_at,false;
    RETURN;
  END IF;

  IF p_expected_version IS NULL OR v_row.version<>p_expected_version THEN
    RETURN QUERY SELECT v_row.question_id,v_row.data,v_row.version,v_row.updated_at,true;
    RETURN;
  END IF;

  v_revision := CASE WHEN COALESCE(v_row.data->>'analysisOverride','')=''
    THEN 0 ELSE COALESCE(NULLIF(v_row.data->>'analysisOverrideRevision','')::integer,1) END + 1;
  v_data := v_row.data || jsonb_build_object('analysisOverride',p_note,
    'analysisOverrideLocked',true,'analysisOverrideRevision',v_revision,'note','');
  PERFORM set_config('app.note_analysis_replace',v_user_id::text||':'||p_question_id,true);
  UPDATE public.question_progress AS qp SET data=v_data,version=qp.version+1
   WHERE qp.user_id=v_user_id AND qp.question_id=p_question_id
   RETURNING qp.* INTO v_row;
  RETURN QUERY SELECT v_row.question_id,v_row.data,v_row.version,v_row.updated_at,false;
END;
$$;

REVOKE ALL ON FUNCTION public.replace_question_analysis(text,text,bigint) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.replace_question_analysis(text,text,bigint) TO authenticated;
