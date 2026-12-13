-- Table privileges must complement RLS policies for the approved public directory.
-- Anonymous callers can read only approved rows through the public SELECT policy.
-- Authenticated callers remain constrained by owner/admin SELECT policies.
grant select on table public.institution_suggestions to anon, authenticated;
