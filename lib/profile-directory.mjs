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

const institutionRecognitionRank = status => ({officially_listed:4,admin_approved:3,directory_record:2,unverified:1})[status]||0;
const institutionNameKeys = record => [...new Set([record?.name_en,record?.name_ar,record?.name,...(record?.aliases||[])]
  .map(value=>normalizeDirectoryText(value).replace(/[^\p{L}\p{N}]+/gu,' ').trim())
  .filter(value=>value.length>=3)
  .map(value=>(record?.country_code||'')+':'+value))];

export function mergeInstitutionDirectoryRecords(records=[],limit=30) {
  const merged=[];
  const indexByKey=new Map();
  for(const record of records){
    if(!record?.name&&!record?.name_en)continue;
    const keys=institutionNameKeys(record);
    const existing=keys.map(key=>indexByKey.get(key)).find(Boolean);
    if(!existing){
      const entry={...record,aliases:[...(record.aliases||[])]};
      merged.push(entry);
      for(const key of keys)indexByKey.set(key,entry);
      continue;
    }
    const primary=institutionRecognitionRank(record.recognition_status)>institutionRecognitionRank(existing.recognition_status)?record:existing;
    const secondary=primary===record?existing:record;
    const preferredNames=new Set([primary.name,primary.name_en,primary.name_ar].filter(Boolean));
    const next={
      ...secondary,
      ...primary,
      id:primary.id||secondary.id,
      name:primary.name||secondary.name||primary.name_en||secondary.name_en,
      name_en:primary.name_en||secondary.name_en||primary.name||secondary.name,
      name_ar:primary.name_ar||secondary.name_ar||'',
      country_code:primary.country_code||secondary.country_code||'',
      country_name_en:primary.country_name_en||secondary.country_name_en||'',
      country_name_ar:primary.country_name_ar||secondary.country_name_ar||'',
      city:primary.city||secondary.city||'',
      website:primary.website||secondary.website||'',
      institution_logo_url:primary.institution_logo_url||secondary.institution_logo_url||'',
      source_id:primary.source_id||secondary.source_id||'',
      source_url:primary.source_url||secondary.source_url||'',
      ror:primary.ror||secondary.ror||'',
      aliases:[...new Set([...(primary.aliases||[]),...(secondary.aliases||[]),secondary.name,secondary.name_en,secondary.name_ar].filter(value=>value&&!preferredNames.has(value)))]
    };
    const index=merged.indexOf(existing);
    if(index>=0)merged[index]=next;
    for(const key of [...keys,...institutionNameKeys(next)])indexByKey.set(key,next);
  }
  return merged.slice(0,Math.max(1,Math.min(Number(limit)||30,100)));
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
