-- Additive migration; apply after forsa_mvp_foundation.sql in staging first.
begin;
alter table public.profiles add column if not exists languages text not null default '', add column if not exists experience_years integer check(experience_years between 0 and 80), add column if not exists graduation_year integer check(graduation_year between 1900 and 2200);
alter table public.opportunities add column if not exists required_major text not null default '', add column if not exists required_skills text not null default '', add column if not exists required_languages text not null default '', add column if not exists minimum_experience_years integer check(minimum_experience_years between 0 and 80), add column if not exists eligibility_rules jsonb not null default '[]'::jsonb check(jsonb_typeof(eligibility_rules)='array');
commit;
