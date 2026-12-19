-- FORSA Skill Intelligence: hierarchical bilingual catalogue, relation graph and admin-managed reference data.
create table if not exists public.skill_domains (
  id text primary key,
  name_en text not null,
  name_ar text,
  description_en text not null default '',
  sort_order integer not null default 0,
  source_status text not null default 'curated',
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.skill_categories (
  id text primary key,
  domain_id text not null references public.skill_domains(id) on update cascade on delete restrict,
  name_en text not null,
  name_ar text,
  sort_order integer not null default 0,
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.skill_catalog (
  id text primary key,
  domain_id text references public.skill_domains(id) on update cascade on delete set null,
  category_id text references public.skill_categories(id) on update cascade on delete set null,
  name_en text not null,
  name_ar text,
  aliases text[] not null default '{}',
  concept_type text not null default 'skill',
  source_status text not null default 'curated',
  source_ids jsonb not null default '[]'::jsonb,
  tags text[] not null default '{}',
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint skill_catalog_concept_type_check check (concept_type in ('skill','knowledge','ability','competency','tool','technology'))
);

create table if not exists public.skill_relations (
  source_skill_id text not null references public.skill_catalog(id) on update cascade on delete cascade,
  target_skill_id text not null references public.skill_catalog(id) on update cascade on delete cascade,
  relation_type text not null,
  weight numeric(5,4) not null default 0.5 check (weight >= 0 and weight <= 1),
  source text not null default 'curated',
  reviewed boolean not null default false,
  enabled boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (source_skill_id,target_skill_id,relation_type),
  constraint skill_relations_not_self check (source_skill_id <> target_skill_id),
  constraint skill_relations_type_check check (relation_type in ('part_of','related_to','requires_or_commonly_uses','commonly_used_with','prerequisite','advanced_to','alternative_to','specialization_of','progression'))
);

create table if not exists public.skill_roles (
  id text primary key,
  name_en text not null,
  name_ar text,
  active boolean not null default true,
  source text not null default 'curated',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.skill_role_skills (
  role_id text not null references public.skill_roles(id) on update cascade on delete cascade,
  skill_id text not null references public.skill_catalog(id) on update cascade on delete cascade,
  importance numeric(5,4) check (importance is null or (importance >= 0 and importance <= 1)),
  source text not null default 'curated',
  primary key (role_id,skill_id)
);

alter table public.profile_skills
  add column if not exists skill_id text references public.skill_catalog(id) on update cascade on delete set null,
  add column if not exists is_custom boolean not null default false;

create index if not exists skill_categories_domain_sort_idx on public.skill_categories(domain_id,sort_order,name_en);
create index if not exists skill_catalog_domain_category_idx on public.skill_catalog(domain_id,category_id) where active;
create index if not exists skill_catalog_name_en_idx on public.skill_catalog(lower(name_en)) where active;
create index if not exists skill_catalog_name_ar_idx on public.skill_catalog(lower(name_ar)) where active and name_ar is not null;
create index if not exists skill_catalog_aliases_gin_idx on public.skill_catalog using gin(aliases) where active;
create index if not exists skill_catalog_search_idx on public.skill_catalog using gin(to_tsvector('simple',coalesce(name_en,'') || ' ' || coalesce(name_ar,''))) where active;
create index if not exists skill_relations_source_idx on public.skill_relations(source_skill_id,enabled,weight desc);
create index if not exists skill_relations_target_idx on public.skill_relations(target_skill_id,enabled,weight desc);
create index if not exists skill_role_skills_skill_idx on public.skill_role_skills(skill_id);
create index if not exists profile_skills_skill_id_idx on public.profile_skills(skill_id) where skill_id is not null;

alter table public.skill_domains enable row level security;
alter table public.skill_categories enable row level security;
alter table public.skill_catalog enable row level security;
alter table public.skill_relations enable row level security;
alter table public.skill_roles enable row level security;
alter table public.skill_role_skills enable row level security;

drop policy if exists skill_domains_public_read on public.skill_domains;
create policy skill_domains_public_read on public.skill_domains for select to anon,authenticated using (active);
drop policy if exists skill_domains_admin_read on public.skill_domains;
create policy skill_domains_admin_read on public.skill_domains for select to authenticated using (forsa_private.has_admin_permission('catalog.manage'));
drop policy if exists skill_domains_admin_write on public.skill_domains;
create policy skill_domains_admin_write on public.skill_domains for all to authenticated using (forsa_private.has_admin_permission('catalog.manage')) with check (forsa_private.has_admin_permission('catalog.manage'));

drop policy if exists skill_categories_public_read on public.skill_categories;
create policy skill_categories_public_read on public.skill_categories for select to anon,authenticated using (active);
drop policy if exists skill_categories_admin_read on public.skill_categories;
create policy skill_categories_admin_read on public.skill_categories for select to authenticated using (forsa_private.has_admin_permission('catalog.manage'));
drop policy if exists skill_categories_admin_write on public.skill_categories;
create policy skill_categories_admin_write on public.skill_categories for all to authenticated using (forsa_private.has_admin_permission('catalog.manage')) with check (forsa_private.has_admin_permission('catalog.manage'));

drop policy if exists skill_catalog_public_read on public.skill_catalog;
create policy skill_catalog_public_read on public.skill_catalog for select to anon,authenticated using (active);
drop policy if exists skill_catalog_admin_read on public.skill_catalog;
create policy skill_catalog_admin_read on public.skill_catalog for select to authenticated using (forsa_private.has_admin_permission('catalog.manage'));
drop policy if exists skill_catalog_admin_write on public.skill_catalog;
create policy skill_catalog_admin_write on public.skill_catalog for all to authenticated using (forsa_private.has_admin_permission('catalog.manage')) with check (forsa_private.has_admin_permission('catalog.manage'));

drop policy if exists skill_relations_public_read on public.skill_relations;
create policy skill_relations_public_read on public.skill_relations for select to anon,authenticated using (enabled);
drop policy if exists skill_relations_admin_read on public.skill_relations;
create policy skill_relations_admin_read on public.skill_relations for select to authenticated using (forsa_private.has_admin_permission('catalog.manage'));
drop policy if exists skill_relations_admin_write on public.skill_relations;
create policy skill_relations_admin_write on public.skill_relations for all to authenticated using (forsa_private.has_admin_permission('catalog.manage')) with check (forsa_private.has_admin_permission('catalog.manage'));

drop policy if exists skill_roles_public_read on public.skill_roles;
create policy skill_roles_public_read on public.skill_roles for select to anon,authenticated using (active);
drop policy if exists skill_roles_admin_read on public.skill_roles;
create policy skill_roles_admin_read on public.skill_roles for select to authenticated using (forsa_private.has_admin_permission('catalog.manage'));
drop policy if exists skill_roles_admin_write on public.skill_roles;
create policy skill_roles_admin_write on public.skill_roles for all to authenticated using (forsa_private.has_admin_permission('catalog.manage')) with check (forsa_private.has_admin_permission('catalog.manage'));

drop policy if exists skill_role_skills_public_read on public.skill_role_skills;
create policy skill_role_skills_public_read on public.skill_role_skills for select to anon,authenticated using (true);
drop policy if exists skill_role_skills_admin_write on public.skill_role_skills;
create policy skill_role_skills_admin_write on public.skill_role_skills for all to authenticated using (forsa_private.has_admin_permission('catalog.manage')) with check (forsa_private.has_admin_permission('catalog.manage'));

grant select on public.skill_domains,public.skill_categories,public.skill_catalog,public.skill_relations,public.skill_roles,public.skill_role_skills to anon,authenticated;
grant insert,update,delete on public.skill_domains,public.skill_categories,public.skill_catalog,public.skill_relations,public.skill_roles,public.skill_role_skills to authenticated;

-- Preserve existing legacy skill catalogue entries without deleting or rewriting them.
insert into public.skill_catalog(id,name_en,aliases,concept_type,source_status,source_ids,active)
select 'legacy:'||id::text,name,'{}'::text[],'skill','legacy_catalog',
       jsonb_build_array(jsonb_build_object('source','catalog_entries','id',id::text)),enabled
from public.catalog_entries
where kind='skill'
on conflict (id) do nothing;

