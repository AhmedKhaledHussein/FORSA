import countries from '../data/countries.json' with { type: 'json' };

// Wording that asks for nothing ("All nationalities", "Not specified", "Beginner / No
// prerequisites", "... recommended") is not a condition to compare with a profile.
const openToAll = value => /^(all|any|open to all|everyone|not specified|beginner|students and non-students)\b|no prerequisites|\brecommended\b|^(كل|جميع|أي|غير محدد)(\s|$)/i.test(String(value ?? '').trim());
const norm = value => typeof value === 'string' ? value.trim().toLowerCase() : '';
const list = value => (Array.isArray(value) ? value : typeof value === 'string' ? value.split(/[,;\n،|/]/) : []).map(norm).filter(Boolean);
const countryByCode = new Map(countries.map(country => [country.code.toLowerCase(), norm(country.name_en)]));
const countryByName = new Map(countries.flatMap(country => [[norm(country.name_en), norm(country.name_en)], [norm(country.name_ar), norm(country.name_en)]]));
export const WEIGHTS = Object.freeze({academic:25,eligibility:25,skills:20,language:10,experience:10,preferences:10});
export const SCORE_VERSION = '2.3';

export function normalizeWeights(weights=WEIGHTS){
 const normalized={};
 for(const key of Object.keys(WEIGHTS)){
  const value=Number(weights?.[key]);
  if(!Number.isFinite(value)||value<0||value>100)return WEIGHTS;
  normalized[key]=value;
 }
 const total=Object.values(normalized).reduce((sum,value)=>sum+value,0);
 return Math.abs(total-100)<0.001?normalized:WEIGHTS;
}
function exact(expected,actual){
 if(!norm(expected)||!norm(actual))return null;
 return norm(expected)===norm(actual)?100:0;
}
function overlap(expected,actual){
 const e=[...new Set(list(expected))],a=new Set(list(actual));
 return e.length&&a.size?100*e.filter(value=>a.has(value)).length/e.length:null;
}
function numericFit(expected,actual){
 if(expected==null||actual==null||expected===''||actual==='')return null;
 const wanted=Number(expected),available=Number(actual);
 if(!Number.isFinite(wanted)||!Number.isFinite(available)||wanted<0||available<0)return null;
 return available>=wanted?100:Math.round(100*available/wanted);
}
function normalizeCountry(value){
 const key=norm(value);
 return countryByCode.get(key)||countryByName.get(key)||key;
}
function matchesTerm(expected,values){
 const needle=norm(expected);
 if(!needle)return null;
 const candidates=(Array.isArray(values)?values:[values]).filter(value=>typeof value==='string'&&value.trim()).map(norm);
 if(!candidates.length)return null;
 return candidates.some(value=>value===needle||value.includes(needle)||needle.includes(value))?100:0;
}
function educationValues(profile,field){
 const key=field==='education_level'?'degree_level':'field_of_study';
 const history=Array.isArray(profile.education_history)?profile.education_history:[];
 const values=history.map(item=>item?.[key]).filter(Boolean);
 const legacy=field==='education_level'?profile.education_level:profile.major;
 if(legacy)values.push(legacy);
 return [...new Set(values.map(norm).filter(Boolean))];
}
function deriveExperienceYears(history){
 if(!Array.isArray(history)||!history.length)return 0;
 const intervals=history.map(item=>{
  if(!item?.start_date)return null;
  const start=new Date(item.start_date).getTime();
  const end=new Date(item.is_current?Date.now():(item.end_date||item.start_date)).getTime();
  return Number.isFinite(start)&&Number.isFinite(end)&&end>=start?[start,end]:null;
 }).filter(Boolean).sort((a,b)=>a[0]-b[0]);
 if(!intervals.length)return 0;
 let total=0,start=intervals[0][0],end=intervals[0][1];
 for(const interval of intervals.slice(1)){
  if(interval[0]<=end){end=Math.max(end,interval[1]);continue;}
  total+=end-start;start=interval[0];end=interval[1];
 }
 total+=end-start;
 return Math.round(total/(365.2425*24*60*60*1000)*10)/10;
}
function effectiveExperienceYears(profile){
 const declared=Number(profile.experience_years);
 const hasDeclared=profile.experience_years!==null&&profile.experience_years!==undefined&&profile.experience_years!==''&&Number.isFinite(declared)&&declared>=0;
 const derived=deriveExperienceYears(profile.experience_history);
 return hasDeclared?Math.max(declared,derived):derived;
}
function skillFit(profile,op){
 const required=[...new Set(list(op.required_skills))];
 if(!required.length)return null;
 const direct=new Set(list(profile.skills));
 const project=new Set(list(profile.project_skills));
 const experienceCorpus=[...(Array.isArray(profile.experience_terms)?profile.experience_terms:[]),...(Array.isArray(profile.experience_history)?profile.experience_history.flatMap(item=>item?.skills_used||[]):[])].map(norm).filter(Boolean).join(' ');
 const certificationCorpus=[...(Array.isArray(profile.certification_terms)?profile.certification_terms:[])].map(norm).filter(Boolean).join(' ');
 const scores=required.map(skill=>{
  if(direct.has(skill))return 100;
  if(project.has(skill))return 85;
  if(certificationCorpus.includes(skill))return 70;
  if(experienceCorpus.includes(skill))return 65;
  return 0;
 });
 return Math.round(scores.reduce((sum,value)=>sum+value,0)/scores.length);
}
function preferenceFit(profile,op){
 const categoryScore=overlap(profile.target_opportunity_types,[op.category]) ?? exact(op.category,profile.preferred_category);
 const countryTargets=list(profile.target_countries).map(normalizeCountry);
 const countryScore=overlap(countryTargets,[normalizeCountry(op.country),normalizeCountry(op.country_code)]);
 const roleScore=textOverlap(profile.target_roles,[op.title,op.summary,op.organization,op.category]);
 const interestScore=textOverlap(profile.interest_areas,[op.title,op.summary,op.organization,op.category]);
 const workModeScore=textOverlap(profile.preferred_work_modes,[op.work_mode,op.work_arrangement,op.work_type,op.location_type,op.summary]);
 const scores=[categoryScore,countryScore,roleScore,interestScore,workModeScore].filter(value=>value!==null);
 return scores.length?Math.round(scores.reduce((sum,value)=>sum+value,0)/scores.length):null;
}
function textOverlap(expected,actualValues){
 const terms=[...new Set(list(expected))];
 const corpus=actualValues.filter(value=>typeof value==='string'&&value.trim()).map(norm).join(' ');
 if(!terms.length||!corpus)return null;
 return Math.round(100*terms.filter(term=>corpus.includes(term)).length/terms.length);
}
function actualForRule(field,profile){
 if(field==='education_level')return educationValues(profile,'education_level');
 if(field==='major')return educationValues(profile,'major');
 if(field==='experience_years')return effectiveExperienceYears(profile);
 if(field==='graduation_year'){
  const years=(Array.isArray(profile.education_history)?profile.education_history:[]).map(item=>Number(item.end_year)).filter(Number.isFinite);
  if(Number.isFinite(Number(profile.graduation_year)))years.push(Number(profile.graduation_year));
  return years.length?Math.max(...years):null;
 }
 if(field==='country')return profile.country_code||profile.country;
 if(field==='institution_name')return [profile.institution_name,...(profile.education_history||[]).map(item=>item.institution_name)];
 if(field==='institution_country_code')return [profile.institution_country_code,...(profile.education_history||[]).map(item=>item.institution_country_code)];
 if(field==='institution_classification')return [profile.institution_classification,...(profile.education_history||[]).map(item=>item.institution_classification)];
 if(field==='institution_ownership')return [profile.institution_ownership,...(profile.education_history||[]).map(item=>item.institution_ownership)];
 if(field==='languages')return profile.languages;
 if(field==='skills')return profile.skills;
 return profile[field];
}
export function evaluate(profile={},op={},weights=WEIGHTS){
 profile=profile??{};op=op??{};
 const activeWeights=normalizeWeights(weights);
 const checks=[];
 if(norm(op.required_country)&&!openToAll(op.required_country)){
  const actual=normalizeCountry(profile.country_code||profile.country);
  const expected=normalizeCountry(op.required_country);
  checks.push({label:'Country',expected:op.required_country,state:!actual?'unknown':actual===expected?'met':'unmet'});
 }
 if(norm(op.required_education)&&!openToAll(op.required_education)){
  const values=educationValues(profile,'education_level');
  checks.push({label:'Education',expected:op.required_education,state:!values.length?'unknown':matchesTerm(op.required_education,values)===100?'met':'unmet'});
 }
 if(norm(op.required_major)&&!openToAll(op.required_major)){
  const values=educationValues(profile,'major');
  checks.push({label:'Major',expected:op.required_major,state:!values.length?'unknown':matchesTerm(op.required_major,values)===100?'met':'unmet'});
 }
 const rules=Array.isArray(op.eligibility_rules)?op.eligibility_rules:[];
 const allowed=new Set(['country','education_level','major','languages','skills','experience_years','graduation_year','user_type','institution_name','institution_country_code','institution_classification','institution_ownership']);
 for(const rule of rules){
  if(!rule||rule.mandatory!==true)continue;
  const actual=allowed.has(rule.field)?actualForRule(rule.field,profile):undefined;
  const expected=rule.expected;
  let value=null;
  if(rule.operator==='eq'){
   if(Array.isArray(actual))value=actual.length?Math.max(...actual.map(item=>exact(expected,String(item))??0)):null;
   else value=exact(expected,actual);
  }
  if(rule.operator==='includes'&&norm(expected)){
   const actualValues=Array.isArray(actual)?actual:list(actual);
   value=actualValues.length?matchesTerm(expected,actualValues):null;
  }
  if(rule.operator==='gte'&&typeof expected==='number')value=numericFit(expected,actual);
  checks.push({label:typeof rule.field==='string'?rule.field:'Unknown rule',expected,state:value===null?'unknown':value===100?'met':'unmet'});
 }
 const known=checks.filter(item=>item.state!=='unknown');
 const status=checks.some(item=>item.state==='unmet')?'Ineligible':checks.some(item=>item.state==='unknown')?'Potentially eligible':checks.length?'Eligible (structured criteria only)':'Insufficient information';
 const coverage=checks.length?Math.round(100*known.length/checks.length):0;
 const academicParts=[openToAll(op.required_education)?null:matchesTerm(op.required_education,educationValues(profile,'education_level')),openToAll(op.required_major)?null:matchesTerm(op.required_major,educationValues(profile,'major'))].filter(value=>value!==null);
 const experienceYears=effectiveExperienceYears(profile);
 const breakdown={
  academic:academicParts.length?academicParts.reduce((sum,value)=>sum+value,0)/academicParts.length:null,
  eligibility:known.length?100*known.filter(item=>item.state==='met').length/known.length:null,
  skills:skillFit(profile,op),
  language:overlap(op.required_languages,profile.languages),
  experience:numericFit(op.minimum_experience_years,experienceYears),
  preferences:preferenceFit(profile,op)
 };
 const used=Object.keys(activeWeights).filter(key=>breakdown[key]!==null);
 const scoreCoverage=used.reduce((sum,key)=>sum+activeWeights[key],0);
 const score=status==='Ineligible'||!scoreCoverage?null:Math.round(used.reduce((sum,key)=>sum+activeWeights[key]*breakdown[key],0)/scoreCoverage);
 return {status,checks,coverage,score,scoreCoverage,breakdown,experienceYears,scoreVersion:SCORE_VERSION,recommendable:status!=='Ineligible'&&score!==null};
}
