import test from 'node:test';
import assert from 'node:assert/strict';
import {makeMonumentalCity} from './v22-cities-smoke.mjs';
import {bridgeDeckHeight} from '../../app/dist/urban-v7-core.js';
const M=2.2;
const destroy=o=>o.output.groups.forEach(g=>g.traverse(x=>x.geometry?.dispose?.()));
const withCity=(id,fn)=>{const o=makeMonumentalCity(id);try{fn(o)}finally{destroy(o)}};
function gradeMax(road,field){
 let top=0;for(let i=1;i<road.pts.length;i++){
  const [a,b]=[road.pts[i-1],road.pts[i]],dist=Math.hypot(b[0]-a[0],b[1]-a[1])*M;
  if(dist<.15)continue;
  const delta=Math.abs(field.heightM(a[0]*M,a[1]*M)-field.heightM(b[0]*M,b[1]*M));top=Math.max(top,delta/dist);
 }return top;
}
test('Castamor: cliff 200+ m, vertical fortress, 33 towers, long walkable winding ascent and lower town',()=>withCity(1240,o=>{
 const {site,field,lay,output}=o,h=site.imperialV12.citadelHill;
 assert.equal(lay.v22.style,'cliff-citadel');assert.equal(h.profile,'monumental-v22');
 assert.ok(field.heightM(0,0)>210);assert.ok(field.heightM(0,0)-field.heightM(460,0)>175);
 const castle=output.v12.castamor;assert.equal(castle.style,'vertical-gothic-cliff');assert.ok(castle.towers>=24);
 assert.ok(castle.roadParapets>=70);assert.ok(castle.height>=85);
 const road=lay.roads.find(r=>r.access);assert.ok(road.pts.length>300);
 assert.ok(gradeMax(road,field)<.09,'castelo inacessivel pela rampa');
 assert.ok(output.prefabSlots.length>250,'faltam casas na vila da base');
 const threshold=(h.radiusM/M+14)-8;
 assert.ok(output.prefabSlots.every(s=>Math.hypot(s.at[0],s.at[2])>threshold),
  'existe casa na encosta preservada da fortaleza');
}));
test('Elucitor: imperial palace, colossal Matilla cathedral, separate elevated terraces, canal and stone bridges',()=>withCity(7,o=>{
 const {site,field,lay,output}=o;
 assert.equal(site.waterKind,'sea');assert.ok(site.island);
 for(const [x,z] of [[4500,0],[-4500,0],[0,4500],[0,-4500]])assert.ok(field.heightM(x,z)<0);
 const p=lay.palaceComplexes?.[0],c=lay.matillaCathedralV22;
 assert.equal(p?.style,'imperial-monumental-v22');assert.ok(p.height>=100&&p.radius>=65);
 assert.equal(c?.style,'matilla-grand-v22');assert.ok(c.towers>=6&&c.height>=95);
 assert.ok(Math.hypot(p.u-lay.v22.cathedral.u,p.v-lay.v22.cathedral.v)>130);
 assert.ok(site.urbanTerraces.some(t=>t.heightM>=130));
 assert.ok(site.urbanTerraces.some(t=>t.label.includes('Catedral')&&t.heightM>=80));
 assert.ok(field.heightM(p.u*M,p.v*M)-field.heightM(0,0)>90);
 assert.ok(field.heightM(lay.v22.cathedral.u*M,lay.v22.cathedral.v*M)>60);
 const water=site.v22Elucitor.waterway,L=(water.startM+water.endM)*.5,
  cross=water.crossM+water.bendM*Math.sin(L/water.waveM+.6),
  ux=L*Math.cos(water.angle)-cross*Math.sin(water.angle),
  uz=L*Math.sin(water.angle)+cross*Math.cos(water.angle);
 assert.ok(field.heightM(ux,uz)<0,'canal Elucitor sem agua');
 assert.ok((lay.bridges||[]).length>=3,'faltam pontes de pedra');
 for(const bridge of lay.bridges){assert.equal(bridge.kind,'imperial-canal');assert.ok(bridgeDeckHeight(lay,(bridge.a[0]+bridge.b[0])/2,(bridge.a[1]+bridge.b[1])/2)>0)}
 const switchbacks=lay.roads.filter(r=>r.v22Ramp);
 assert.equal(switchbacks.length,2);
 assert.ok(switchbacks.every(r=>gradeMax(r,field)<.10),'acessos urbanos inclinados demais');
 assert.ok(output.prefabSlots.length>800);
 for(const slot of output.prefabSlots){for(const reserved of lay.v21.reserves){assert.ok(Math.hypot(slot.at[0]-reserved.u,slot.at[2]-reserved.v)>=reserved.r-1,'casa ocupa area monumental')}}
}));
test('Elucitor overview and enlarged-district mode keep monuments walkable',()=>{
 const o=makeMonumentalCity(7,{districtScale:1.34});try{
  assert.ok(o.output.v7.palaces>=1);
  assert.equal(o.lay.matillaCathedralV22?.style,'matilla-grand-v22');
  assert.equal(o.lay.roads.filter(r=>r.v22Ramp).length,2);
  assert.ok(o.lay.roads.filter(r=>r.v22Ramp).every(r=>gradeMax(r,o.field)<.12));
  assert.ok((o.lay.bridges||[]).length>=2);
 }finally{destroy(o)}
});
test('Unchanged Velaffeld and Asgorath retain their v21 capital palaces',()=>{
 for(const id of[1,3])withCity(id,o=>{
  assert.equal(o.lay.v22,undefined);assert.equal(o.output.v7.palaces,1);
  assert.equal(o.output.urbanV21?.legacyHouses,0);
 });
});
