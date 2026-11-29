// Silvengard v24 — Elucitor reurbanizada, em geometria local deterministica.
// Não altera o mapa político, ID da cidade, história, editor ou outras localidades.
import {buildMonumentalRoadGradeV22} from './urban-v22-core.js?v=24.0';
const PI=Math.PI,M=2.2,clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const smooth=(a,b,v)=>{const t=clamp((v-a)/(b-a),0,1);return t*t*(3-2*t)};
const pos=(a,r)=>({u:Math.cos(a)*r,v:Math.sin(a)*r});
const rotate=(u,v,a)=>[u*Math.cos(a)-v*Math.sin(a),u*Math.sin(a)+v*Math.cos(a)];
const road=(pts,w=2.45,extra={})=>({pts,w,main:w>=3.5,v24:true,...extra});
const zone=(u,v,p)=>Math.hypot(u-p.u,v-p.v)<p.r;

/** Executada APÓS a ampliação local da capital (v8), antes de createField. */
export function applyElucitorSiteV24(site,blueprint){
 if(Number(blueprint?.cityId)!==7)return false;
 // Ilha ainda cercada por mar; diminuir o vazio rural na perspectiva local.
 // Os dados Azgaar e world.json NÃO são alterados.
 site.cityR=704;site.urbanR=704;
 site.island={...site.island,radiusEastWestM:810,radiusNorthSouthM:792,
  harbourFacingCoastM:650,waterOnAllSides:true};
 site.waterKind='sea';site.lakeR=0;site.hasRiver=false;site.riverWidthM=0;
 site.port=true;site.shoreDistM=650;site.forest=Math.min(site.forest,.23);
 site.v24Revision='elucitor-portos-quarteiroes-plataforma-imperial';
 return true;
}
function gridRoads(R,turn,blocked){
 const result=[],gap=43,half=R*.894,limit=Math.ceil(half/gap);
 for(const axis of [0,1])for(let k=-limit;k<=limit;k++){
  let seq=[];const samples=Math.ceil(2*half/5);
  for(let j=0;j<=samples;j++){
   const line=-half+2*half*j/samples,bias=k*gap+Math.sin(line*.018+k*.8)*.65;
   const [u,v]=rotate(axis?bias:line,axis?line:bias,turn);
   const ok=Math.hypot(u,v)<R*.865&&!blocked(u,v);
   if(ok)seq.push([u,v]);
   else if(seq.length>1){result.push(road(seq,k%5===0?4.1:2.3));seq=[]}
   else seq=[];
  }
  if(seq.length>1)result.push(road(seq,k%5===0?4.1:2.3));
 }
 return result;
}
function portArcs(R,port,blocked){
 const list=[];
 for(const r of [R*.55,R*.68,R*.79,R*.87]){
  let pts=[];
  for(let j=-48;j<=48;j++){
   const a=port+j/48*.77,u=r*Math.cos(a),v=r*Math.sin(a);
   if(!blocked(u,v))pts.push([u,v]);
   else if(pts.length>1){list.push(road(pts,r>R*.75?3.25:3.8,{waterfront:true}));pts=[]}
   else pts=[];
  }
  if(pts.length>1)list.push(road(pts,r>R*.75?3.25:3.8,{waterfront:true}));
 }
 for(const da of [-.70,-.37,0,.37,.70]){
  const a=port+da,pts=[];
  for(let i=0;i<=45;i++){
   const r=R*(.15+.78*i/45),u=Math.cos(a)*r,v=Math.sin(a)*r;
   if(!blocked(u,v))pts.push([u,v]);
   else if(pts.length>1){list.push(road(pts,da===0?4.8:3.35,{fromHarbour:true}));pts.length=0}
  }
  if(pts.length>1)list.push(road(pts,da===0?4.8:3.35,{fromHarbour:true}));
 }
 return list;
}
function approachToPalace(p,far,R){
 const dir=[Math.cos(far),Math.sin(far)],side=[-dir[1],dir[0]];
 const pt=(from,offset)=>[p.u-dir[0]*from+side[0]*offset,p.v-dir[1]*from+side[1]*offset];
 // Alameda principal chega ao terraço alto por curva larga; sem escada infinita.
 return road([pt(R*.52,0),pt(R*.42,-27),pt(R*.30,-43),pt(R*.21,-35),pt(R*.18,5),
  pt(R*.17,33),pt(R*.135,29),pt(R*.12,0)],4.5,{v24Ramp:true,processional:true});
}
/** APÓS v23 e ANTES do planejamento dos distritos e da geometria. */
export function prepareElucitorLayoutV24(lay,site){
 if(lay?.v23?.id!==7)return false;
 const R=lay.Rt,port=site.portDir||0,far=port+PI+.08;
 const palace={...pos(far,R*.48),r:81,kind:'imperial-palace-v24'};
 const cathedral={...pos(far+1.50,R*.35),r:54,kind:'matilla-cathedral-v24'};
 const specs=lay.customDistricts||[];
 const set=(kind,a,r,w,label)=>{
  let s=specs.find(d=>d.kind===kind);
  if(!s){s={kind};specs.push(s)}
  Object.assign(s,{absoluteAngle:a,radiusFactor:r,widthFactor:w,label});
  delete s.radiusM;delete s.widthM;
 };
 set('palace',far,.48,.18,'Cidadela Imperial — Paço e Jardins');
 set('high',far+.06,.20,.22,'Cidade Alta — terraço muralhado');
 set('noble',far-.85,.52,.21,'Bairro Patrício e Vinhedos');
 set('temple',far+1.50,.35,.18,'Catedral de Mátilla e Praça Sacra');
 set('harbour',port,.72,.36,'Grande Porto Imperial');
 set('market',port+.22,.35,.24,'Mercado Baixo');
 set('craft',port-.67,.51,.20,'Oficinas e Armazéns');
 set('residential',port+1.24,.57,.29,'Cidade Baixa e Quarteirões');
 // Quarteirões adicionais preenchem os vazios entre os distritos históricos.
 specs.push({kind:'residential',label:'Quarteirões do Poente',absoluteAngle:port-1.23,radiusFactor:.57,widthFactor:.25});
 specs.push({kind:'residential',label:'Bairro dos Arcos',absoluteAngle:port+2.01,radiusFactor:.40,widthFactor:.19});
 lay.customDistricts=specs;
 lay.v22.palace=palace;lay.v22.cathedral=cathedral;
 lay.v21.reserves=(lay.v21.reserves||[]).filter(x=>x.kind!=='imperial-palace-v22'&&x.kind!=='matilla-cathedral-v22'&&x.kind!=='patrician-vineyard');
 lay.v21.reserves.push(palace,cathedral);
 lay.v21.minSetback=.45;
 lay.v21.districtDensity={...lay.v21.districtDensity,harbour:.96,market:.97,residential:.96,craft:.95,
  military:.65,high:.77,noble:.25,temple:.36,palace:.03};
 const blocked=(u,v)=>[palace,cathedral].some(z=>zone(u,v,{...z,r:z.r+5}));
 const streets=gridRoads(R,port+.32,blocked),wharf=portArcs(R,port,blocked);
 const avenue=road([[Math.cos(port)*R*.91,Math.sin(port)*R*.91],
  [Math.cos(port)*R*.67,Math.sin(port)*R*.67],
  [Math.cos(port)*R*.38,Math.sin(port)*R*.38],[0,0]],5.1,{processional:true,fromHarbour:true});
 const palaceApproach=approachToPalace(palace,far,R);
 const templeAccess=road([[0,0],[cathedral.u*.45,cathedral.v*.45],
  [cathedral.u*.70,cathedral.v*.7],[cathedral.u-Math.cos(far+1.50)*43,
   cathedral.v-Math.sin(far+1.50)*43]],4.25,{processional:true});
 lay.roads=[...streets,...wharf,avenue,palaceApproach,templeAccess];
 lay.walled=false; // substitui anel circular por muralha local poligonal próxima ao casario
 lay.plaza=10.5;lay.center='fountain';lay.gates=[port,port+PI,port+PI/2,port-PI/2];
 lay.v24={id:7,version:24,R,port,far,palace,cathedral,outerR:R*.942,
  palaceRot:-far-PI/2,cathedralRot:-(far+1.17)-PI/2,
  zones:['porto','mercado','cidade-baixa','cidade-alta','nobre','religioso'],
  roadCount:lay.roads.length,stoneScatter:false,artificialLake:false};
 // V23's vineyard is a garden reserve, not a new empty circular building exclusion.
 const noble=specs.find(s=>s.kind==='noble'),nr=R*.52;
 lay.v23.vineyard={kind:'patrician-vineyard',u:Math.cos(noble.absoluteAngle)*nr+4,
  v:Math.sin(noble.absoluteAngle)*nr-6,r:15,angle:noble.absoluteAngle-.35};
 lay.v21.reserves.push(lay.v23.vineyard);
 return true;
}
// Distance outside an oriented rectangular ward, in metres. No round dome profiles.
export function rectangleOutsideM(x,z,p){
 const dx=x-p.x,dz=z-p.z,ca=Math.cos(p.rot),sa=Math.sin(p.rot);
 const a=Math.abs(dx*ca-dz*sa)-p.halfW;
 const b=Math.abs(dx*sa+dz*ca)-p.halfD;
 return Math.hypot(Math.max(a,0),Math.max(b,0))+Math.min(Math.max(a,b),0);
}
export function elucitorPlatformHeightV24(site,x,z){
 const v=site?.v24Elucitor;if(!v)return 0;
 let h=0;
 for(const p of v.plateaus){
  const d=rectangleOutsideM(x,z,p);
  const blend=1-smooth(-p.softInner,p.softOuter,d);
  h=Math.max(h,p.heightM*blend);
 }
 return h;
}
/** Alturas de áreas muradas: cortes geométricos, sem bolhas radiais. */
export function prepareElucitorTerrainV24(site,lay,field){
 if(lay?.v24?.id!==7)return false;
 const P=lay.v24.palace,T=lay.v24.cathedral,mm=p=>({x:p.u*M,z:p.v*M});
 const upperCenter=pos(lay.v24.far,Rfrom(lay)*.19),N=mm(upperCenter);
 const plateaus=[
  {...mm(P),rot:lay.v24.palaceRot,halfW:183,halfD:144,heightM:43,softInner:16,softOuter:48,type:'palace'},
  {...N,rot:lay.v24.palaceRot,halfW:118,halfD:154,heightM:17,softInner:12,softOuter:41,type:'upper'},
  {...mm(T),rot:lay.v24.cathedralRot,halfW:94,halfD:115,heightM:9,softInner:8,softOuter:35,type:'cathedral'}
 ];
 site.urbanTerraces=[];
 site.urbanCanals=null;
 site.hasRiver=false;site.riverWidthM=0;
 if(site.v22Elucitor){site.v22Elucitor.waterway=null;site.v22Elucitor.hills=false}
 site.v24Elucitor={plateaus,version:24,removeLakes:true};
 // Geração posterior a todas as modificações do campo, sem usar as rampas antigas.
 site.v22AccessRamps=null;
 site.v22AccessRamps=buildMonumentalRoadGradeV22(lay.roads.filter(r=>r.v24Ramp),field);
 return true;
}
const Rfrom=l=>l.Rt;
/** O porto pode chegar à beira d'água, sem casas sobre a praia ou no mar. */
export function compactCityZoneV24(lay,u,v){
 const q=lay?.v24;if(q?.id!==7)return true;
 const r=Math.hypot(u,v);
 if(r>q.R*.916)return false;
 if([q.palace,q.cathedral].some(p=>Math.hypot(u-p.u,v-p.v)<p.r+4))return false;
 return true;
}
