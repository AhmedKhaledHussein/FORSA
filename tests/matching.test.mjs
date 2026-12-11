import test from 'node:test';import assert from 'node:assert/strict';import {evaluate} from '../lib/matching.mjs';
test('mandatory mismatch overrides preference',()=>assert.equal(evaluate({country:'Egypt',preferred_category:'job'},{required_country:'France',category:'job'}).status,'Ineligible'));
test('missing is not eligible',()=>assert.equal(evaluate({},{required_country:'Egypt'}).status,'Potentially eligible'));
test('no evidence is insufficient',()=>assert.equal(evaluate({},{}).status,'Insufficient information'));
test('normalized structured match',()=>assert.equal(evaluate({country:' egypt '},{required_country:'Egypt'}).status,'Eligible (structured criteria only)'));
