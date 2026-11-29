import test from 'node:test';
import assert from 'node:assert/strict';
import {makeMonumentalCity} from './v23-cities-smoke.mjs';
import {castamorHillHeight} from '../../app/dist/imperial-v12-core.js';
const M=2.2;
const destroy=o=>o.output.groups.forEach(g=>g.traverse(x=>x.geometry?.dispose?.()));
const withCity=(id,check)=>{const o=makeMonumentalCity(id);try{check(o)}finally{destroy(o)}};
const gradeMax=(rd,field)=>{
 let max=0;
 for(let i=1;i<rd.pts.length;i++){
  const a=rd.pts[i-1],b=rd.pts[i],d=Math.hypot(b[0]-a[0],b[1]-a[1])*M;
  if(d<.05)continue;
  const slope=Math.abs(field.heightM(a[0]*M,a[1]*M)-field.heightM(b[0]*M,b[1]*M))/d;
  max=Math.max(max,slope);
 }return max;
};
test('Castamor: escarpa assimétrica, forte deslocado e povoado murado na base',()=>withCity(1240,o=>{
 const {lay,site,field,output}=o;
 assert.equal(site.imperialV12.citadelHill.profile,'escarpment-v23');
 assert.ok(lay.v23?.rock.u<-50&&lay.v23.rock.v<0);
 assert.equal(lay.v23.style,'escarpment-and-walled-lower-town');
 assert.equal(lay.walled,false,'muralha genérica circular deveria estar desligada');
 assert.ok(lay.v23.wallPolygon.length>=9);
 const hill=site.imperialV12.citadelHill,top=castamorHillHeight(site,hill.x,hill.z);
 assert.ok(top>=205);
 const atRadius=Array.from({length:32},(_,i)=>castamorHillHeight(site,
  hill.x+160*Math.cos(i*Math.PI/16),hill.z+160*Math.sin(i*Math.PI/16)));
 assert.ok(Math.min(...atRadius)<60, 'sem desfiladeiro pronunciado');
 assert.ok(Math.max(...atRadius)-Math.min(...atRadius)>6,'rochedo deve ter silhueta irregular');
 const built=output.prefabSlots;
 assert.ok(built.length>500,`cidade baixa insuficiente: ${built.length}`);
 assert.ok(built.every(b=>Math.hypot(b.at[0]-lay.v23.rock.u,b.at[2]-lay.v23.rock.v)>lay.v23.rock.r*.90));
 assert.ok(output.v12.castamor.walls>120&&output.v12.castamor.towers>20);
 assert.equal(output.v12.castamor.style,'asymmetric-escarpment-v23');
 const road=lay.roads.find(r=>r.access);
 assert.ok(road?.pts.length>=400);
 assert.ok(gradeMax(road,field)<.095,'acesso à fortaleza excessivamente íngreme');
 assert.ok(built.reduce((s,b)=>s+b.w,0)/built.length>5.2,'casas ainda pequenas');
 assert.ok(built.reduce((s,b)=>s+b.floors,0)/built.length>2.2,'casario sem verticalidade');
}));
test('Elucitor: bairros fechados e compactos, relevo reduzido, sem lago artificial',()=>withCity(7,o=>{
 const {lay,site,field,output}=o;
 assert.equal(lay.v23?.style,'compact-walled-imperial-quarters');
 assert.equal(site.v22Elucitor.waterway,null);
 assert.equal(site.urbanCanals,null);
 assert.equal((lay.bridges||[]).length,0);
 assert.ok(site.island && site.waterKind==='sea','capital deve continuar insular');
 for(const [x,z] of [[4600,0],[0,4600],[-4600,0],[0,-4600]])assert.ok(field.heightM(x,z)<0);
 assert.ok(site.urbanTerraces.every(x=>x.heightM<=75),'morros monumentais ainda altos demais');
 assert.ok(lay.palaceComplexes[0].height>=100,'palácio não foi preservado');
 assert.ok(lay.matillaCathedralV22.height>=95,'catedral de Matilla não foi preservada');
 assert.ok(lay.v23.monumentStats.retainingWallSegments>=115);
 assert.ok(lay.v23.monumentStats.vineyardPlants>60);
 assert.ok(output.prefabSlots.length>1000,`pouca ocupação residencial: ${output.prefabSlots.length}`);
 assert.ok(output.prefabSlots.reduce((s,b)=>s+b.w,0)/output.prefabSlots.length>5.3);
 assert.ok(output.prefabSlots.reduce((s,b)=>s+b.floors,0)/output.prefabSlots.length>2.2);
 for(const q of output.prefabSlots){
  for(const p of lay.v21.reserves)assert.ok(Math.hypot(q.at[0]-p.u,q.at[2]-p.v)>=p.r-1);
 }
}));
test('Residências antigas: os pilotos seguem no renderizador cultural',()=>{
 for(const id of [7,1240])withCity(id,o=>{
  assert.equal(o.output.urbanV21?.legacyHouses,0);
  assert.equal(o.output.urbanV21?.legacyTrees,0);
  assert.equal(o.output.urbanV21?.version,23);
 });
});
test('Outras capitais v21 não alteradas pela revisão de Castamor e Elucitor',()=>{
 for(const id of [1,3])withCity(id,o=>{
  assert.equal(o.lay.v23,undefined);
  assert.equal(o.lay.v22,undefined);
  assert.equal(o.output.urbanV21?.version,21);
  assert.equal(o.output.urbanV21?.legacyHouses,0);
 });
});
