-- Seed the verified Arab Open University - Egypt programme catalogue.
-- Institution identity: OpenAlex https://openalex.org/I4210126010 (Egypt).
-- Programme names are transcribed from the university's official admission pages.
create unique index if not exists institution_programs_source_program_degree_uidx
  on public.institution_programs (institution_source_id, lower(program_name), degree_level);

insert into public.institution_programs (
  institution_source_id,
  institution_name,
  country_code,
  program_name,
  program_name_ar,
  degree_level,
  source_url,
  verified,
  enabled
)
values
  ('https://openalex.org/I4210126010','Arab Open University - Egypt','EG','Business Studies (Accounting)','إدارة الأعمال - محاسبة','Bachelor','https://www.aou.edu.eg/admission/Pages/undergraduate-programs.aspx',true,true),
  ('https://openalex.org/I4210126010','Arab Open University - Egypt','EG','Business Studies (Finance with Microfinance)','إدارة الأعمال - التمويل والتمويل الأصغر','Bachelor','https://www.aou.edu.eg/admission/Pages/undergraduate-programs.aspx',true,true),
  ('https://openalex.org/I4210126010','Arab Open University - Egypt','EG','Business Studies (Human Resource Management)','إدارة الأعمال - إدارة الموارد البشرية','Bachelor','https://www.aou.edu.eg/admission/Pages/undergraduate-programs.aspx',true,true),
  ('https://openalex.org/I4210126010','Arab Open University - Egypt','EG','Business Studies (Management Information System)','إدارة الأعمال - نظم إدارة المعلومات','Bachelor','https://www.aou.edu.eg/admission/Pages/undergraduate-programs.aspx',true,true),
  ('https://openalex.org/I4210126010','Arab Open University - Egypt','EG','Business Studies (Management)','إدارة الأعمال - إدارة الأعمال','Bachelor','https://www.aou.edu.eg/admission/Pages/undergraduate-programs.aspx',true,true),
  ('https://openalex.org/I4210126010','Arab Open University - Egypt','EG','Business Studies (Marketing)','إدارة الأعمال - تسويق','Bachelor','https://www.aou.edu.eg/admission/Pages/undergraduate-programs.aspx',true,true),
  ('https://openalex.org/I4210126010','Arab Open University - Egypt','EG','BSc Hons in Information Technology and Computing (Artificial Intelligence)','بكالوريوس في تكنولوجيا المعلومات والحوسبة (الذكاء الاصطناعي)','Bachelor','https://www.aou.edu.eg/admission/Pages/undergraduate-programs.aspx',true,true),
  ('https://openalex.org/I4210126010','Arab Open University - Egypt','EG','BSc Hons in Information Technology and Computing (Computer Science)','بكالوريوس في تكنولوجيا المعلومات والحوسبة (علوم الكمبيوتر)','Bachelor','https://www.aou.edu.eg/admission/Pages/undergraduate-programs.aspx',true,true),
  ('https://openalex.org/I4210126010','Arab Open University - Egypt','EG','BSc Hons in Information Technology and Computing (Cybersecurity)','بكالوريوس في تكنولوجيا المعلومات والحوسبة (الأمن السيبراني)','Bachelor','https://www.aou.edu.eg/admission/Pages/undergraduate-programs.aspx',true,true),
  ('https://openalex.org/I4210126010','Arab Open University - Egypt','EG','BSc Hons in Information Technology and Computing (Data Science)','بكالوريوس في تكنولوجيا المعلومات والحوسبة (علوم البيانات)','Bachelor','https://www.aou.edu.eg/admission/Pages/undergraduate-programs.aspx',true,true),
  ('https://openalex.org/I4210126010','Arab Open University - Egypt','EG','BSc Hons in Information Technology and Computing (Web Development)','بكالوريوس في تكنولوجيا المعلومات والحوسبة (تطوير الويب)','Bachelor','https://www.aou.edu.eg/admission/Pages/undergraduate-programs.aspx',true,true),
  ('https://openalex.org/I4210126010','Arab Open University - Egypt','EG','BA Hons in English Language and Literature','بكالوريوس في اللغة الإنجليزية وآدابها','Bachelor','https://www.aou.edu.eg/admission/Pages/undergraduate-programs.aspx',true,true),
  ('https://openalex.org/I4210126010','Arab Open University - Egypt','EG','BA Hons in English Language, Literature and Translation','بكالوريوس في اللغة الإنجليزية وآدابها وترجمتها','Bachelor','https://www.aou.edu.eg/admission/Pages/undergraduate-programs.aspx',true,true),
  ('https://openalex.org/I4210126010','Arab Open University - Egypt','EG','Bachelor of Arts and Education - English language specialization','ليسانس الآداب والتربية - تخصص اللغة الإنجليزية','Bachelor','https://www.aou.edu.eg/admission/Pages/undergraduate-programs.aspx',true,true),
  ('https://openalex.org/I4210126010','Arab Open University - Egypt','EG','Bachelor degree in Childhood and Education','بكالوريوس الطفولة والتربية - تخصص رياض الأطفال','Bachelor','https://www.aou.edu.eg/admission/Pages/undergraduate-programs.aspx',true,true),
  ('https://openalex.org/I4210126010','Arab Open University - Egypt','EG','Bachelor of Science and Education - Math Specialization','بكالوريوس في العلوم والتربية - تخصص الرياضيات','Bachelor','https://www.aou.edu.eg/admission/Pages/undergraduate-programs.aspx',true,true),
  ('https://openalex.org/I4210126010','Arab Open University - Egypt','EG','Bachelor in Integrated Marketing Communication (IMC)','بكالوريوس الإعلام في الاتصالات التسويقية المتكاملة','Bachelor','https://www.aou.edu.eg/admission/Pages/undergraduate-programs.aspx',true,true),
  ('https://openalex.org/I4210126010','Arab Open University - Egypt','EG','Bachelor in Mass Communication Radio and TV (MRT)','بكالوريوس في الإعلام - برنامج الإعلام المرئي والمسموع','Bachelor','https://www.aou.edu.eg/admission/Pages/undergraduate-programs.aspx',true,true),
  ('https://openalex.org/I4210126010','Arab Open University - Egypt','EG','Bachelor in News Journalism (NJOUR)','بكالوريوس في الإعلام - برنامج الصحافة الإخبارية','Bachelor','https://www.aou.edu.eg/admission/Pages/undergraduate-programs.aspx',true,true),
  ('https://openalex.org/I4210126010','Arab Open University - Egypt','EG','BSc in Graphic and Multimedia Design Technology','بكالوريوس في تقنيات الوسائط المتعددة والتصميم الجرافيكي','Bachelor','https://www.aou.edu.eg/admission/Pages/undergraduate-programs.aspx',true,true),
  ('https://openalex.org/I4210126010','Arab Open University - Egypt','EG','BSc in Graphic and Multimedia Design Technology (Animation and Game Design)','','Bachelor','https://www.aou.edu.eg/admission/Pages/undergraduate-programs.aspx',true,true),
  ('https://openalex.org/I4210126010','Arab Open University - Egypt','EG','Masters in Business Administration (Finance)','ماجستير في إدارة الأعمال (المالية)','Master','https://www.aou.edu.eg/admission/pages/graduate-programs.aspx',true,true),
  ('https://openalex.org/I4210126010','Arab Open University - Egypt','EG','Masters in Business Administration (General)','ماجستير في إدارة الأعمال (عامة)','Master','https://www.aou.edu.eg/admission/pages/graduate-programs.aspx',true,true),
  ('https://openalex.org/I4210126010','Arab Open University - Egypt','EG','Masters in Business Administration (HRM)','ماجستير في إدارة الأعمال (إدارة الموارد البشرية)','Master','https://www.aou.edu.eg/admission/pages/graduate-programs.aspx',true,true),
  ('https://openalex.org/I4210126010','Arab Open University - Egypt','EG','MSc in Computing (Cyber Security and Forensics)','ماجستير في الحوسبة (الأمن السيبراني وتدقيق الجرائم الرقمية)','Master','https://www.aou.edu.eg/admission/pages/graduate-programs.aspx',true,true),
  ('https://openalex.org/I4210126010','Arab Open University - Egypt','EG','MA in English Literature','ماجستير في الأدب الإنجليزي','Master','https://www.aou.edu.eg/admission/pages/graduate-programs.aspx',true,true),
  ('https://openalex.org/I4210126010','Arab Open University - Egypt','EG','MA in Teaching English as a Foreign Language (TEFL)','ماجستير في تدريس اللغة الإنجليزية كلغة أجنبية (TEFL)','Master','https://www.aou.edu.eg/admission/pages/graduate-programs.aspx',true,true),
  ('https://openalex.org/I4210126010','Arab Open University - Egypt','EG','MA in Translation - Thesis','MA in Translation - Thesis','Master','https://www.aou.edu.eg/admission/pages/graduate-programs.aspx',true,true),
  ('https://openalex.org/I4210126010','Arab Open University - Egypt','EG','Master degree in Arab Media','ماجستير في الإعلام العربي','Master','https://www.aou.edu.eg/admission/pages/graduate-programs.aspx',true,true),
  ('https://openalex.org/I4210126010','Arab Open University - Egypt','EG','Investigative Journalism Diploma','دبلوم الصحافة الاستقصائية','Diploma','https://www.aou.edu.eg/admission/pages/graduate-programs.aspx',true,true),
  ('https://openalex.org/I4210126010','Arab Open University - Egypt','EG','Sports Media Diploma','دبلوم الإعلام الرياضي','Diploma','https://www.aou.edu.eg/admission/pages/graduate-programs.aspx',true,true)
on conflict do nothing;
