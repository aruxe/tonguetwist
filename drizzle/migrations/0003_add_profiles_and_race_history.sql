CREATE TABLE public.profiles (
 id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
 display_name text NOT NULL DEFAULT 'Racer' CHECK (char_length(trim(display_name)) BETWEEN 1 AND 40),
 created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, UPDATE ON public.profiles TO authenticated;
GRANT ALL ON public.profiles TO service_role;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Read own profile" ON public.profiles FOR SELECT TO authenticated USING (auth.uid() = id);
CREATE POLICY "Update own profile" ON public.profiles FOR UPDATE TO authenticated USING (auth.uid() = id) WITH CHECK (auth.uid() = id);
CREATE FUNCTION public.create_racer_profile() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
 INSERT INTO public.profiles(id, display_name) VALUES (NEW.id, coalesce(nullif(left(trim(NEW.raw_user_meta_data->>'display_name'), 40), ''), 'Racer'));
 RETURN NEW;
END;
$$;
REVOKE ALL ON FUNCTION public.create_racer_profile() FROM PUBLIC, anon, authenticated;
CREATE TRIGGER create_racer_profile_after_signup AFTER INSERT ON auth.users FOR EACH ROW EXECUTE FUNCTION public.create_racer_profile();
INSERT INTO public.profiles(id, display_name) SELECT id, coalesce(nullif(left(trim(raw_user_meta_data->>'display_name'), 40), ''), 'Racer') FROM auth.users ON CONFLICT (id) DO NOTHING;
CREATE TABLE public.race_results (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
 race_key text NOT NULL CHECK (char_length(race_key) BETWEEN 1 AND 160),
 twister_text text NOT NULL CHECK (char_length(twister_text) BETWEEN 1 AND 10000),
 word_count integer NOT NULL CHECK (word_count BETWEEN 1 AND 2000),
 elapsed_ms integer NOT NULL CHECK (elapsed_ms BETWEEN 1 AND 86400000),
 wpm integer NOT NULL CHECK (wpm BETWEEN 0 AND 10000),
 accuracy numeric NOT NULL CHECK (accuracy BETWEEN 0 AND 100),
 placement integer NOT NULL CHECK (placement BETWEEN 1 AND 5),
 player_count integer NOT NULL CHECK (player_count BETWEEN 2 AND 5 AND placement <= player_count),
 finished_at timestamptz NOT NULL DEFAULT now(),
 UNIQUE (user_id, race_key)
);
GRANT SELECT, INSERT ON public.race_results TO authenticated;
GRANT ALL ON public.race_results TO service_role;
ALTER TABLE public.race_results ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Read own race results" ON public.race_results FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Save own race results" ON public.race_results FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE INDEX race_results_owner_date ON public.race_results(user_id, finished_at DESC);
CREATE FUNCTION public.my_race_averages() RETURNS TABLE (race_count bigint, average_wpm numeric, average_accuracy numeric, average_time_ms numeric, best_wpm integer, wins bigint)
LANGUAGE sql STABLE SECURITY INVOKER SET search_path = public AS $$
 SELECT count(*), coalesce(round(avg(wpm), 1), 0), coalesce(round(avg(accuracy), 1), 0), coalesce(round(avg(elapsed_ms), 0), 0), coalesce(max(wpm), 0), count(*) FILTER (WHERE placement = 1)
 FROM public.race_results WHERE user_id = auth.uid();
$$;
REVOKE ALL ON FUNCTION public.my_race_averages() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.my_race_averages() TO authenticated, service_role;