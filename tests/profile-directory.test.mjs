import test from 'node:test';
import assert from 'node:assert/strict';
import countries from '../data/countries.json' with { type: 'json' };
import egyptInstitutions from '../data/egypt-institutions.json' with { type: 'json' };
import { normalizeDirectoryText, searchEgyptInstitutions, normalizeOpenAlexInstitution, normalizeRorInstitution, normalizeApprovedInstitutionSuggestion, mergeInstitutionDirectoryRecords, getInstitutionSourceLabel } from '../lib/profile-directory.mjs';

test('country directory contains the ISO country list in Arabic and English', () => {
  assert.equal(countries.length, 249);
  assert.ok(countries.every(country => country.code.length === 2 && country.name_en && country.name_ar));
});

test('Egypt directory contains official universities, institutes and academies', () => {
  assert.ok(egyptInstitutions.length >= 280);
  assert.ok(egyptInstitutions.some(item => item.classification === 'public_university'));
  assert.ok(egyptInstitutions.some(item => item.classification === 'national_university'));
  assert.ok(egyptInstitutions.some(item => item.classification === 'private_university'));
  assert.ok(egyptInstitutions.some(item => item.classification === 'private_higher_institute'));
  assert.ok(egyptInstitutions.some(item => item.classification === 'private_academy'));
  assert.ok(searchEgyptInstitutions('', 500).some(item => item.institution_type === 'academy'));
  assert.ok(searchEgyptInstitutions('', 500).some(item => item.institution_type === 'institute'));
  assert.ok(egyptInstitutions.every(item => item.country_code === 'EG' && item.recognition_status === 'officially_listed'));
});

test('Egypt institution search supports Arabic, English and aliases', () => {
  assert.ok(searchEgyptInstitutions('جامعة القاهرة').some(item => item.name_en === 'Cairo University'));
  assert.ok(searchEgyptInstitutions('Cairo University').some(item => item.name_ar === 'جامعة القاهرة'));
  assert.ok(searchEgyptInstitutions('Helwan University').some(item => item.aliases?.includes('Helwan University')));
  assert.equal(normalizeDirectoryText('  جامعة   القاهرةـ '), 'جامعة القاهرة');
});

test('OpenAlex records are explicitly marked as discovery records, not accreditation', () => {
  const record = normalizeOpenAlexInstitution({id:'https://openalex.org/I123',display_name:'Example University',country_code:'US',type:'education',homepage_url:'https://example.edu',ror:'https://ror.org/abc',geo:{city:'Boston'}});
  assert.equal(record.id, 'OPENALEX:I123');
  assert.equal(record.ownership, 'unknown');
  assert.equal(record.recognition_status, 'directory_record');
  assert.match(getInstitutionSourceLabel(record, true), /لا يثبت الاعتماد/);
});


test('ROR records normalize global education institutions without inventing ownership',()=>{
 const record=normalizeRorInstitution({
  id:'https://ror.org/012345678',
  types:['education'],
  names:[{value:'Example Institute of Technology',types:['ror_display']},{value:'EIT',types:['acronym']}],
  locations:[{geonames_details:{country_code:'US',country_name:'United States',name:'Boston'}}],
  links:[{type:'website',value:'https://example.edu'}]
 });
 assert.equal(record.name,'Example Institute of Technology');
 assert.equal(record.country_code,'US');
 assert.equal(record.institution_type,'institute');
 assert.equal(record.ownership,'unknown');
 assert.equal(record.recognition_status,'directory_record');
 assert.equal(record.source,'Research Organization Registry (ROR)');
});


test('FORSA-approved institution submissions enter the searchable directory without claiming official accreditation',()=>{
 const record=normalizeApprovedInstitutionSuggestion({id:'123',name:'Example Academy',country_code:'EG',city:'Cairo',institution_type:'academy',ownership:'private',website:'https://example.edu'});
 assert.equal(record.name,'Example Academy');
 assert.equal(record.country_code,'EG');
 assert.equal(record.institution_type,'academy');
 assert.equal(record.ownership,'private');
 assert.equal(record.recognition_status,'admin_approved');
 assert.equal(record.classification,'custom');
});


test('official local institution records are enriched with global logos and websites without losing official status',()=>{
 const official={
  id:'EG:1',name:'جامعة القاهرة',name_ar:'جامعة القاهرة',name_en:'Cairo University',country_code:'EG',
  recognition_status:'officially_listed',classification:'public_university',ownership:'public',source:'Egypt official directory'
 };
 const global=normalizeOpenAlexInstitution({
  id:'https://openalex.org/I123456',display_name:'Cairo University',country_code:'EG',
  homepage_url:'https://cu.edu.eg',image_url:'https://cu.edu.eg/logo.png',geo:{city:'Giza'}
 });
 const [merged]=mergeInstitutionDirectoryRecords([official,global],20);
 assert.equal(merged.id,'EG:1');
 assert.equal(merged.recognition_status,'officially_listed');
 assert.equal(merged.classification,'public_university');
 assert.equal(merged.name_ar,'جامعة القاهرة');
 assert.equal(merged.institution_logo_url,'https://cu.edu.eg/logo.png');
 assert.equal(merged.website,'https://cu.edu.eg');
 assert.equal(merged.source_id,'https://openalex.org/I123456');
 assert.equal(merged.city,'Giza');
});

test('institution directory merging does not collapse same-name institutions from different countries',()=>{
 const first={id:'A',name:'Central University',name_en:'Central University',country_code:'US',recognition_status:'directory_record'};
 const second={id:'B',name:'Central University',name_en:'Central University',country_code:'GB',recognition_status:'directory_record'};
 const merged=mergeInstitutionDirectoryRecords([first,second],20);
 assert.equal(merged.length,2);
 assert.deepEqual(merged.map(item=>item.country_code),['US','GB']);
});
