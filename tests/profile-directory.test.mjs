import test from 'node:test';
import assert from 'node:assert/strict';
import countries from '../data/countries.json' with { type: 'json' };
import egyptInstitutions from '../data/egypt-institutions.json' with { type: 'json' };
import { normalizeDirectoryText, searchEgyptInstitutions, normalizeOpenAlexInstitution, normalizeRorInstitution, normalizeApprovedInstitutionSuggestion, getInstitutionSourceLabel } from '../lib/profile-directory.mjs';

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
