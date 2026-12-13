import test from 'node:test';
import assert from 'node:assert/strict';
import {getNotificationPanelPosition} from '../lib/notification-position.mjs';

test('mobile notification panel stays inside the viewport and its pointer aligns with the bell',()=>{
 const anchor={top:70,bottom:96,left:275,right:299,width:24};
 const position=getNotificationPanelPosition({anchor,panelHeight:420,viewportWidth:417,viewportHeight:900});
 assert.equal(position.width,340);
 assert.equal(position.left,12);
 assert.equal(position.top,102);
 assert.equal(position.above,false);
 assert.ok(position.left>=12);
 assert.ok(position.left+position.width<=417-12);
 assert.equal(position.left+position.arrowX,287);
});

test('notification panel opens above the bell when the lower viewport has insufficient room',()=>{
 const anchor={top:700,bottom:724,left:296,right:320,width:24};
 const position=getNotificationPanelPosition({anchor,panelHeight:420,viewportWidth:390,viewportHeight:760});
 assert.equal(position.above,true);
 assert.ok(position.top>=12);
 assert.ok(position.top+position.maxHeight<=760-12);
 assert.ok(position.top+position.maxHeight<=anchor.top-6);
});

test('notification panel clamps safely when the bell is close to the left viewport edge',()=>{
 const anchor={top:60,bottom:84,left:4,right:28,width:24};
 const position=getNotificationPanelPosition({anchor,panelHeight:260,viewportWidth:390,viewportHeight:800});
 assert.ok(position.left>=12);
 assert.ok(position.left+position.width<=390-12);
 assert.ok(position.arrowX>=0&&position.arrowX<=position.width);
 assert.equal(position.top,90);
});

test('notification panel does not generate negative dimensions on unusually narrow viewports',()=>{
 const anchor={top:20,bottom:40,left:2,right:20,width:18};
 const position=getNotificationPanelPosition({anchor,panelHeight:200,viewportWidth:20,viewportHeight:120});
 assert.ok(position.width>=0);
 assert.ok(position.maxHeight>=0);
 assert.ok(Number.isFinite(position.left));
 assert.ok(Number.isFinite(position.arrowX));
});
