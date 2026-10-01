CREATE TABLE public.keyterms (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  term text NOT NULL CHECK (char_length(term) BETWEEN 1 AND 100),
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT INSERT ON public.keyterms TO anon, authenticated;
GRANT ALL ON public.keyterms TO service_role;
ALTER TABLE public.keyterms ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Anyone can report a word" ON public.keyterms FOR INSERT TO anon, authenticated WITH CHECK (char_length(term) BETWEEN 1 AND 100);