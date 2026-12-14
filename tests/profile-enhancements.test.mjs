import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const read=path=>readFileSync(new URL(path,import.meta.url),'utf8');
const builder=read('../app/profile-builder.jsx');
const publicProfile=read('../app/profile/[slug]/public-profile.jsx');
const css=read('../app/experience.css');
test('skills use the shared database catalogue, relationship graph and custom-skill fallback',()=>{
 assert.ok(builder.includes("db.from('skill_catalog')"));
 assert.ok(builder.includes("db.from('skill_relations')"));
 assert.ok(builder.includes('addSkillRecord(skill)'));
 assert.ok(builder.includes('is_custom:true'));
 assert.ok(builder.includes('visibleSkillSuggestions.length===0&&!skillSearchLoading'));
 assert.ok(builder.includes('skill_id:skill.id'));
 assert.ok(builder.includes("t('Discover skills','اكتشف المهارات')"));
 assert.ok(builder.includes('No matching skill in the catalogue'));
 assert.ok(builder.includes('pb-selected-skill'));
 assert.ok(!builder.includes('pb-ref-card pb-ref-challenge'));
 assert.ok(!builder.includes("key:'skills',icon:'spark',title:t('Skills','المهارات')"));
});
test('education requires country before institution search and loads institution-specific programs',()=>{
 assert.ok(builder.includes("t('Country of study','دولة الدراسة')"));
 assert.ok(builder.includes("db.from('institution_programs')"));
 assert.ok(builder.includes(".eq('verified',true)"));
 assert.ok(builder.includes('institution_logo_url'));
 assert.ok(builder.includes('pb-institution-mark'));
});
test('education GPA is constrained to 0 through 4 with decimal support and numeric persistence',()=>{
 assert.ok(builder.includes('min="0" max="4" step="0.01"'));
 assert.ok(builder.includes('validGpa(value)'));
 assert.ok(builder.includes('Number(educationData.gpa)'));
});
test('availability is loaded and saved through the authenticated availability collection',()=>{
 assert.ok(builder.includes("db.from('profile_availability')"));
 assert.ok(builder.includes("saveCollection('profile_availability'"));
 assert.ok(builder.includes('End time must be later than start time'));
});
test('public profile web view is a limited preview and standalone app can open full profile',()=>{
 assert.ok(publicProfile.includes("matchMedia('(display-mode: standalone)')"));
 assert.ok(publicProfile.includes('if(!standalone)return'));
 assert.ok(publicProfile.includes('standaloneChecked'));
 assert.ok(publicProfile.includes('Unlock the complete professional profile'));
 assert.ok(publicProfile.includes('Install FORSA'));
});
test('profile privacy offers a copyable public link and clearly explains private profiles',()=>{
 assert.ok(builder.includes('copyPublicProfileLink'));
 assert.ok(builder.includes("t('Copy link','نسخ الرابط')"));
 assert.ok(builder.includes("t('Your profile is private. Make it public to create a shareable link.'"));
 assert.ok(css.includes('.pb-public-link-box'));
});
