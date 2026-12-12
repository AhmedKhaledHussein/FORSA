import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = path => readFileSync(new URL(path, import.meta.url), 'utf8');
const builder = read('../app/profile-builder.jsx');
const publicProfile = read('../app/profile/[slug]/public-profile.jsx');
const privacyMigration = read('../supabase/migrations/20261212150000_public_profile_overview_name_visibility.sql');

test('profile save actions report success or failure explicitly', () => {
  assert.match(builder, /return true;/);
  assert.match(builder, /return false;/);
});

test('failed collection saves do not clear the active form', () => {
  assert.match(builder, /const saved=await runSave\([\s\S]*?if\(!saved\)return;/);
  assert.match(builder, /const deleted=await runSave\([\s\S]*?if\(!deleted\)return;/);
  assert.ok(builder.includes(".select('id').maybeSingle()"));
  assert.ok(builder.includes("if(!result.data)throw new Error"));
  assert.ok(builder.includes("if(!data)throw new Error"));
});

test('public profile identity is included only when overview is selected', () => {
  assert.ok(privacyMigration.includes("'full_name',case when 'overview'=any"));
  assert.ok(publicProfile.includes("const displayName=p.full_name||'Professional Profile'"));
  assert.ok(publicProfile.includes('<h1>{displayName}</h1>'));
});
