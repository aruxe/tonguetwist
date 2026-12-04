CREATE TABLE public.twister_submissions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  text text NOT NULL CHECK (char_length(text) BETWEEN 10 AND 500),
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT ON public.twister_submissions TO authenticated;
GRANT ALL ON public.twister_submissions TO service_role;
ALTER TABLE public.twister_submissions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Submit own twisters" ON public.twister_submissions FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Read own submissions" ON public.twister_submissions FOR SELECT TO authenticated USING (auth.uid() = user_id);