import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

const migration = readFileSync(new URL('../supabase/migrations/20261213232801_seed_aou_egypt_program_catalog.sql', import.meta.url), 'utf8');

test('Arab Open University Egypt programmes are tied to the correct institution identity and official sources', () => {
  assert.ok(migration.includes('https://openalex.org/I4210126010'));
  assert.ok(migration.includes('https://www.aou.edu.eg/admission/Pages/undergraduate-programs.aspx'));
  assert.ok(migration.includes('https://www.aou.edu.eg/admission/pages/graduate-programs.aspx'));
  assert.ok(migration.includes('BSc Hons in Information Technology and Computing (Computer Science)'));
  assert.ok(migration.includes('Business Studies (Management Information System)'));
  assert.ok(migration.includes('Masters in Business Administration (General)'));
  assert.ok(migration.includes('Investigative Journalism Diploma'));
  assert.ok(migration.includes('on conflict do nothing'));
});

test('seeded university programme options are marked verified and enabled', () => {
  assert.ok(migration.includes('  degree_level,\n  source_url,\n  verified,\n  enabled'));
  assert.ok(migration.includes('true,true'));
});
