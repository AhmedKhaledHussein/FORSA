const norm = x => typeof x === 'string' ? x.trim().toLowerCase() : '';
const list = x => (Array.isArray(x) ? x : typeof x === 'string' ? x.split(/[,;\n،]/) : []).map(norm).filter(Boolean);
export const WEIGHTS = Object.freeze({academic:25,eligibility:25,skills:20,language:10,experience:10,preferences:10});
export const SCORE_VERSION = '2.1';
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
 return e.length&&a.size?100*e.filter(x=>a.has(x)).length/e.length:null;
}
function numericFit(expected,actual){
 if(expected==null||actual==null||expected===''||actual==='')return null;
 if(typeof expected!=='number'||typeof actual!=='number'||!Number.isFinite(expected)||!Number.isFinite(actual)||expected<0||actual<0)return null;
 return actual>=expected?100:Math.round(100*actual/expected);
}
export function evaluate(profile={},op={},weights=WEIGHTS){
 profile=profile??{};op=op??{};
 const activeWeights=normalizeWeights(weights);
 const checks=[['Country',op.required_country,profile.country],['Education',op.required_education,profile.education_level]].filter(x=>norm(x[1])).map(([label,expected,actual])=>({label,expected,state:!norm(actual)?'unknown':norm(actual)===norm(expected)?'met':'unmet'}));
 const rules=Array.isArray(op.eligibility_rules)?op.eligibility_rules:[];
 const allowed=new Set(['country','education_level','major','languages','skills','experience_years','graduation_year']);
 for(const rule of rules){
  if(!rule||rule.mandatory!==true)continue;
  const actual=allowed.has(rule.field)?profile[rule.field]:undefined;
  const expected=rule.expected;
  let value=null;
  if(rule.operator==='eq')value=exact(expected,actual);
  if(rule.operator==='includes'&&norm(expected)&&list(actual).length)value=list(actual).includes(norm(expected))?100:0;
  if(rule.operator==='gte'&&typeof expected==='number'&&typeof actual==='number'&&Number.isFinite(expected)&&Number.isFinite(actual))value=actual>=expected?100:0;
  checks.push({label:typeof rule.field==='string'?rule.field:'Unknown rule',expected,state:value===null?'unknown':value===100?'met':'unmet'});
 }
 const known=checks.filter(x=>x.state!=='unknown');
 const status=checks.some(x=>x.state==='unmet')?'Ineligible':checks.some(x=>x.state==='unknown')?'Potentially eligible':checks.length?'Eligible (structured criteria only)':'Insufficient information';
 const coverage=checks.length?Math.round(100*known.length/checks.length):0;
 const academicParts=[exact(op.required_education,profile.education_level),exact(op.required_major,profile.major)].filter(x=>x!==null);
 const breakdown={
  academic:academicParts.length?academicParts.reduce((a,b)=>a+b,0)/academicParts.length:null,
  eligibility:known.length?100*known.filter(x=>x.state==='met').length/known.length:null,
  skills:overlap(op.required_skills,profile.skills),
  language:overlap(op.required_languages,profile.languages),
  experience:numericFit(op.minimum_experience_years,profile.experience_years),
  preferences:exact(op.category,profile.preferred_category)
 };
 const used=Object.keys(activeWeights).filter(k=>breakdown[k]!==null);
 const scoreCoverage=used.reduce((sum,k)=>sum+activeWeights[k],0);
 const score=status==='Ineligible'||!scoreCoverage?null:Math.round(used.reduce((sum,k)=>sum+activeWeights[k]*breakdown[k],0)/scoreCoverage);
 return {status,checks,coverage,score,scoreCoverage,breakdown,scoreVersion:SCORE_VERSION,recommendable:status!=='Ineligible'&&score!==null};
}
