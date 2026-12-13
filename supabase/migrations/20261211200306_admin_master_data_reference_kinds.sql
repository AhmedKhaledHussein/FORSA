-- Extend the canonical catalog with reusable education and skill reference data.
alter table public.catalog_entries
  drop constraint if exists catalog_entries_kind_check;

alter table public.catalog_entries
  add constraint catalog_entries_kind_check
  check (kind = any (array[
    'organization'::text,
    'country'::text,
    'source'::text,
    'category'::text,
    'skill'::text,
    'language'::text,
    'education_level'::text,
    'major'::text
  ]));
