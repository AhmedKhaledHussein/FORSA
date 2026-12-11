alter table public.user_preferences drop constraint user_preferences_appearance_check;
alter table public.user_preferences add constraint user_preferences_appearance_check check(appearance in ('system','light','dark','purple'));
alter table public.user_preferences alter column appearance set default 'system';
