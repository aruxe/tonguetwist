CREATE TABLE public.twister_ballots (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  submission_id uuid NOT NULL REFERENCES public.twister_submissions(id) ON DELETE CASCADE,
  voter_key text NOT NULL,
  is_good boolean NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (submission_id, voter_key)
);
GRANT ALL ON public.twister_ballots TO service_role;
ALTER TABLE public.twister_ballots ENABLE ROW LEVEL SECURITY;

INSERT INTO public.twister_ballots (submission_id, voter_key, is_good, created_at)
SELECT submission_id, 'user:' || user_id, is_good, created_at FROM public.twister_votes;

DROP TRIGGER IF EXISTS tally_twister_votes ON public.twister_votes;
COMMENT ON TABLE public.twister_votes IS 'DEPRECATED: replaced by twister_ballots';

CREATE OR REPLACE FUNCTION public.tally_twister_ballots() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE total int; yes int; sub record;
BEGIN
  SELECT * INTO sub FROM public.twister_submissions WHERE id = NEW.submission_id FOR UPDATE;
  IF sub.status <> 'voting' THEN RETURN NEW; END IF;
  SELECT count(*), count(*) FILTER (WHERE is_good) INTO total, yes FROM public.twister_ballots WHERE submission_id = NEW.submission_id;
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
REVOKE EXECUTE ON FUNCTION public.tally_twister_ballots() FROM public, anon, authenticated;
CREATE TRIGGER tally_twister_ballots AFTER INSERT ON public.twister_ballots FOR EACH ROW EXECUTE FUNCTION public.tally_twister_ballots();