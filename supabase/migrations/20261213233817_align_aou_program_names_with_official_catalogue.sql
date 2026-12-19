-- Align the seeded Arab Open University programme labels with the exact official catalogue titles.
update public.institution_programs
set program_name = 'Bachelor of Arts and Education – English language specialization',
    program_name_ar = 'ليسانس الآداب والتربية - تخصص اللغة الإنجليزية'
where institution_source_id = 'https://openalex.org/I4210126010'
  and program_name = 'Bachelor of Arts and Education - English language specialization';

update public.institution_programs
set program_name = 'Bachelor’s degree in Childhood and Education',
    program_name_ar = 'بكالوريوس الطفولة والتربية'
where institution_source_id = 'https://openalex.org/I4210126010'
  and program_name = 'Bachelor degree in Childhood and Education';

update public.institution_programs
set program_name = 'Bachelor’s Program of Science and Education-Math Specialization',
    program_name_ar = 'بكالوريوس العلوم والتربية - تخصص الرياضيات'
where institution_source_id = 'https://openalex.org/I4210126010'
  and program_name = 'Bachelor of Science and Education - Math Specialization';

update public.institution_programs
set program_name = 'BSc inGraphic and Multimedia Design Technology. (Animation and Game Design)'
where institution_source_id = 'https://openalex.org/I4210126010'
  and program_name = 'BSc in Graphic and Multimedia Design Technology (Animation and Game Design)';

update public.institution_programs
set program_name = 'Master’s degree in Arab Media',
    program_name_ar = 'ماجستير في الإعلام العربي'
where institution_source_id = 'https://openalex.org/I4210126010'
  and program_name = 'Master degree in Arab Media';
