import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const read=p=>readFileSync(new URL(p,import.meta.url),'utf8');
test('light brand mark preserves all original geometry and changes only the star fill',()=>{const original=read('../public/brand/symbol.svg');const light=read('../public/brand/symbol-light.svg');assert.ok(original.includes('fill="#F5F2FF" d="M133 103'));assert.ok(light.includes('fill="#5630D5" d="M133 103'));assert.equal(light.replace('fill="#5630D5" d="M133 103','fill="#F5F2FF" d="M133 103'),original);});
test('light logo override preserves dark footer and Arabic tracking is reset only in Arabic',()=>{const css=read('../app/experience.css');assert.ok(css.includes('html[data-theme=light] img[src="/brand/symbol.svg"]{content:url("/brand/symbol-light.svg")}'));assert.ok(css.includes('html[data-theme=light] .site-footer img[src="/brand/symbol.svg"]{content:url("/brand/symbol.svg")}'));assert.ok(css.includes('html[lang=ar] :lang(ar){letter-spacing:normal!important'));});
