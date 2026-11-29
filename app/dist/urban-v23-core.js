// Silvengard Atlas v23 — compact urban quarters and terrain corrections.
// These are LOCAL-scene overrides for Castamor (1240) and Elucitor (7).
// Never changes world.json, political boundaries, the canonical lore or city IDs.
import {buildMonumentalRoadGradeV22} from './urban-v22-core.js?v=24.0';
import {compactCityZoneV24} from './urban-v24-core.js?v=24.0';
const P=Math.PI,M=2.2;
const C=(v,a,b)=>Math.max(a,Math.min(b,v));
const rotate=(u,v,angle)=>[u*Math.cos(angle)-v*Math.sin(angle),u*Math.sin(angle)+v*Math.cos(angle)];
const segment=(points,width=2.2,extra={})=>({pts:points,w:width,main:width>3,v23:true,...extra});
const point=(u,v)=>[u,v];

// Keep every city on the SAME global map. This only affects the walkable 3D scene.
export function applyCompactSiteV23(site,blueprint){
 const id=Number(blueprint?.cityId);
 if(id===1240){
  // The old 440 m circular hill was bigger than the urban settlement.
  // A narrower *off-centre* escarpment lets the lower city form coherent blocks.
  site.cityR=760;site.urbanR=760;
  site.imperialV12={...site.imperialV12,citadelHill:{
   ...site.imperialV12?.citadelHill,x:-176,z:-85,
   heightM:210,plateauM:124,radiusM:295,profile:'escarpment-v23'
  }};
  site.snowCover=.07;site.snowLineM=185;site.v23Revision='castamor-compact-escarpment';
 }else if(id===7){
  site.v23Revision='elucitor-walled-quarters';
  site.forest=Math.min(site.forest,.47);
 }
 return id===7||id===1240;
}
function clippedRoad(road,exclusions,radius=0){
 const pts=road.pts||[],out=[];let open=[];
 for(let i=0;i<pts.length;i++){
  const p=pts[i],inside=exclusions.some(r=>Math.hypot(p[0]-r.u,p[1]-r.v)<r.r+radius);
  if(inside){if(open.length>1)out.push(segment(open,road.w,{...road,v23Clipped:true}));open=[]}
  else open.push(p);
 }
 if(open.length>1)out.push(segment(open,road.w,{...road,v23Clipped:true}));
 return out;
}
const districtAt=(spec,u,v,width)=>{
 const a=Math.atan2(v,u);
 Object.assign(spec,{absoluteAngle:a,radiusM:Math.hypot(u,v)*M,widthM:width*M});
};
function roadNetwork(center,turn,cols,rows,gap,active){
 const roads=[];
 // Slightly curving, closely spaced streets — not far-flung concentric rings.
 for(let n=-cols;n<=cols;n++){
  let pts=[];
  for(let k=-rows*4;k<=rows*4;k++){
   const v=k*gap/4,u=n*gap+Math.sin(v*.027+n*.42)*1.1;
   const [ru,rv]=rotate(u,v,turn),x=center.u+ru,y=center.v+rv;
   if(!active(x,y)){if(pts.length>1)roads.push(segment(pts,n%4===0?3.9:2.0));pts=[];continue}
   pts.push([x,y]);
  }
  if(pts.length>1)roads.push(segment(pts,n%4===0?3.9:2.0));
 }
 for(let n=-rows;n<=rows;n++){
  let pts=[];
  for(let k=-cols*4;k<=cols*4;k++){
   const u=k*gap/4,v=n*gap+Math.sin(u*.018-n*.45)*1.15;
   const [ru,rv]=rotate(u,v,turn),x=center.u+ru,y=center.v+rv;
   if(!active(x,y)){if(pts.length>1)roads.push(segment(pts,n%5===0?4.3:2.0));pts=[];continue}
   pts.push([x,y]);
  }
  if(pts.length>1)roads.push(segment(pts,n%5===0?4.3:2.0));
 }
 return roads;
}
function castamorAscent(hill,ang=-1.10){
 const hu=(hill.x||0)/M,hv=(hill.z||0)/M;
 const outer=(hill.radiusM||295)*.99/M,inner=52.4;
 const pts=[],steps=440,loops=2.25;
 // An approach winding on the rock face, not one of the city's residential streets.
 for(let i=0;i<=steps;i++){
  const t=i/steps,a=ang+P*2*loops*t;
  const r=outer+(inner-outer)*t+1.7*Math.sin(9*t*P)*Math.sin(t*P);
  pts.push([hu+Math.cos(a)*r,hv+Math.sin(a)*r]);
 }
 return segment(pts,4.2,{access:true,v22Ramp:true,processional:true,main:true});
}
/** Call AFTER v22 planning, BEFORE planUrbanV7Site. */
export function prepareCompactLayoutV23(lay,site){
 const id=lay?.v22?.id;if(![7,1240].includes(id))return false;
 const R=lay.Rt;
 if(id===1240){
  const hill=site.imperialV12.citadelHill,hu=hill.x/M,hv=hill.z/M,rockRadius=hill.radiusM/M;
  const town={u:108,v:48},turn=.10;
  const develop=(u,v)=>{
   const q=rotate(u-town.u,v-town.v,-turn);
   return (q[0]/230)**2+(q[1]/170)**2<1&&
    Math.hypot(u-hu,v-hv)>rockRadius*.92&&Math.hypot(u,v)<R*.94;
  };
  const network=roadNetwork(town,turn,10,7,28,develop);
  // The lower town is a contiguous crescent on the SE flank; no circumferential roads.
  const ascent=castamorAscent(hill,-1.2);
  const main=segment([point(-10,155),point(55,145),point(100,110),point(161,65),point(200,33)],5.0,{processional:true,main:true});
  lay.roads=[...network,main,ascent];
  lay.walled=false; // replaced by a smaller lower-town polygon wall (model v23)
  lay.center='none';lay.plaza=0;
  lay.gates=[-P*.23,P*.36,P*.64];
  lay.v21.reserves=[{kind:'escarpment-v23',u:hu,v:hv,r:rockRadius*.93}];
  lay.v21.minSetback=.70;
  lay.v21.districtDensity={...lay.v21.districtDensity,
   residential:.92,market:.95,harbour:.90,craft:.88,military:.67,
   noble:.20,temple:.50,high:.42,palace:.05};
  const districts={market:[108,72,50],residential:[154,6,67],
   noble:[154,-91,49],craft:[55,143,60],military:[48,-21,45],temple:[164,93,38]};
  for(const spec of lay.customDistricts||[]){
   if(districts[spec.kind])districtAt(spec,...districts[spec.kind]);
  }
  const walls=[[-62,144],[-18,196],[82,218],[200,192],[272,121],[286,12],[240,-102],[145,-151],[44,-126],[-25,-63]];
  lay.v23={id,version:23,style:'escarpment-and-walled-lower-town',town,turn,
   rock:{u:hu,v:hv,r:rockRadius},wallPolygon:walls,urbanRadius:R,accessRoad:ascent.pts.length,
   nobility:{u:154,v:-91,r:48},cityMask:{u:town.u,v:town.v,rx:230,rz:170}};
  lay.v22.style=lay.v23.style;
  lay.v22.gateAngle=Math.atan2(ascent.pts.at(-1)[1]-hv,ascent.pts.at(-1)[0]-hu);
 }else{
  const p=lay.v22.palace,t=lay.v22.cathedral,exclusions=[p,t];
  // The ring grid is real street-connected fabric, divided into walled upper,
  // religious, patrician, market and port quarters.
  const centre={u:0,v:0},active=(u,v)=>Math.hypot(u,v)<R*.845&&
    exclusions.every(e=>Math.hypot(u-e.u,v-e.v)>e.r+4);
  const streets=roadNetwork(centre,.075,11,11,28,active);
  // Keep the ceremonial ramps and principal historic avenues, trimming other roads.
  const monumental=lay.roads.filter(r=>r.v22Ramp||r.processional||r.v22);
  lay.roads=[...monumental,...streets];
  lay.v21.minSetback=.70;
  lay.v21.districtDensity={...lay.v21.districtDensity,harbour:.90,
   market:.95,residential:.94,craft:.91,high:.72,military:.68,
   noble:.19,palace:.06,temple:.25};
  lay.v23={id,version:23,style:'compact-walled-imperial-quarters',
   coreR:R*.845,monuments:[p,t],terraceWalls:true,removeArtificialCanal:true,
   gardenQuarter:'noble',royalHighCity:'palace'};
  lay.v22.style=lay.v23.style;
  lay.v22.canalBridges=false;
  const noble=lay.customDistricts?.find(d=>d.kind==='noble');
  if(noble){
   const ang=noble.absoluteAngle??0,rad=(noble.radiusM||R*.5*M)/M;
   const vineyard={kind:'patrician-vineyard',u:Math.cos(ang)*rad+12,v:Math.sin(ang)*rad-11,
    r:24,angle:ang-.55};
   lay.v21.reserves.push(vineyard);lay.v23.vineyard=vineyard;
  }
 }
 return true;
}
/** Call AFTER v22 terrain overrides. Mutates only the already-local site. */
export function prepareCompactTerrainV23(site,lay,field){
 if(!lay?.v23)return false;
 if(lay.v23.id===7){
  const district=k=>(lay.customDistricts||[]).find(s=>s.kind===k);
  const centered=(kind,heightM,radiusM,flatTo,falloffTo=1.23)=>{
   const d=district(kind);if(!d)return null;
   const ang=Number.isFinite(d.absoluteAngle)?d.absoluteAngle:0;
   const r=(d.radiusM||lay.Rt*.4*M);
   return {x:Math.cos(ang)*r,z:Math.sin(ang)*r,radiusM,heightM,flatTo,falloffTo,label:d.label||kind};
  };
  // Quieter stepped ground, rather than enormous soft isolated mounds.
  site.urbanTerraces=[
   centered('palace',73,205,.68,1.26),
   centered('high',37,172,.60,1.30),
   centered('noble',19,146,.56,1.27),
   centered('temple',40,170,.72,1.25)
  ].filter(Boolean);
  // A port on the coast remains; the invented circular lake/canal disappears.
  if(site.v22Elucitor)site.v22Elucitor.waterway=null;
  site.urbanCanals=null;
  site.v23Elucitor=true;
 }
 // Re-grade the NEW roads after the actual terrain has changed, so traversal stays possible.
 site.v22AccessRamps=null;
 if(field){
  site.v22AccessRamps=buildMonumentalRoadGradeV22(lay.roads.filter(r=>r.access||r.v22Ramp),field);
 }
 return true;
}
/** Surface mask used by every new lot, including non-street-front candidates. */
export function compactCityZoneV23(lay,u,v,district){
 if(lay?.v24?.id===7)return compactCityZoneV24(lay,u,v,district);
 const spec=lay?.v23;if(!spec)return true;
 if(spec.id===1240){
  const town=spec.town,q=rotate(u-town.u,v-town.v,-spec.turn);
  if(Math.pow(q[0]/230,2)+Math.pow(q[1]/170,2)>1)return false;
  if(Math.hypot(u-spec.rock.u,v-spec.rock.v)<spec.rock.r*.96)return false;
  return true;
 }
 if(spec.id===7){
  if(Math.hypot(u,v)>spec.coreR)return false;
  if(spec.monuments.some(p=>Math.hypot(u-p.u,v-p.v)<p.r+3))return false;
 }
 return true;
}
