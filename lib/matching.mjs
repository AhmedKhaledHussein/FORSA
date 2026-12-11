const norm=x=>String(x||'').trim().toLowerCase();
export function evaluate(profile,op){
 const checks=[['Country',op.required_country,profile?.country],['Education',op.required_education,profile?.education_level]].filter(x=>norm(x[1])).map(([label,expected,actual])=>({label,expected,state:!norm(actual)?'unknown':norm(actual)===norm(expected)?'met':'unmet'}));
 const status=checks.some(x=>x.state==='unmet')?'Ineligible':checks.some(x=>x.state==='unknown')?'Potentially eligible':checks.length?'Eligible (structured criteria only)':'Insufficient information';
 const known=checks.filter(x=>x.state!=='unknown');
 const coverage=checks.length?Math.round(100*known.length/checks.length):0;
 const preferred=norm(profile?.preferred_category);
 return {status,checks,coverage,score:preferred?Math.round(100*(preferred===norm(op.category)?1:0)):null};
}
