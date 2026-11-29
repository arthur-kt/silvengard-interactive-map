// Silvengard v25: importer for original OBJ/MTL assets, loaded from the
// installed CC0 archive ONLY after the player explicitly enters a city.
// No third-party network requests, no eval, and no external dependencies.
import * as THREE from 'three';
const MAX_OBJ=15_000_000,MAX_TRIANGLES=220_000;
const check=(ok,msg)=>{if(!ok)throw new Error('OBJ externo: '+msg)};
function localURL(ref,base){
 const u=new URL(ref,base);
 const baseDir=new URL('./assets/external/',location.href);
 check(u.origin===location.origin&&u.pathname.startsWith(baseDir.pathname),'caminho externo não permitido');
 return u;
}
function col(r,g,b){return new THREE.Color().setRGB(r,g,b,THREE.LinearSRGBColorSpace)}
function makeMaterial(rgb=[.76,.70,.60],map=null){
 const material=new THREE.MeshStandardMaterial({color:col(...rgb),map,roughness:.92,metalness:0,side:THREE.DoubleSide});
 material.userData.externalV25=true;return material;
}
async function mtlMaterials(text,url,signal){
 const definitions=new Map();let active=null;
 for(const raw of text.split(/\r?\n/)){
  const line=raw.trim();if(!line||line.startsWith('#'))continue;
  const ix=line.indexOf(' '),kind=ix<0?line:line.slice(0,ix),val=ix<0?'':line.slice(ix+1).trim();
  if(kind==='newmtl'){active={rgb:[.76,.70,.60],image:null};definitions.set(val,active);}
  if(!active)continue;
  if(kind==='Kd'){
   const numbers=val.split(/\s+/).map(Number);if(numbers.length>=3&&numbers.slice(0,3).every(Number.isFinite))active.rgb=numbers.slice(0,3).map(v=>Math.max(0,Math.min(1,v)));
  }
  if(kind==='map_Kd'){
   const words=val.split(/\s+/);active.image=words.at(-1)||null;
  }
 }
 const out=new Map(),loader=new THREE.TextureLoader();
 for(const [name,config] of definitions){
  let texture=null;
  if(config.image){
   try{
    const texUrl=localURL(config.image,url);texture=await loader.loadAsync(texUrl.href);
    texture.colorSpace=THREE.SRGBColorSpace;
    if(signal?.aborted)throw signal.reason||new Error('Importação cancelada');
   }catch(e){if(signal?.aborted)throw e;console.warn('[v25] Textura OBJ indisponível',name,e);}
  }
  out.set(name,makeMaterial(config.rgb,texture));
 }
 return out;
}
export async function loadExternalOBJV25(path,{signal}={}){
 check(/^assets\/external\/[a-z0-9_.\-\/ ]+\.obj$/i.test(path)&&!path.includes('..'),'nome de OBJ inválido');
 const url=localURL('./'+path,location.href);
 const res=await fetch(url.href,{signal});check(res.ok,'modelo não encontrado: '+path);
 const text=await res.text();check(text.length<=MAX_OBJ,'modelo acima do limite');
 let verts=[],uvs=[],normals=[];const faceGroups=new Map();let use='default',mtllib=null,triangles=0;
 const group=(name)=>{if(!faceGroups.has(name))faceGroups.set(name,{p:[],uv:[],n:[]});return faceGroups.get(name)};
 function index(token,list){const n=Number.parseInt(token,10);return Number.isFinite(n)&&n!==0?(n>0?n-1:list.length+n):-1}
 function addTri(a,b,c){
  const g=group(use),face=[a,b,c],p=[];
  for(const item of face){const k=item.split('/'),v=verts[index(k[0],verts)];check(!!v,'vértice ausente');p.push(v)}
  const e1=new THREE.Vector3(...p[1]).sub(new THREE.Vector3(...p[0]));
  const e2=new THREE.Vector3(...p[2]).sub(new THREE.Vector3(...p[0]));
  const normal=e1.cross(e2).normalize().toArray();
  for(let i=0;i<3;i++){
   const tokens=face[i].split('/'),t=uvs[index(tokens[1],uvs)]||[0,0],n=normals[index(tokens[2],normals)]||normal;
   g.p.push(...p[i]);g.uv.push(...t);g.n.push(...n);
  }
  triangles++;check(triangles<MAX_TRIANGLES,'triângulos demais');
 }
 for(const raw of text.split(/\r?\n/)){
  const line=raw.trim();if(!line||line[0]==='#')continue;
  const parts=line.split(/\s+/),key=parts[0];
  if(key==='v'&&parts.length>=4)verts.push(parts.slice(1,4).map(Number));
  else if(key==='vt'&&parts.length>=3)uvs.push(parts.slice(1,3).map(Number));
  else if(key==='vn'&&parts.length>=4)normals.push(parts.slice(1,4).map(Number));
  else if(key==='usemtl')use=line.slice(7).trim()||'default';
  else if(key==='mtllib')mtllib=line.slice(7).trim();
  else if(key==='f'&&parts.length>=4){const v=parts.slice(1);for(let j=1;j<v.length-1;j++)addTri(v[0],v[j],v[j+1]);}
 }
 check(triangles>0,'nenhuma face');
 let materials=new Map();
 if(mtllib){
  try{const mtlUrl=localURL(mtllib,url.href),r=await fetch(mtlUrl.href,{signal});check(r.ok,'biblioteca MTL não encontrada');materials=await mtlMaterials(await r.text(),mtlUrl.href,signal)}
  catch(e){if(signal?.aborted)throw e;console.warn('[v25] MTL ausente, usando pedra/telha simples',e)}
 }
 const parts=[],bounds=new THREE.Box3();
 for(const [name,g] of faceGroups){
  if(!g.p.length)continue;
  const geo=new THREE.BufferGeometry();
  geo.setAttribute('position',new THREE.BufferAttribute(new Float32Array(g.p),3));
  geo.setAttribute('normal',new THREE.BufferAttribute(new Float32Array(g.n),3));
  geo.setAttribute('uv',new THREE.BufferAttribute(new Float32Array(g.uv),2));
  geo.computeBoundingBox();bounds.union(geo.boundingBox);
  parts.push({geometry:geo,material:materials.get(name)||makeMaterial()});
 }
 check(!bounds.isEmpty()&&parts.length<=48,'geometria vazia ou materiais demais');
 const size=bounds.getSize(new THREE.Vector3());check(size.x>.0001&&size.y>.0001&&size.z>.0001,'dimensões inválidas');
 const center=bounds.getCenter(new THREE.Vector3());const shift=new THREE.Matrix4().makeTranslation(-center.x,-bounds.min.y,-center.z);
 for(const p of parts){p.geometry.applyMatrix4(shift);p.geometry.computeBoundingSphere()}
 return {parts,size,triangles,textures:[...materials.values()].map(m=>m.map).filter(Boolean)};
}
