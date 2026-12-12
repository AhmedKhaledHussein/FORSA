update public.user_preferences
set appearance = 'dark'
where appearance = 'purple';

alter table public.user_preferences
  drop constraint if exists user_preferences_appearance_check;

alter table public.user_preferences
  add constraint user_preferences_appearance_check
  check (appearance in ('system', 'light', 'dark'));

alter table public.user_preferences
  alter column appearance set default 'system';
