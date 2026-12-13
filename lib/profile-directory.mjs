import egyptInstitutions from '../data/egypt-institutions.json' with { type: 'json' };
import countries from '../data/countries.json' with { type: 'json' };

export const normalizeDirectoryText = value => String(value || '').normalize('NFKC').toLocaleLowerCase().replace(/[\sـ]+/g, ' ').trim();

export function searchEgyptInstitutions(query = '', limit = 25) {
  const needle = normalizeDirectoryText(query);
  const matches = needle
    ? egyptInstitutions.filter(item => [item.name, item.name_ar, item.name_en, ...(item.aliases || [])].some(value => normalizeDirectoryText(value).includes(needle)))
    : egyptInstitutions;
  return matches.slice(0, Math.max(1, Math.min(Number(limit) || 25, 500)));
}

export function normalizeOpenAlexInstitution(item) {
  const country = countries.find(entry => entry.code === item.country_code);
  const id = String(item.id || '').split('/').pop();
  return {
    id: `OPENALEX:${id}`,
    source_id: item.id || '',
    name: item.display_name || '',
    name_en: item.display_name || '',
    name_ar: '',
    aliases: [...(item.display_name_alternatives || []), ...(item.display_name_acronyms || [])],
    country_code: item.country_code || '',
    country_name_en: country?.name_en || item.country_code || '',
    country_name_ar: country?.name_ar || country?.name_en || item.country_code || '',
    city: item.geo?.city || '',
    institution_type: 'university_or_college',
    ownership: 'unknown',
    classification: 'global_education_institution',
    recognition_status: 'directory_record',
    website: item.homepage_url || '',
    institution_logo_url: item.image_url || item.image_thumbnail_url || '',
    ror: item.ror || '',
    source: 'OpenAlex',
    source_url: item.id || 'https://openalex.org/institutions'
  };
}

export function normalizeApprovedInstitutionSuggestion(item) {
  const country=countries.find(entry=>entry.code===item?.country_code);
  return {
    id:'FORSA:'+String(item?.id||''),
    source_id:item?.id||'',
    name:item?.name||'',
    name_en:item?.name||'',
    name_ar:'',
    aliases:[],
    country_code:item?.country_code||'',
    country_name_en:country?.name_en||item?.country_code||'',
    country_name_ar:country?.name_ar||country?.name_en||item?.country_code||'',
    city:item?.city||'',
    institution_type:item?.institution_type||'other',
    ownership:item?.ownership||'unknown',
    classification:'custom',
    recognition_status:'admin_approved',
    website:item?.website||'',
    source:'FORSA reviewed community directory',
    source_url:item?.website||''
  };
}

export function normalizeRorInstitution(item) {
  const names=Array.isArray(item?.names)?item.names:[];
  const display=names.find(name=>name.types?.includes('ror_display'))?.value||names.find(name=>name.types?.includes('label'))?.value||names[0]?.value||'';
  const location=(item?.locations||[]).find(entry=>entry.geonames_details)||item?.locations?.[0]||{};
  const geo=location.geonames_details||{};
  const countryCode=geo.country_code||'';
  const country=countries.find(entry=>entry.code===countryCode);
  const nameTerms=[display,...names.map(name=>name.value)].filter(Boolean).join(' ').toLowerCase();
  const institutionType=/\bacademy\b/.test(nameTerms)?'academy':/\binstitute\b|\binstitut\b/.test(nameTerms)?'institute':'university';
  const website=(item?.links||[]).find(link=>link.type==='website')?.value||'';
  return {
    id:'ROR:'+String(item?.id||'').split('/').pop(),
    source_id:item?.id||'',
    name:display,
    name_en:display,
    name_ar:'',
    aliases:names.filter(name=>name.value&&name.value!==display).map(name=>name.value),
    country_code:countryCode,
    country_name_en:geo.country_name||country?.name_en||countryCode,
    country_name_ar:country?.name_ar||geo.country_name||countryCode,
    city:geo.name||'',
    institution_type:institutionType,
    ownership:'unknown',
    classification:'global_education_institution',
    recognition_status:'directory_record',
    website,
    ror:item?.id||'',
    source:'Research Organization Registry (ROR)',
    source_url:item?.id||'https://ror.org/'
  };
}

export function getInstitutionSourceLabel(record, ar = false) {
  if (record?.recognition_status === 'officially_listed') return ar ? 'مدرج رسميًا في دليل المجلس الأعلى للجامعات' : 'Officially listed by Egypt’s Supreme Council of Universities';
  if (record?.recognition_status === 'directory_record') return ar ? 'سجل دليل أكاديمي دولي — لا يثبت الاعتماد' : 'Global academic directory record — not proof of accreditation';
  return ar ? 'بيانات غير موثقة بعد' : 'Not yet verified';
}

export const PROFILE_DIRECTORY_SOURCES = Object.freeze({
  egypt: 'https://scu.eg/private-institutes/',
  egyptUniversities: 'https://scu.eg/accredited-private-universities/',
  openAlex: 'https://api.openalex.org/institutions',
  ror: 'https://api.ror.org/v2/organizations',
  whed: 'https://www.whed.net/'
});
