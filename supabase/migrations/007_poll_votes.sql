-- Migration 007: one vote per voter per poll + atomic increment

CREATE TABLE IF NOT EXISTS public.poll_votes (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  poll_id UUID REFERENCES public.offer_polls(id) ON DELETE CASCADE NOT NULL,
  option_id UUID REFERENCES public.poll_options(id) ON DELETE CASCADE NOT NULL,
  voter_hash TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT now() NOT NULL,
  UNIQUE (poll_id, voter_hash)
);

ALTER TABLE public.poll_votes ENABLE ROW LEVEL SECURITY;

-- Only the service role (API route) touches vote records.
REVOKE ALL ON public.poll_votes FROM anon, authenticated;
GRANT ALL ON public.poll_votes TO service_role;

CREATE OR REPLACE FUNCTION public.increment_poll_option(p_option_id UUID, p_poll_id UUID)
RETURNS INTEGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  new_votes INTEGER;
BEGIN
  UPDATE public.poll_options
    SET votes = votes + 1
    WHERE id = p_option_id AND poll_id = p_poll_id
    RETURNING votes INTO new_votes;
  RETURN new_votes;
END;
$$;

REVOKE ALL ON FUNCTION public.increment_poll_option(UUID, UUID) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.increment_poll_option(UUID, UUID) TO service_role;
