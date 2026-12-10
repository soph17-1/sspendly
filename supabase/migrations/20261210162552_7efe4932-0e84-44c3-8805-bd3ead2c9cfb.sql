REVOKE EXECUTE ON FUNCTION public.username_taken(text) FROM PUBLIC, anon, authenticated;
DROP FUNCTION IF EXISTS public.username_taken(text);