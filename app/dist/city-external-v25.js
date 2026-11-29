// Integration of already installed CC0 model packs. This file and its manifest
// are loaded only by the local-city view; no CDN downloads in the game.
import * as THREE from 'three';
import {loadExternalModelV25} from './city-gltf-v25.js';
import {loadExternalOBJV25} from './city-obj-v25.js';
const loadLocal = (path,options) => path.toLowerCase().endsWith('.obj') ? loadExternalOBJV25(path,options) : loadExternalModelV25(path,options);
const PILOTS=new Set([1,3,7,1240]);
const SAFE=/^assets\/external\/[a-z0-9_.\-\/ ]+\.(?:glb|gltf|obj)$/i;
const roleNames=new Set(['residence','manor','shop','tavern','inn','workshop','warehouse','stables','barracks','civic','temple']);
export const EXTERNAL_CATALOG_PATH='./assets/external/manifest-v25.json';
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
export async function loadExternalCatalogV25({signal}={}){
 try{
  const res=await fetch(EXTERNAL_CATALOG_PATH,{signal,cache:'no-cache'});
  if(!res.ok)return {installed:false,trees:[],buildings:[],fortifications:[],reason:'sem manifesto v25'};
  const doc=await res.json();
  if(doc.version!==25||doc.installed!==true) return {installed:false,trees:[],buildings:[],fortifications:[],reason:'execute o instalador externo v25'};
  const valid=(items)=>Array.isArray(items)?items.filter(i=>i&&typeof i.path==='string'&&SAFE.test(i.path)&&!i.path.includes('..')):[];
  return {installed:true,trees:valid(doc.trees).slice(0,30),buildings:valid(doc.buildings).slice(0,48),fortifications:valid(doc.fortifications).slice(0,24),sources:doc.sources||[]};
 }catch(e){if(signal?.aborted)throw e;return {installed:false,trees:[],buildings:[],fortifications:[],reason:String(e?.message||e)}}
}
const hash=(x)=>{let n=x|0;n^=n>>>16;n=Math.imul(n,0x7feb352d);n^=n>>>15;n=Math.imul(n,0x846ca68b);return (n^(n>>>16))>>>0;};
function colorBias(k){return k==='northern'?0:'imperial'}
export async function mountExternalBuildingsV25({cityId,slots=[],root,signal,onProgress,catalog}={}){
 const stat={version:25,installed:!!catalog?.installed,externalBuildings:0,proceduralFallback:slots.length,models:[],drawCalls:0,failures:[]};
 if(!PILOTS.has(Number(cityId))||!catalog?.installed||!catalog.buildings.length||!slots.length||!root)return {stats:stat,covered:new Set()};
 const defs=catalog.buildings.filter(m=>m.roles?.some?.(r=>roleNames.has(r))||!m.roles?.length);
 if(!defs.length)return {stats:stat,covered:new Set()};
 const assignments=new Map();
 for(let i=0;i<slots.length;i++){
  const slot=slots[i],role=slot.role||'residence';
  // Prefer a matching function; otherwise a versatile house for non-monumental roles.
  let candidates=defs.filter(d=>d.roles?.includes(role));
  if(!candidates.length&&['residence','manor','shop','tavern','inn','workshop','warehouse'].includes(role))candidates=defs.filter(d=>d.roles?.includes('residence'));
  if(!candidates.length)continue;
  const chosen=candidates[hash(i*31+cityId*199+role.length*71+slot.floors*13)%candidates.length];
  if(!assignments.has(chosen.path))assignments.set(chosen.path,{record:chosen,items:[]});
  assignments.get(chosen.path).items.push({slot,index:i});
 }
 const group=new THREE.Group();group.name=`v25 · modelos CC0 de construções · ${cityId}`;group.userData={cityId,externalV25:true};
 const covered=new Set(),obj=new THREE.Object3D();
 for(const [path,{record,items}] of assignments){
  if(signal?.aborted)throw signal.reason||new Error('Entrada na cidade cancelada');
  let model;
  try{onProgress?.('Preparando modelo CC0 '+(record.name||path.split('/').at(-1))+'…');model=await loadLocal(path,{signal});}
  catch(e){if(signal?.aborted)throw e;stat.failures.push({path,error:String(e.message||e)});console.warn('[v25] Falha em modelo; usando casa cultural original',e);continue;}
  for(const p of model.parts){
   const mesh=new THREE.InstancedMesh(p.geometry,p.material,items.length);
   mesh.name='v25 '+(record.name||path);mesh.castShadow=mesh.receiveShadow=true;mesh.frustumCulled=false;
   for(let k=0;k<items.length;k++){
    const {slot}=items[k];
    obj.position.set(...slot.at);obj.rotation.set(0,slot.rot,0);
    const height=(slot.floors*1.95+1.8)*(slot.heightScale||1);
    obj.scale.set(slot.w/model.size.x,clamp(height/model.size.y,.18,12),slot.d/model.size.z);
    obj.updateMatrix();mesh.setMatrixAt(k,obj.matrix);
   }
   mesh.instanceMatrix.needsUpdate=true;group.add(mesh);stat.drawCalls++;
  }
  for(const item of items)covered.add(item.index);
  stat.models.push({name:record.name,path,instances:items.length,parts:model.parts.length,trianglesPerInstance:model.triangles});
 }
 if(group.children.length)root.add(group);
 stat.externalBuildings=covered.size;stat.proceduralFallback=slots.length-covered.size;
 return {stats:stat,covered};
}
const SPECIES={1:/oak|maple|common|birch|cherry|blossom|willow|tree/i,3:/pine|spruce|conifer|fir|birch|tree/i,7:/oak|maple|common|birch|cherry|tree/i,1240:/pine|spruce|conifer|fir|birch|tree/i};
export function chooseExternalTreesV25(catalog,cityId){
 if(!catalog?.installed||!catalog.trees?.length)return [];
 const filter=SPECIES[Number(cityId)]||/tree|pine|oak/i;
 const preferred=catalog.trees.filter(m=>filter.test(m.name||m.path));
 return (preferred.length>=3?preferred:catalog.trees).slice(0,7);
}
export async function instantiateExternalTreesV25({records,trees,field,M,signal,onProgress}={}){
 const group=new THREE.Group();group.name='v25 · árvores CC0';
 const stat={glbTrees:0,failures:[],drawCalls:0,types:[]};
 const temp=new THREE.Object3D();
 for(const [record,placements] of trees){
  if(signal?.aborted)throw signal.reason||new Error('Carregamento cancelado');
  if(!placements.length)continue;
  let model;
  try{onProgress?.('Árvores externas: '+(record.name||'modelo CC0')+'…');model=await loadLocal(record.path,{signal});}
  catch(e){if(signal?.aborted)throw e;stat.failures.push({path:record.path,error:String(e.message||e)});continue}
  const heightScale=clamp(9.5/model.size.y,.15,20);
  for(const part of model.parts){
   const inst=new THREE.InstancedMesh(part.geometry,part.material,placements.length);
   inst.name='v25 '+record.name;inst.castShadow=inst.receiveShadow=true;inst.frustumCulled=false;
   placements.forEach(([x,z,size,angle],i)=>{
    temp.position.set(x/M,field.heightM(x,z)/M-.05,z/M);
    temp.rotation.set(0,angle,0);temp.scale.setScalar(heightScale*size/M);
    temp.updateMatrix();inst.setMatrixAt(i,temp.matrix);
   });
   inst.instanceMatrix.needsUpdate=true;group.add(inst);stat.drawCalls++;
  }
  stat.glbTrees+=placements.length;stat.types.push({name:record.name,path:record.path,instances:placements.length,parts:model.parts.length});
 }
 return {group,stats:stat};
}
