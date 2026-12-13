import test from 'node:test';
import assert from 'node:assert/strict';
import {canAccessAdminPage,permissionForAdminPage} from '../lib/admin-permissions.mjs';
test('super admin can access every admin page',()=>assert.equal(canAccessAdminPage('admin-permissions','super_admin',[]),true));
test('editor is limited to own opportunity workspace',()=>{assert.equal(canAccessAdminPage('admin-opportunities','editor',['opportunities.edit_own']),true);assert.equal(canAccessAdminPage('admin-review','editor',['opportunities.edit_own']),false)});
test('admin access follows granted page permissions',()=>{assert.equal(canAccessAdminPage('admin-sources','admin',['sources.manage']),true);assert.equal(canAccessAdminPage('admin-sources','admin',[]),false)});
test('page permissions are explicit',()=>assert.equal(permissionForAdminPage('admin-analytics','admin'),'analytics.view'));

test('master data pages use catalog management permission',()=>{for(const page of ['admin-skills','admin-languages','admin-education','admin-majors'])assert.equal(canAccessAdminPage(page,'admin',['catalog.manage']),true)});

test('only Super Admin can open the permission matrix',()=>{assert.equal(canAccessAdminPage('admin-permissions','super_admin',[]),true);assert.equal(canAccessAdminPage('admin-permissions','admin',['roles.manage']),false);assert.equal(canAccessAdminPage('admin-permissions','editor',['roles.manage']),false)});
