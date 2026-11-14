ALTER TABLE public.profiles ADD COLUMN newsletter_subscribed boolean NOT NULL DEFAULT false;
ALTER TABLE public.profiles ADD COLUMN terms_accepted boolean NOT NULL DEFAULT false;
CREATE OR REPLACE FUNCTION public.create_racer_profile() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
 INSERT INTO public.profiles(id, display_name, newsletter_subscribed, terms_accepted)
 VALUES (
  NEW.id,
  coalesce(nullif(left(trim(NEW.raw_user_meta_data->>'display_name'), 40), ''), 'Racer'),
  coalesce((NEW.raw_user_meta_data->>'newsletter_subscribed')::boolean, false),
  coalesce((NEW.raw_user_meta_data->>'terms_accepted')::boolean, false)
 );
 RETURN NEW;
END;
$$;