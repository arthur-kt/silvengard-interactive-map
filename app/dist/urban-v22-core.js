// Silvengard Atlas v22 — monumental reconstruction of Castamor and Elucitor.
// This is LOCAL scene design only: never changes Azgaar/world.json, city IDs, or lore.
import {makeCastamorAccessRoad} from './imperial-v12-core.js?v=23';
import {blueprintDistrictMetres,V7_M} from './urban-v7-core.js?v=22.0';
const P=Math.PI;
const M=V7_M;
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const radial=(a,r0,r1,w,main=true)=>{
 const pts=[];for(let k=0;k<=24;k++){const r=r0+(r1-r0)*k/24;pts.push([r*Math.cos(a),r*Math.sin(a)])}
 return {pts,w,a,main,v22:true};
};
const ring=(radius,w,seed=0)=>{
 const pts=[];for(let i=0;i<=128;i++){
  const a=2*P*i/128,r=radius*(1+.012*Math.sin(a*5+seed)+.007*Math.cos(a*9-seed));
  pts.push([Math.cos(a)*r,Math.sin(a)*r]);
 }
 return {pts,w,a:0,ring:true,main:true,v22:true};
};
function angleDiff(a,b){return Math.atan2(Math.sin(a-b),Math.cos(a-b))}
// Scenic switchbacks: enough horizontal distance to climb high city terraces on foot.
function switchbackToMonument(p,angle,{start=160,end=45,span=75,sweeps=8,width=4.5}={}){
 const ax=Math.cos(angle),az=Math.sin(angle),tx=-az,tz=ax,pt=(along,side)=>[
  p.u-ax*along+tx*side,p.v-az*along+tz*side];
 const pts=[pt(start,0)];
 for(let i=0;i<sweeps;i++){
  const along=start-(start-end)*(i+1)/sweeps,side=(i%2===0?-1:1)*span;
  const prev=pts.at(-1),target=pt(along,side);
  for(let j=1;j<=6;j++){const t=j/6;pts.push([prev[0]+(target[0]-prev[0])*t,prev[1]+(target[1]-prev[1])*t])}
 }
 const final=pt(end,0),prev=pts.at(-1);
 for(let j=1;j<=8;j++){const t=j/8;pts.push([prev[0]+(final[0]-prev[0])*t,prev[1]+(final[1]-prev[1])*t])}
 return {pts,w:width,main:true,v22:true,v22Ramp:true,processional:true};
}

// A sampled polyline is cut around monumental plazas rather than painted through palaces.
function clipRoad(road,reserves){
 if(road.access||road.v22)return [road];
 const pts=road.pts||[],samples=[];
 for(let j=1;j<pts.length;j++){
  const [a,b]=[pts[j-1],pts[j]],len=Math.hypot(b[0]-a[0],b[1]-a[1]);
  for(let k=0;k<Math.max(1,Math.ceil(len/3));k++){
   const t=k/Math.max(1,Math.ceil(len/3));samples.push([a[0]*(1-t)+b[0]*t,a[1]*(1-t)+b[1]*t]);
  }
 }if(pts.length)samples.push(pts.at(-1));
 const segments=[],free=p=>reserves.every(z=>Math.hypot(p[0]-z.u,p[1]-z.v)>=z.r);
 let open=[];for(const p of samples){if(free(p))open.push(p);else if(open.length){if(open.length>=2)segments.push(open);open=[]}}
 if(open.length>=2)segments.push(open);
 return segments.map(p=>({...road,pts:p,v22Clipped:true}));
}

/** Called after v21 planning and BEFORE planUrbanV7Site / district generation. */
export function prepareMonumentalLayoutV22(lay,site){
 if(!lay?.v21||![7,1240].includes(lay.v21.id))return false;
 const id=lay.v21.id,R=lay.Rt,port=site.portDir||0,far=port+P;
 if(id===1240){
  const h=site.imperialV12?.citadelHill;
  if(!h)return false;
  const base=h.radiusM/M+14,outer=Math.max(R*.94,base+34);
  const access=makeCastamorAccessRoad({radiusM:h.radiusM,plateauM:h.plateauM,angle:port-1.35,loops:2.65});
  const start=access.pts[0],end=access.pts.at(-1),aStart=Math.atan2(start[1],start[0]);
  lay.roads=[
   ring(base+8,3.1,.4),ring(base+(outer-base)*.39,2.8,1.0),ring(outer*.94,3.5,2.1),
   ...Array.from({length:14},(_,i)=>radial(aStart+i*2*P/14,base+5,Math.min(R*1.11,outer+35),i%3===0?3.5:2.2,i%3===0)),
   radial(aStart,Math.hypot(...start),base+11,3.5,true),
   {...access,w:3.65,v22:true,access:true,main:true}
  ];
  lay.plaza=0;lay.center='none';
  lay.gates=Array.from({length:7},(_,i)=>aStart+i*2*P/7);
  lay.v21.reserves=(lay.v21.reserves||[]).filter(r=>r.kind!=='cliff');
  lay.v21.reserves.push({kind:'Castamor cliff and exposed switchbacks',u:0,v:0,r:base-8});
  lay.v21.minSetback=2.65;
  lay.v22={id,version:22,style:'cliff-citadel',gateAngle:Math.atan2(end[1],end[0]),
   cliffRadiusM:h.radiusM,castleRadius:49,cityBaseM:base*M,accessRoad:access.pts.length};
 }else{
  const specs=lay.customDistricts||[],update=(kind,c)=>{const s=specs.find(d=>d.kind===kind);if(s)Object.assign(s,c)};
  const palaceAngle=far-.12,templeAngle=far+.92;
  update('palace',{absoluteAngle:palaceAngle,radiusFactor:.67,widthFactor:.19,label:'Cidadela e Paço Imperial'});
  update('high',{absoluteAngle:palaceAngle+.25,radiusFactor:.47,widthFactor:.22,label:'Cidade Alta — Escadarias'});
  update('noble',{absoluteAngle:palaceAngle-.67,radiusFactor:.51,widthFactor:.23,label:'Terraços Patrícios e Jardins'});
  update('temple',{absoluteAngle:templeAngle,radiusFactor:.42,widthFactor:.24,label:'Grande Catedral de Mátilla'});
  update('market',{absoluteAngle:port+.15,radiusFactor:.43,widthFactor:.21});
  lay.customDistricts=specs;
  const p={u:Math.cos(palaceAngle)*R*.67,v:Math.sin(palaceAngle)*R*.67,r:Math.max(63,R*.255),kind:'imperial-palace-v22'};
  const t={u:Math.cos(templeAngle)*R*.42,v:Math.sin(templeAngle)*R*.42,r:Math.max(48,R*.20),kind:'matilla-cathedral-v22'};
  lay.v21.reserves=(lay.v21.reserves||[]).filter(q=>q.kind!=='palace');
  lay.v21.reserves.push(p,t);
  lay.roads=lay.roads.flatMap(rd=>clipRoad(rd,[p,t]));
  // Axial routes stop at the forecourts: none pass through the sanctuaries.
  // Approach from the lower city via continuous, shallow stone switchbacks.
  // Steep straight lines from v21 are replaced, not left under the new roads.
  const palRamp=switchbackToMonument(p,palaceAngle,{start:Math.hypot(p.u,p.v)-Math.max(lay.plaza+3,18),end:46,span:80,sweeps:8,width:4.5});
  const catRamp=switchbackToMonument(t,templeAngle,{start:Math.hypot(t.u,t.v)-Math.max(lay.plaza+3,18),end:39,span:58,sweeps:5,width:4.3});
  lay.roads.push(palRamp,catRamp);
  lay.roads.push(radial(port,lay.plaza*.8,R*.92,4.1,true));
  lay.gates=[...new Set([...(lay.gates||[]),palaceAngle,templeAngle,port])];
  lay.v21.minSetback=2.7;
  lay.v22={id,version:22,style:'multi-hill-imperial',palace:{...p},cathedral:{...t},
   monumentalRoads:3,gradedSwitchbacks:2,canalBridges:true};
 }
 return true;
}

/** Called AFTER planUrbanV7Site; terrace centers follow real, already updated districts. */
export function prepareMonumentalTerrainV22(site,lay,field=null){
 if(!lay?.v22)return false;
 if(lay.v22.id===1240){
  site.v22Castamor={crag:true,passableSpiral:true};
  if(field)site.v22AccessRamps=buildMonumentalRoadGradeV22(lay.roads.filter(r=>r.access),field);
  return true;
 }
 const get=kind=>lay.customDistricts?.find(x=>x.kind===kind);
 const terrace=(kind,heightM,rad,flatTo)=>{
  const spec=get(kind);if(!spec)return null;
  const p=blueprintDistrictMetres(lay,spec,site);
  return {x:p.x,z:p.z,radiusM:rad,heightM,flatTo,falloffTo:1.40,label:spec.label};
 };
 site.urbanTerraces=[
  terrace('palace',135,Math.max(285,site.cityR*.42),.68),
  terrace('high',59,Math.max(230,site.cityR*.36),.42),
  terrace('noble',30,Math.max(180,site.cityR*.29),.39),
  terrace('temple',83,Math.max(225,site.cityR*.33),.79)
 ].filter(Boolean);
 site.v22Elucitor={
  hills:true,islandPreserved:true,
  waterway:{angle:(site.portDir||0)+.46,crossM:site.cityR*.31,
   widthM:28,startM:site.cityR*.24,endM:Math.max(1500,site.island?.harbourFacingCoastM*1.68||1500),
   bendM:43,waveM:295,basinRadiusM:34}
 };
 if(field)site.v22AccessRamps=buildMonumentalRoadGradeV22(lay.roads.filter(r=>r.v22Ramp),field);
 return true;
}

// Narrow tidal channel connected to the sea; only exists in the local Elucitor scene.
export function elucitorWaterwaySD(site,x,z){
 const w=site?.v22Elucitor?.waterway;if(!w)return Infinity;
 const a=w.angle,along=x*Math.cos(a)+z*Math.sin(a),across=-x*Math.sin(a)+z*Math.cos(a);
 const target=w.crossM+w.bendM*Math.sin(along/w.waveM+.6);
 const strip=Math.abs(across-target)-w.widthM*.5;
 const capped=Math.max(strip,w.startM-along,along-w.endM);
 const sx=w.startM*Math.cos(a)-target*Math.sin(a),sz=w.startM*Math.sin(a)+target*Math.cos(a);
 return Math.min(capped,Math.hypot(x-sx,z-sz)-w.basinRadiusM);
}
export function elucitorRidgeHeight(site,x,z){
 if(!site?.v22Elucitor||site?.v24Elucitor)return 0;
 const R=site.cityR,r=Math.hypot(x,z),a=(site.portDir||0)+P;
 // Ridgelines between urban plateaus; the river quarter remains comparatively low.
 const side=-x*Math.sin(a)+z*Math.cos(a),along=x*Math.cos(a)+z*Math.sin(a);
 const fold1=22*Math.exp(-Math.pow((along-R*.34)/(R*.22),2))*Math.exp(-Math.pow((side+R*.65)/(R*.21),2));
 const fold2=18*Math.exp(-Math.pow((along+R*.03)/(R*.18),2))*Math.exp(-Math.pow((side-R*.72)/(R*.25),2));
 const broad=9*Math.sin(x/170+site.seed*.004)*Math.sin(z/230-site.seed*.006);
 const margin=clamp((r-R*.14)/(R*.20),0,1)*clamp((R*1.18-r)/(R*.23),0,1);
 return (fold1+fold2+broad)*(site?.v23Elucitor?.35:1)*margin;
}

/** Spatially indexed drivable/walkable cut-and-fill. No heavy mesh is preloaded. */
export function buildMonumentalRoadGradeV22(roads,field){
 const M=V7_M,cell=48,limit=28,grid=new Map();let sections=0;
 for(const road of roads){
  const p=road.pts||[];if(p.length<2)continue;
  const cum=[0];for(let i=1;i<p.length;i++)cum.push(cum.at(-1)+Math.hypot(p[i][0]-p[i-1][0],p[i][1]-p[i-1][1])*M);
  const total=cum.at(-1);if(total<2)continue;
  const a=p[0],b=p.at(-1),altA=field.heightM(a[0]*M,a[1]*M),altB=field.heightM(b[0]*M,b[1]*M);
  for(let i=1;i<p.length;i++){
   const u=p[i-1],v=p[i],x0=u[0]*M,z0=u[1]*M,dx=(v[0]-u[0])*M,dz=(v[1]-u[1])*M;
   const d2=dx*dx+dz*dz;if(d2<.01)continue;
   const e0=altA+(altB-altA)*cum[i-1]/total,e1=altA+(altB-altA)*cum[i]/total;
   const section={x0,z0,dx,dz,d2,e0,e1};sections++;
   const xa=Math.floor((Math.min(x0,x0+dx)-limit)/cell),xb=Math.floor((Math.max(x0,x0+dx)+limit)/cell);
   const za=Math.floor((Math.min(z0,z0+dz)-limit)/cell),zb=Math.floor((Math.max(z0,z0+dz)+limit)/cell);
   for(let ix=xa;ix<=xb;ix++)for(let iz=za;iz<=zb;iz++){
    const key=`${ix},${iz}`;let arr=grid.get(key);if(!arr){arr=[];grid.set(key,arr)}arr.push(section);
   }
  }
 }
 return {cell,grid,sections,blendedWidthM:[12,28]};
}
export function gradedMonumentRoadHeightV22(site,x,z,natural){
 const ramp=site?.v22AccessRamps;if(!ramp?.sections)return natural;
 const list=ramp.grid.get(`${Math.floor(x/ramp.cell)},${Math.floor(z/ramp.cell)}`);
 if(!list)return natural;
 let bestD=Infinity,bestHeight=natural;
 for(const q of list){
  const t=clamp(((x-q.x0)*q.dx+(z-q.z0)*q.dz)/q.d2,0,1),
   d=Math.hypot(x-q.x0-q.dx*t,z-q.z0-q.dz*t);
  if(d<bestD){bestD=d;bestHeight=q.e0+(q.e1-q.e0)*t}
 }
 const t=clamp((bestD-12)/16,0,1);
 return natural+(bestHeight-natural)*(1-t*t*(3-2*t));
}
