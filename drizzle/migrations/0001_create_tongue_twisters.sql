CREATE TABLE public.tongue_twisters (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  text text NOT NULL,
  char_count integer NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

GRANT ALL ON public.tongue_twisters TO service_role;

ALTER TABLE public.tongue_twisters ENABLE ROW LEVEL SECURITY;