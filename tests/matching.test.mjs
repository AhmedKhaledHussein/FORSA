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
