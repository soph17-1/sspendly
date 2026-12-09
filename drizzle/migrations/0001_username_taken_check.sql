CREATE OR REPLACE FUNCTION public.username_taken(name text)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.profiles WHERE lower(username) = lower(trim(name)))
$$;
GRANT EXECUTE ON FUNCTION public.username_taken(text) TO anon, authenticated;