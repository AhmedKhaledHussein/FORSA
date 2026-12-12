import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync, writeFileSync, mkdtempSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';

// Load the pure CSV helpers without a JSX toolchain: strip the component part.
const source = readFileSync(new URL('../app/opportunity-import.jsx', import.meta.url), 'utf8');
const pure = source.slice(source.indexOf('const CATEGORIES'), source.indexOf('const TEMPLATE'));
const dir = mkdtempSync(join(tmpdir(), 'forsa-import-'));
const file = join(dir, 'helpers.mjs');
writeFileSync(file, pure);
const {parseCsv, mapHeaders, validateRow} = await import(file);

test('parses quoted CSV with commas, quotes, newlines and BOM', () => {
  const rows = parseCsv('﻿title,summary\r\n"A, B","He said ""hi""\nagain"\r\n\r\n');
  assert.deepEqual(rows, [['title', 'summary'], ['A, B', 'He said "hi"\nagain']]);
});

test('maps English and Arabic headers', () => {
  const map = mapHeaders(['العنوان', 'Organization', 'النوع', 'الوصف', 'الرابط الرسمي', 'deadline']);
  assert.equal(map.title, 0); assert.equal(map.organization, 1); assert.equal(map.category, 2);
  assert.equal(map.summary, 3); assert.equal(map.official_url, 4); assert.equal(map.deadline_at, 5);
});

test('valid rows become drafts with normalized fields', () => {
  const header = ['title', 'organization', 'category', 'summary', 'official_url', 'deadline', 'minimum_experience_years'];
  const {record, errors} = validateRow(['T', 'Org', 'منحة', 'S', 'https://x.org/a', '2027-03-31', '2'], mapHeaders(header));
  assert.deepEqual(errors, []);
  assert.equal(record.status, 'draft');
  assert.equal(record.last_verified_at, null);
  assert.equal(record.category, 'scholarship');
  assert.equal(record.minimum_experience_years, 2);
  assert.ok(record.deadline_at.startsWith('2027-03-3'));
});

test('invalid rows report every problem', () => {
  const header = ['title', 'organization', 'category', 'summary', 'official_url', 'deadline'];
  const {errors} = validateRow(['', 'Org', 'party', 'S', 'http://x.org', 'soon'], mapHeaders(header));
  assert.equal(errors.length, 4);
});
