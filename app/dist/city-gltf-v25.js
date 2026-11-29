// v25 - Local glTF 2.0 loader for CC0 offline packs. No network access to third-party
// sites: models must already be installed under assets/external. Loaded on city entry.
import * as THREE from 'three';
const TYPES={5120:[Int8Array,1,'getInt8'],5121:[Uint8Array,1,'getUint8'],5122:[Int16Array,2,'getInt16'],5123:[Uint16Array,2,'getUint16'],5125:[Uint32Array,4,'getUint32'],5126:[Float32Array,4,'getFloat32']};
const ITEMS={SCALAR:1,VEC2:2,VEC3:3,VEC4:4,MAT2:4,MAT3:9,MAT4:16};
const MAX=28_000_000;
function guard(cond,message){if(!cond)throw new Error('glTF externo: '+message)}
function getBytes(uri,base,signal){
 if(/^data:/i.test(uri)){
  const m=uri.match(/^data:([^,]*),(.*)$/s);guard(!!m,'data URI inválida');
  const raw=/;base64/i.test(m[1])?atob(m[2]):decodeURIComponent(m[2]);
  const a=new Uint8Array(raw.length);for(let i=0;i<raw.length;i++)a[i]=raw.charCodeAt(i);return Promise.resolve(a.buffer);
 }
 const u=new URL(uri,base);guard(u.origin===location.origin,'referência externa proibida');
 return fetch(u.href,{signal}).then(r=>{guard(r.ok,'recurso ausente '+u.pathname);return r.arrayBuffer()});
}
function readGLB(ab){
 const dv=new DataView(ab);guard(dv.byteLength>=20&&dv.getUint32(0,true)===0x46546c67&&dv.getUint32(4,true)===2,'GLB inválido');
 guard(dv.getUint32(8,true)===ab.byteLength,'GLB truncado');let at=12,json=null,bin=null;
 while(at+8<=ab.byteLength){const n=dv.getUint32(at,true),type=dv.getUint32(at+4,true);at+=8;guard(at+n<=ab.byteLength,'chunk excede arquivo');
  if(type===0x4e4f534a)json=JSON.parse(new TextDecoder().decode(new Uint8Array(ab,at,n)).trim());
  if(type===0x004e4942)bin=ab.slice(at,at+n);at+=n;
 }
 guard(json&&bin&&at===ab.byteLength,'chunks GLB ausentes');return {json,bin};
}
function accessorReader(doc,buffers){
 return id=>{
  const a=doc.accessors?.[id],v=doc.bufferViews?.[a?.bufferView],t=TYPES[a?.componentType],n=ITEMS[a?.type];
  guard(a&&v&&t&&n&&!a.sparse&&a.count>=0&&a.count<600000,'accessor não suportado');
  const ab=buffers[v.buffer];guard(ab,'buffer faltando');
  const offset=(v.byteOffset||0)+(a.byteOffset||0),stride=v.byteStride||n*t[1],end=offset+(a.count?a.count-1:0)*stride+n*t[1];
  guard(offset>=0&&stride>=n*t[1]&&end<=ab.byteLength,'accessor fora do buffer');
  const C=t[0],values=new C(a.count*n),dv=new DataView(ab);
  for(let i=0;i<a.count;i++)for(let j=0;j<n;j++)values[i*n+j]=dv[t[2]](offset+i*stride+j*t[1],true);
  return new THREE.BufferAttribute(values,n,!!a.normalized);
 };
}
async function buildTextures(doc,buffers,base,signal){
 const textures=[];const loader=new THREE.TextureLoader();
 for(let i=0;i<(doc.textures||[]).length;i++){
  const entry=doc.textures[i],image=doc.images?.[entry.source];if(!image){textures.push(null);continue}
  let url='',revoke=false;
  if(image.uri){if(image.uri.startsWith('data:'))url=image.uri;
   else{const u=new URL(image.uri,base);guard(u.origin===location.origin,'imagem externa proibida');url=u.href}}
  else if(image.bufferView!==undefined){const v=doc.bufferViews?.[image.bufferView];guard(!!v,'imagem GLB inválida');
   const bytes=buffers[v.buffer]?.slice(v.byteOffset||0,(v.byteOffset||0)+v.byteLength);guard(!!bytes,'imagem sem buffer');
   url=URL.createObjectURL(new Blob([bytes],{type:image.mimeType||'image/png'}));revoke=true;}
  try{
   if(!url){textures.push(null);continue}
   const tex=await loader.loadAsync(url);tex.colorSpace=THREE.SRGBColorSpace;tex.flipY=false;
   const sampler=doc.samplers?.[entry.sampler]||{};if(sampler.wrapS)tex.wrapS=sampler.wrapS===33071?THREE.ClampToEdgeWrapping:sampler.wrapS===33648?THREE.MirroredRepeatWrapping:THREE.RepeatWrapping;
   if(sampler.wrapT)tex.wrapT=sampler.wrapT===33071?THREE.ClampToEdgeWrapping:sampler.wrapT===33648?THREE.MirroredRepeatWrapping:THREE.RepeatWrapping;
   textures.push(tex);
  }catch(e){if(signal?.aborted)throw e;console.warn('[v25] textura substituída por material sólido',e);textures.push(null)}
  finally{if(revoke)URL.revokeObjectURL(url)}
 }
 return textures;
}
function materialFor(m,tex){
 const p=m?.pbrMetallicRoughness||{},bc=p.baseColorFactor||[1,1,1,1],color=new THREE.Color().setRGB(bc[0],bc[1],bc[2],THREE.LinearSRGBColorSpace);
 const opts={color,roughness:p.roughnessFactor??.9,metalness:p.metallicFactor??0,transparent:m?.alphaMode==='BLEND'||bc[3]<1,opacity:bc[3],side:m?.doubleSided?THREE.DoubleSide:THREE.FrontSide};
 if(p.baseColorTexture&&tex[p.baseColorTexture.index])opts.map=tex[p.baseColorTexture.index];
 if(m?.alphaMode==='MASK'){opts.alphaTest=m.alphaCutoff??.5;opts.transparent=false}
 const obj=m?.extensions?.KHR_materials_unlit?new THREE.MeshBasicMaterial(opts):new THREE.MeshStandardMaterial(opts);
 obj.userData.externalV25=true;return obj;
}
function nodeMatrix(node){
 if(Array.isArray(node.matrix)&&node.matrix.length===16)return new THREE.Matrix4().fromArray(node.matrix);
 return new THREE.Matrix4().compose(new THREE.Vector3(...(node.translation||[0,0,0])),new THREE.Quaternion(...(node.rotation||[0,0,0,1])),new THREE.Vector3(...(node.scale||[1,1,1])));
}
export async function loadExternalModelV25(path,{signal}={}){
 guard(/^assets\/external\/[a-z0-9_.\-\/ ]+\.(glb|gltf)$/i.test(path)&&!path.includes('..'),'caminho de modelo não autorizado');
 const base=new URL('./'+path,location.href);guard(base.origin===location.origin,'origem não permitida');
 const r=await fetch(base.href,{signal,cache:'no-cache'});guard(r.ok,'modelo indisponível '+path);
 const raw=await r.arrayBuffer();guard(raw.byteLength<=MAX,'modelo acima de 28 MB');
 let doc,glb=null;if(path.toLowerCase().endsWith('.glb')){const val=readGLB(raw);doc=val.json;glb=val.bin}
 else doc=JSON.parse(new TextDecoder().decode(raw));
 guard(doc.asset?.version?.startsWith('2.')&&Array.isArray(doc.meshes),'não é glTF 2.0');
 guard((doc.meshes?.length||0)<=400,'malhas demais');
 const buffers=await Promise.all((doc.buffers||[]).map(async(b,i)=>{
  if(!b.uri){guard(i===0&&glb,'buffer binário ausente');return glb}
  const arr=await getBytes(b.uri,base.href,signal);guard(arr.byteLength<=MAX,'buffer excessivo');return arr;
 }));
 const read=accessorReader(doc,buffers),textures=await buildTextures(doc,buffers,base.href,signal);
 const mats=(doc.materials||[]).map(x=>materialFor(x,textures));
 const def=new THREE.MeshStandardMaterial({color:0xd7c4a6,roughness:.92});def.userData.externalV25=true;
 const parts=[];const nodes=doc.nodes||[];const scene=doc.scenes?.[doc.scene||0];
 const referenced=new Set(nodes.flatMap(n=>n.children||[]));
 const roots=scene?.nodes?.length?scene.nodes:nodes.map((_,i)=>i).filter(i=>!referenced.has(i));
 const visit=(i,matrix,depth)=>{
  guard(depth<64,'hierarquia cíclica');const node=nodes[i];if(!node)return;
  const world=matrix.clone().multiply(nodeMatrix(node));
  if(Number.isInteger(node.mesh))for(const pr of doc.meshes[node.mesh]?.primitives||[]){
   if(pr.mode!==undefined&&pr.mode!==4)continue; // individual triangle meshes
   if(pr.attributes?.POSITION===undefined)continue;
   const g=new THREE.BufferGeometry();
   for(const [key,idx] of Object.entries(pr.attributes||{})){
    const k={POSITION:'position',NORMAL:'normal',TEXCOORD_0:'uv',COLOR_0:'color',TANGENT:'tangent'}[key];if(k)g.setAttribute(k,read(idx));
   }
   if(pr.indices!==undefined)g.setIndex(read(pr.indices));
   if(!g.getAttribute('normal'))g.computeVertexNormals();
   g.applyMatrix4(world);g.computeBoundingBox();
   const mat=mats[pr.material]||def;
   if(g.hasAttribute('color')){const c=mat.clone();c.vertexColors=true;c.userData.externalV25=true;parts.push({geometry:g,material:c});}
   else parts.push({geometry:g,material:mat});
  }
  for(const child of node.children||[])visit(child,world,depth+1);
 };
 for(const i of roots)visit(i,new THREE.Matrix4(),0);
 // Some exporters use meshes without nodes; still accept their geometry.
 if(!parts.length&&doc.meshes.length){const synthetic={mesh:0};nodes.push(synthetic);visit(nodes.length-1,new THREE.Matrix4(),0)}
 guard(parts.length&&parts.length<=128,'nenhuma malha de triângulos utilizável');
 const bbox=new THREE.Box3();for(const p of parts)bbox.union(p.geometry.boundingBox);
 const size=bbox.getSize(new THREE.Vector3());guard(size.x>.0001&&size.y>.0001&&size.z>.0001,'geometria sem dimensões');
 const center=bbox.getCenter(new THREE.Vector3()),shift=new THREE.Matrix4().makeTranslation(-center.x,-bbox.min.y,-center.z);
 for(const p of parts){p.geometry.applyMatrix4(shift);p.geometry.computeBoundingSphere()}
 return {parts,size,triangles:parts.reduce((n,p)=>n+(p.geometry.index?.count||p.geometry.attributes.position.count)/3,0),textures};
}
