do $migration$
declare
  definition text;
  original text := $old$'full_name',p.full_name$old$;
  replacement text := $new$'full_name',case when 'overview'=any(coalesce(p.public_profile_sections,'{}')) then p.full_name else null end$new$;
begin
  definition := pg_get_functiondef('forsa_private.forsa_public_profile_data(text)'::regprocedure);
  if position(replacement in definition)>0 then
    return;
  end if;
  if position(original in definition)=0 then
    raise exception 'Could not locate the public profile name payload for overview visibility';
  end if;
  definition := replace(definition,original,replacement);
  execute definition;
end;
$migration$;
