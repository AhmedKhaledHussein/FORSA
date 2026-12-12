do $migration$
declare
  definition text;
  original text := '''employment_type'',e.employment_type,''start_date''';
  replacement text := '''employment_type'',e.employment_type,''skills_used'',e.skills_used,''start_date''';
begin
  definition := pg_get_functiondef('forsa_private.forsa_public_profile_data(text)'::regprocedure);
  if position('skills_used' in definition)>0 then
    return;
  end if;
  if position(original in definition)=0 then
    raise exception 'Could not locate the public experience payload for skills_used';
  end if;
  definition := replace(definition,original,replacement);
  execute definition;
end;
$migration$;
