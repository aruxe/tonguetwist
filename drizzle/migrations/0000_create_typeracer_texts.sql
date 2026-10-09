CREATE TABLE public.typeracer_texts (
  tid integer PRIMARY KEY,
  author text,
  contributor text,
  language text,
  length integer,
  max_skill integer,
  min_skill integer,
  text text,
  title text,
  type text,
  fetched_ok boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT ALL ON public.typeracer_texts TO service_role;
ALTER TABLE public.typeracer_texts ENABLE ROW LEVEL SECURITY;