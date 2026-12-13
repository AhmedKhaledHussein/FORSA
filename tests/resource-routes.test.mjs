import test from 'node:test';import assert from 'node:assert/strict';import {resolveRoute} from '../lib/routes.mjs';
test('public resource routes',()=>{for(const [path,page] of [['/feed','home'],['/about','about'],['/contact','contact'],['/for-business','business'],['/tools','tools'],['/tools/cv-builder','cv-builder']])assert.equal(resolveRoute(path).page,page)});
