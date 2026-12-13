-- Restrict admin SECURITY DEFINER RPCs to signed-in callers.
-- Each function still enforces its own database-backed permission check.
do $block$
declare
  r record;
begin
  for r in
    select p.proname, pg_get_function_identity_arguments(p.oid) as identity_args
    from pg_proc p
    join pg_namespace n on n.oid=p.pronamespace
    where n.nspname='public'
      and p.prosecdef
      and p.proname like 'forsa_admin_%'
  loop
    execute format(
      'revoke all on function public.%I(%s) from public, anon',
      r.proname,
      r.identity_args
    );
    execute format(
      'grant execute on function public.%I(%s) to authenticated',
      r.proname,
      r.identity_args
    );
  end loop;
end;
$block$;
