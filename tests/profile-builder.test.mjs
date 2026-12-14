import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = path => readFileSync(new URL(path, import.meta.url), 'utf8');
const builder = read('../app/profile-builder.jsx');
const publicProfile = read('../app/profile/[slug]/public-profile.jsx');
const privacyMigration = read('../supabase/migrations/20261212145039_public_profile_overview_name_visibility.sql');

test('profile save actions report success or failure explicitly', () => {
  assert.match(builder, /return true;/);
  assert.match(builder, /return false;/);
});

test('failed collection saves do not clear the active form', () => {
  assert.match(builder, /const saved=await runSave\([\s\S]*?if\(!saved\)return;/);
  assert.match(builder, /const deleted=await runSave\([\s\S]*?if\(!deleted\)return false;/);
  assert.ok(builder.includes(".select('id').maybeSingle()"));
  assert.ok(builder.includes("if(!result.data)throw new Error"));
  assert.ok(builder.includes("if(!data)throw new Error"));
});

test('public profile identity is included only when overview is selected', () => {
  assert.ok(privacyMigration.includes("'full_name',case when 'overview'=any"));
  assert.ok(publicProfile.includes("const displayName=p.full_name||'Professional Profile'"));
  assert.ok(publicProfile.includes('<h1>{displayName}</h1>'));
});

test('selected skills and suggested skills use matching chip components with proficiency and inline removal', () => {
  assert.match(builder, /className="pb-selected-skill"/);
  assert.match(builder, /className="pb-suggested-skill"/);
  assert.match(builder, /pb-selected-skill-copy/);
  assert.match(builder, /className="pb-chip-remove"/);
  assert.match(read('../app/profile-refinements.css'), /\.pb-selected-skill,\.pb-suggested-skill/);
});

test('social platform picker renders a portal menu with separated theme-aware options', () => {
  assert.match(builder, /createPortal\(/);
  assert.match(builder, /role="listbox"/);
  assert.match(builder, /role="option"/);
  assert.match(read('../app/profile-refinements.css'), /\.pb-social-picker-menu>button\[role=option\]/);
  assert.match(read('../app/profile-refinements.css'), /html\[data-theme=light\] \.pb-social-picker-menu/);
});

test('selected skill chips stay compact and readable in light mode without hover shadows', () => {
  const styles=read('../app/profile-refinements.css');
  assert.match(styles, /html\[data-theme=light\] \.pb-selected-skill\{/);
  assert.match(styles, /background:#f0eaff!important/);
  assert.match(styles, /html\[data-theme=light\] \.pb-selected-skill-copy strong\{color:#29213a!important\}/);
  assert.match(styles, /html\[data-theme=light\] \.pb-chip-remove/);
  assert.match(styles, /\.pb-selected-skill:hover\{[\s\S]*?box-shadow:none!important/);
});


test('privacy and sharing uses a dedicated reference-style layout while preserving FORSA theme tokens and saved profile fields', () => {
  const styles=read('../app/experience.css');
  assert.ok(builder.includes('pb-privacy-mode'));
  assert.ok(builder.includes('pb-privacy-page-heading'));
  assert.ok(builder.includes('PrivacyChoiceIllustration'));
  assert.ok(builder.includes('pb-privacy-section-chip'));
  assert.ok(builder.includes('cancelPrivacyChanges'));
  assert.ok(builder.includes('savePrivacy'));
  assert.ok(builder.includes('copyPublicProfileLink'));
  assert.ok(builder.includes('onClick={sharePublicProfileLink}'));
  assert.ok(builder.includes('profile_visibility:visibility'));
  assert.ok(builder.includes('public_profile_sections:safeArray(draft.public_profile_sections)'));
  assert.ok(styles.includes('.pb-privacy-panel{') && styles.includes('background:var(--surface)'));
  assert.ok(styles.includes('.pb-privacy-choice.is-active{') && styles.includes('border-color:var(--accent)'));
  assert.ok(styles.includes('.pb-privacy-section-chip.is-selected'));
  assert.ok(styles.includes('.pb-privacy-choices{grid-template-columns:1fr}'));
  assert.ok(styles.includes('.profile-builder.pb-privacy-mode .pb-sidebar{display:none}'));
});


test('education country picker exposes the complete searchable country directory with theme-safe options', () => {
  const styles=read('../app/profile-refinements.css');
  assert.match(builder, /pb-education-country-results/);
  assert.match(builder, /className="pb-country-option"/);
  assert.match(builder, /normalizeCountrySearch\(educationCountryQuery\)/);
  assert.doesNotMatch(builder, /pb-country-results[\s\S]*?slice\(0,12\)/);
  assert.match(styles, /html\[data-theme\] \.pb-country-results \.pb-country-option/);
  assert.match(styles, /\.pb-country-option\[aria-selected=true\]/);
});

test('education majors load from the selected institution catalog and remain manually editable', () => {
  assert.match(builder, /institution_programs/);
  assert.match(builder, /institution_source_id/);
  assert.match(builder, /Choose a listed major or type your own/);
  assert.match(builder, /field_of_study:institutionChanged\?'':current\.field_of_study/);
  assert.match(builder, /normalizeDegreeLevel\(item.degree_level\)===normalizeDegreeLevel\(educationForm.degree_level\)/);
  assert.match(builder, /Choose a university first to load its available majors/);
});

test('education GPA accepts decimals only within the 0 to 4 range', () => {
  const migration=read('../supabase/migrations/20261213090443_profile_availability_and_institution_programs.sql');
  assert.match(builder, /min="0" max="4" step="any"/);
  assert.match(builder, /number >= 0 && number <= 4/);
  assert.match(migration, /check \(gpa is null or \(gpa >= 0 and gpa <= 4\)\)/i);
});

test('education delete action uses an accessible branded confirmation dialog', () => {
  const styles=read('../app/profile-refinements.css');
  assert.match(builder, /role="alertdialog"/);
  assert.match(builder, /pb-education-delete-confirm/);
  assert.match(builder, /setEducationDeleteTarget\(item\)/);
  assert.match(styles, /\.pb-education-delete-modal/);
  assert.match(styles, /\.pb-icon-button\.danger/);
});


test('privacy and sharing sections use a compact consistent vertical rhythm on desktop and mobile',()=>{
 const styles=read('../app/experience.css');
 assert.match(styles,/\.profile-builder\.pb-privacy-mode \.pb-privacy-page\{[\s\S]*?gap:10px!important/);
 assert.match(styles,/\.profile-builder\.pb-privacy-mode \.pb-privacy-page>section[\s\S]*?margin-block:0!important/);
 assert.match(styles,/\.profile-builder\.pb-privacy-mode \.pb-privacy-page-heading\{[\s\S]*?margin-bottom:14px!important/);
 assert.match(styles,/@media\(max-width:600px\)[\s\S]*?\.profile-builder\.pb-privacy-mode \.pb-privacy-page\{gap:8px!important/);
});
