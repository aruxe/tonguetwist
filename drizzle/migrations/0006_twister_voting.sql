ALTER TABLE public.twister_submissions ADD COLUMN status text NOT NULL DEFAULT 'voting';

CREATE TABLE public.twister_votes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  submission_id uuid NOT NULL REFERENCES public.twister_submissions(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  is_good boolean NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (submission_id, user_id)
);
GRANT SELECT, INSERT ON public.twister_votes TO authenticated;
GRANT ALL ON public.twister_votes TO service_role;
ALTER TABLE public.twister_votes ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Read own votes" ON public.twister_votes FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Cast own votes" ON public.twister_votes FOR INSERT TO authenticated WITH CHECK (
  auth.uid() = user_id AND EXISTS (SELECT 1 FROM public.twister_submissions s WHERE s.id = submission_id AND s.status = 'voting')
);

CREATE POLICY "Read submissions open for voting" ON public.twister_submissions FOR SELECT TO authenticated USING (status = 'voting');

CREATE OR REPLACE FUNCTION public.tally_twister_votes() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE total int; yes int; sub record;
BEGIN
  SELECT * INTO sub FROM public.twister_submissions WHERE id = NEW.submission_id FOR UPDATE;
  IF sub.status <> 'voting' THEN RETURN NEW; END IF;
  SELECT count(*), count(*) FILTER (WHERE is_good) INTO total, yes FROM public.twister_votes WHERE submission_id = NEW.submission_id;
  IF total >= 20 THEN
    IF yes >= 15 THEN
      UPDATE public.twister_submissions SET status = 'approved' WHERE id = sub.id;
      INSERT INTO public.tongue_twisters (text, char_count) VALUES (sub.text, char_length(sub.text));
    ELSE
      UPDATE public.twister_submissions SET status = 'rejected' WHERE id = sub.id;
    END IF;
  END IF;
  RETURN NEW;
END $$;
REVOKE EXECUTE ON FUNCTION public.tally_twister_votes() FROM public, anon, authenticated;
CREATE TRIGGER tally_twister_votes AFTER INSERT ON public.twister_votes FOR EACH ROW EXECUTE FUNCTION public.tally_twister_votes();