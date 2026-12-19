-- Keep the social profile platform catalog aligned with the application picker.
alter table public.profile_social_links
  drop constraint if exists profile_social_links_platform_check;

alter table public.profile_social_links
  add constraint profile_social_links_platform_check
  check (platform = any (array[
    'linkedin',
    'github',
    'portfolio',
    'behance',
    'dribbble',
    'x',
    'instagram',
    'facebook',
    'threads',
    'youtube',
    'medium',
    'stackoverflow',
    'website',
    'other'
  ]::text[]));
