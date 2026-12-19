import test from 'node:test';import assert from 'node:assert/strict';import {evaluate} from '../lib/matching.mjs';
test('mandatory mismatch overrides preference',()=>assert.equal(evaluate({country:'Egypt',preferred_category:'job'},{required_country:'France',category:'job'}).status,'Ineligible'));
test('missing is not eligible',()=>assert.equal(evaluate({},{required_country:'Egypt'}).status,'Potentially eligible'));
test('no evidence is insufficient',()=>assert.equal(evaluate({},{}).status,'Insufficient information'));
test('normalized structured match',()=>assert.equal(evaluate({country:' egypt '},{required_country:'Egypt'}).status,'Eligible (structured criteria only)'));

test('ineligible has no recommendation score',()=>{const r=evaluate({country:'Egypt',preferred_category:'job'},{required_country:'France',category:'job'});assert.equal(r.score,null);assert.equal(r.recommendable,false)});
test('missing weights are excluded and coverage exposed',()=>{const r=evaluate({preferred_category:'job'},{category:'job'});assert.equal(r.score,100);assert.equal(r.scoreCoverage,10)});
test('skills overlap is measured without duplicates',()=>{const r=evaluate({skills:'Python, SQL'},{required_skills:['Python','Python','Java']});assert.equal(r.breakdown.skills,50)});
test('mandatory structured rule rejects insufficient experience',()=>{const r=evaluate({experience_years:1},{eligibility_rules:[{field:'experience_years',operator:'gte',expected:2,mandatory:true}]});assert.equal(r.status,'Ineligible')});
test('unknown operator does not imply eligibility',()=>{const r=evaluate({country:'Egypt'},{eligibility_rules:[{field:'country',operator:'unsupported',expected:'Egypt',mandatory:true}]});assert.equal(r.status,'Potentially eligible')});
test('all missing components produce null score',()=>{const r=evaluate({},{});assert.equal(r.score,null);assert.equal(r.scoreCoverage,0)});
test('known zero experience is not missing',()=>{const r=evaluate({experience_years:0},{minimum_experience_years:2});assert.equal(r.breakdown.experience,0)});

test('custom matching weights are applied to scores',()=>{const r=evaluate({country:'Egypt',education_level:'Bachelor',major:'Computer Science',skills:'Python',languages:'English',experience_years:2,preferred_category:'job'},{required_country:'Egypt',required_education:'Bachelor',required_major:'Computer Science',required_skills:'Python',required_languages:'English',minimum_experience_years:1,category:'job'},{academic:100,eligibility:0,skills:0,language:0,experience:0,preferences:0});assert.equal(r.score,100);assert.equal(r.scoreCoverage,100)});
test('invalid custom weights fall back to the default weights',()=>{const a=evaluate({preferred_category:'job'},{category:'job'});const b=evaluate({preferred_category:'job'},{category:'job'},{academic:20,eligibility:20,skills:20,language:10,experience:10,preferences:10});assert.equal(b.score,a.score);assert.equal(b.scoreCoverage,a.scoreCoverage)});


test('multiple selected opportunity types drive preference matching',()=>{
 const r=evaluate({target_opportunity_types:['internship','scholarship']},{category:'internship'});
 assert.equal(r.breakdown.preferences,50);
});

test('target countries use ISO codes and compare with opportunity country names',()=>{
 const r=evaluate({target_countries:['EG','US']},{country:'Egypt'});
 assert.equal(r.breakdown.preferences,50);
});

test('target roles and interest areas contribute to the preference score',()=>{
 const r=evaluate({target_roles:['AI Engineer'],interest_areas:['Artificial Intelligence']},{title:'AI Engineer Internship',summary:'Artificial Intelligence research'});
 assert.equal(r.breakdown.preferences,100);
});

test('a selected category that does not match scores zero preference',()=>{
 const r=evaluate({target_opportunity_types:['job']},{category:'internship'});
 assert.equal(r.breakdown.preferences,0);
});


test('education history contributes to academic matching',()=>{
 const r=evaluate({education_history:[{degree_level:'Bachelor',field_of_study:'Computer Science'}]},{required_education:'Bachelor',required_major:'Computer Science'});
 assert.equal(r.breakdown.academic,100);
});
test('project technologies contribute to skill matching',()=>{
 const r=evaluate({skills:'Python',project_skills:['FastAPI','PostgreSQL']},{required_skills:['FastAPI','PostgreSQL']});
 assert.equal(r.breakdown.skills,85);
});
test('certifications and experience evidence contribute to skill matching',()=>{
 const r=evaluate({certification_terms:['AWS Certified Cloud Practitioner'],experience_terms:['Built and maintained Kubernetes clusters']},{required_skills:['AWS','Kubernetes']});
 assert.equal(r.breakdown.skills,68);
});
test('experience years are derived from non-overlapping experience history',()=>{
 const r=evaluate({experience_history:[{start_date:'2020-01-01',end_date:'2021-01-01'},{start_date:'2021-01-01',end_date:'2022-01-01'}]},{minimum_experience_years:2});
 assert.ok(r.experienceYears>=2);
 assert.equal(r.breakdown.experience,100);
});
test('mandatory major criteria read all education records',()=>{
 const r=evaluate({education_history:[{degree_level:'Bachelor',field_of_study:'Computer Science'}]},{eligibility_rules:[{field:'major',operator:'includes',expected:'Computer Science',mandatory:true}]});
 assert.equal(r.status,'Eligible (structured criteria only)');
});


test('skills explicitly linked to experience records contribute to skill matching',()=>{
 const r=evaluate({experience_history:[{role_title:'Cloud Engineer',skills_used:['Kubernetes','Docker']}]},{required_skills:['Kubernetes','Docker']});
 assert.equal(r.breakdown.skills,65);
});

test('conditions open to everyone never make a profile ineligible',()=>{
 const profile={country:'Egypt',education_level:'bachelor',major:'Law',skills:'Python'};
 const result=evaluate(profile,{category:'course',required_country:'All nationalities',required_education:'All learners',required_major:'Any major',required_skills:'Python'});
 assert.notEqual(result.status,'Ineligible');assert.equal(result.score,100);
 for(const open of ['Not specified','Beginner / No prerequisites','Students and non-students'])assert.equal(evaluate(profile,{required_education:open}).checks.length,0,open);
 assert.equal(evaluate(profile,{required_major:'Computer Science / IT recommended'}).checks.length,0);
 assert.equal(evaluate(profile,{required_major:'Computer Science'}).status,'Ineligible');
 assert.equal(evaluate(profile,{required_country:'Germany'}).status,'Ineligible');
 assert.equal(evaluate({country:'Albania'},{required_country:'Albania'}).checks[0].state,'met');
});
