alter table public.profile_experiences
  add column if not exists skills_used text[] not null default '{}';
do $$ begin
  if not exists (select 1 from pg_constraint where conname='profile_experiences_skills_used_limit') then
    alter table public.profile_experiences add constraint profile_experiences_skills_used_limit
      check (cardinality(skills_used)<=50 and array_position(skills_used,null) is null);
  end if;
end $$;
