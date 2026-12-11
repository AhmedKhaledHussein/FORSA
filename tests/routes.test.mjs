import test from 'node:test';import assert from 'node:assert/strict';import {resolveRoute} from '../lib/routes.mjs';
test('workspace and admin route',()=>{assert.equal(resolveRoute('/workspace/calendar').page,'calendar');assert.equal(resolveRoute('/admin/users').page,'admin-users')});
test('category route',()=>assert.equal(resolveRoute('/scholarships').category,'scholarship'));
test('auth route',()=>assert.equal(resolveRoute('/register').mode,'signup'));
test('country route',()=>assert.equal(resolveRoute('/countries/United%20Kingdom').country,'United Kingdom'));
test('unknown route',()=>assert.equal(resolveRoute('/nope').page,'not-found'));

test('admin control center routes',()=>{for(const path of ['/admin/analytics','/admin/quality','/admin/matching','/admin/permissions','/admin/settings','/admin/skills','/admin/languages','/admin/education','/admin/majors'])assert.equal(resolveRoute(path).page,({ '/admin/analytics':'admin-analytics','/admin/quality':'admin-quality','/admin/matching':'admin-matching','/admin/permissions':'admin-permissions','/admin/settings':'admin-settings','/admin/skills':'admin-skills','/admin/languages':'admin-languages','/admin/education':'admin-education','/admin/majors':'admin-majors'})[path])});
