create or replace function public.forsa_enforce_three_featured_profile_skills()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $function$
declare
  featured_count integer;
begin
  if new.is_featured then
    perform pg_advisory_xact_lock(hashtextextended(new.user_id::text,0));
    select count(*) into featured_count
    from public.profile_skills s
    where s.user_id=new.user_id
      and s.is_featured
      and s.id is distinct from new.id;
    if featured_count >= 3 then
      raise exception 'You can feature up to three skills.' using errcode='23514';
    end if;
  end if;
  return new;
end;
$function$;
drop trigger if exists profile_skills_max_three_featured on public.profile_skills;
create trigger profile_skills_max_three_featured
before insert or update of is_featured,user_id on public.profile_skills
for each row execute function public.forsa_enforce_three_featured_profile_skills();
revoke all on function public.forsa_enforce_three_featured_profile_skills() from public,anon;
