import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = path => readFileSync(new URL(path, import.meta.url), 'utf8');
const taxonomy = JSON.parse(read('../data/forrsa_skill_taxonomy.json'));
const manager = read('../app/admin-skills/skill-catalog-manager.jsx');
const route = read('../app/api/skills/catalog/route.js');
const migration = read('../supabase/migrations/20261214002724_forsa_skill_intelligence_catalog.sql');
const importer = read('../scripts/ingest-official-skill-sources.py');
const sourceDocs = read('../docs/SKILL_INTELLIGENCE.md');
const home = read('../app/home-client.jsx');
const builder = read('../app/profile-builder.jsx');

test('FORSA skill taxonomy contains the curated starter hierarchy', () => {
  assert.equal(taxonomy.domains.length, 23);
  assert.equal(taxonomy.categories.length, 93);
  assert.equal(taxonomy.skills.length, 798);
  assert.equal(taxonomy.relations.length, 776);
  assert.equal(taxonomy.role_profiles.length, 19);
});

test('taxonomy references are internally consistent and relationships are typed', () => {
  const domains = new Set(taxonomy.domains.map(x => x.id));
  const categories = new Set(taxonomy.categories.map(x => x.id));
  const skills = new Set(taxonomy.skills.map(x => x.id));
  assert.equal(skills.size, taxonomy.skills.length);
  for (const category of taxonomy.categories) {
    assert.ok(domains.has(category.domain_id));
    for (const id of category.skill_ids) assert.ok(skills.has(id));
  }
  for (const skill of taxonomy.skills) {
    assert.ok(domains.has(skill.domain_id));
    assert.ok(categories.has(skill.category_id));
  }
  const allowed = new Set(taxonomy.relationship_types.map(x => x.id));
  for (const relation of taxonomy.relations) {
    assert.ok(skills.has(relation.source_skill_id));
    assert.ok(skills.has(relation.target_skill_id));
    assert.notEqual(relation.source_skill_id, relation.target_skill_id);
    assert.ok(allowed.has(relation.relation_type));
    assert.ok(relation.weight >= 0 && relation.weight <= 1);
  }
});

test('admin importer upserts the hierarchy and relationship graph without deleting profile data', () => {
  assert.ok(manager.includes("upsertChunks('skill_domains'"));
  assert.ok(manager.includes("upsertChunks('skill_categories'"));
  assert.ok(manager.includes("upsertChunks('skill_catalog'"));
  assert.ok(manager.includes("upsertChunks('skill_relations'"));
  assert.ok(manager.includes("upsertChunks('skill_role_skills'"));
  assert.ok(manager.includes("forsa_admin_my_permissions"));
  assert.ok(route.includes('forrsa_skill_taxonomy.json'));
  assert.ok(importer.includes('--esco-dir'));
  assert.ok(importer.includes('--onet-dir'));
  assert.ok(importer.includes('ESCO'));
  assert.ok(importer.includes('O*NET 31.0'));
  assert.ok(sourceDocs.includes('13,939 skills'));
  assert.ok(home.includes("page==='admin-skills'&&<SkillCatalogManager/>"));
});

test('profile skill search uses the shared catalogue and related-skill graph', () => {
  assert.ok(builder.includes("db.from('skill_catalog')"));
  assert.ok(builder.includes("db.from('skill_relations')"));
  assert.ok(builder.includes('is_custom:true'));
  assert.ok(builder.includes('skill_id:skill.id'));
  assert.ok(!builder.includes('pb-ref-card pb-ref-challenge'));
  assert.ok(!builder.includes("key:'skills',icon:'spark',title:t('Skills','المهارات')"));
});

test('database migration preserves user skill rows and secures global catalogue writes', () => {
  assert.ok(migration.includes('add column if not exists skill_id'));
  assert.ok(migration.includes('add column if not exists is_custom'));
  assert.ok(migration.includes("forsa_private.has_admin_permission('catalog.manage')"));
  assert.ok(migration.includes('grant select on public.skill_domains'));
  assert.ok(migration.includes('on conflict (id) do nothing'));
});
