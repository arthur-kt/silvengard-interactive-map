// Reproduces the real v22 city-planning pipeline without browser/WebGL.
import fs from 'node:fs';
import {siteFor,createField,M_PER_UNIT as M,smooth} from '../../app/dist/local-field.js';
import {makeLayout,buildTownV2,climateOf} from '../../app/dist/town.js';
import {applyCityBlueprint,applyBlueprintTerrain} from '../../app/dist/city-plan-core.js';
import {planUrbanV7Site} from '../../app/dist/urban-v7-core.js';
import {applyPilotSiteV21,preparePilotLayoutV21,isV21Pilot} from '../../app/dist/urban-v21-core.js';
import {prepareMonumentalLayoutV22,prepareMonumentalTerrainV22} from '../../app/dist/urban-v22-core.js';
import {applyCompactSiteV23,prepareCompactLayoutV23,prepareCompactTerrainV23} from '../../app/dist/urban-v23-core.js';
import {rng,STYLES} from '../../app/dist/settlements.js';
const D=JSON.parse(fs.readFileSync(new URL('../../app/dist/world.json',import.meta.url)));
const BP=JSON.parse(fs.readFileSync(new URL('../../app/dist/city-blueprints.json',import.meta.url))).cities;
const grid=D.grid;
const cellAt=(x,y)=>D.cells[Math.max(0,Math.min(grid.rows-1,Math.floor(y/grid.stepY)))*grid.columns+Math.max(0,Math.min(grid.columns-1,Math.floor(x/grid.stepX)))];
const H=h=>h<20?-2:1.4+Math.pow((h-18)/82,1.65)*115;
const surface=(x,y)=>H(cellAt(x,y).h);
function makePathField(lay){
  if(!lay)return()=>[0,0];
  const segs=[];
  for(const rd of lay.roads){const p=rd.pts;for(let i=0;i<p.length-1;i++)segs.push([p[i][0],p[i][1],p[i+1][0],p[i+1][1],rd.w])}
  const cell=26,grid=new Map(),put=(x,y,i)=>{const k=Math.floor(x/cell)+','+Math.floor(y/cell);let l=grid.get(k);if(!l){l=[];grid.set(k,l)}l.push(i)};
  segs.forEach((s,i)=>{const[x0,y0,x1,y1,w]=s,pad=w+2;const ax=Math.min(x0,x1)-pad,bx=Math.max(x0,x1)+pad,ay=Math.min(y0,y1)-pad,by=Math.max(y0,y1)+pad;
   for(let x=ax;x<=bx+cell;x+=cell)for(let y=ay;y<=by+cell;y+=cell)put(x,y,i)});
  const plaza=lay.plaza,Rt=lay.Rt;
  return (u,v)=>{
   const r=Math.hypot(u,v);if(r>Rt*1.4)return[0,0];
   let dirt=0,cob=0;
   if(r<plaza+.5)cob=1-smooth(plaza-.2,plaza+.7,r);
   const list=grid.get(Math.floor(u/cell)+','+Math.floor(v/cell));
   if(list)for(const i of list){
    const[x0,y0,x1,y1,w]=segs[i],dx=x1-x0,dy=y1-y0,L2=dx*dx+dy*dy||1;
    const t=Math.max(0,Math.min(1,((u-x0)*dx+(v-y0)*dy)/L2));
    const d=Math.hypot(u-x0-dx*t,v-y0-dy*t),k=1-smooth(w*.55,w*.95,d);
    if(k>0){const inside=Math.hypot(x0+dx*t,y0+dy*t)<Rt*.95;if(inside)cob=Math.max(cob,k);else dirt=Math.max(dirt,k)}
   }
   return[Math.min(1,dirt+cob*.15),cob];
  };
 }


export function makeMonumentalCity(id,{districtScale=1.16}={}){
 const c=D.cities.find(c=>c.i===id),bp=BP[id];if(!c||!bp)throw Error(`city ${id} missing`);
 const pop=c.demographics?.population??(c.population||10)*2000;
 const site=siteFor({D,point:[c.x,c.y],cellAt,surface,population:pop,city:c});
 applyBlueprintTerrain(site,bp);applyPilotSiteV21(site,bp);applyCompactSiteV23(site,bp);
 if(id===7){site.cityR*=districtScale;site.urbanR=site.cityR;site.shoreDistM*=districtScale>1.2?1.08:1.03;
  if(site.island){const factor=districtScale>1.2?1.08:1.04;site.island.radiusEastWestM*=factor;site.island.radiusNorthSouthM*=factor;}}
 if(id===1240){site.snowCover=.075;site.snowLineM=185;site.snowy=false;site.forest=Math.min(site.forest,.42);}
 const field=createField(site); // same mutable site as the real street runtime
 const rand=rng(bp.seed),kind=bp.pattern==='ruins'?'ruins':bp.pattern==='steppe-camp'?'camp':c.capital?'capital':site.port?'port':'town';
 const lay=makeLayout({pop,capital:!!c.capital,village:false,fort:false,rand,port:site.port,kind,
  radiusUnits:isV21Pilot(id)?site.cityR/M:null});
 lay.cx=c.x;lay.cy=c.y;lay.walled=!!(c.walls||c.capital||c.citadel);
 applyCityBlueprint(lay,bp,site);preparePilotLayoutV21(lay,site,bp);
 prepareMonumentalLayoutV22(lay,site);prepareCompactLayoutV23(lay,site);planUrbanV7Site(site,lay,bp);
 prepareMonumentalTerrainV22(site,lay,field);prepareCompactTerrainV23(site,lay,field);
 const G=(mx,my)=>field.heightM((mx-c.x)*M,(my-c.y)*M)/M;
 const isLand=(mx,my)=>{const x=(mx-c.x)*M,z=(my-c.y)*M;return field.heightM(x,z)>.55&&field.depthM(x,z)<.05};
 const output=buildTownV2({b:c,cx:c.x,cy:c.y,lay,rand,climate:climateOf(cellAt(c.x,c.y)),color:'#345678',G,
  landAt:isLand,toW:(mx,my)=>[mx-c.x,my-c.y],addSolid:()=>{},pathAt:makePathField(lay),
  footprintY:(mx,my)=>G(mx,my),special:false,field,site,blueprint:bp,blocked:()=>false,style:STYLES.temperate,production:[]});
 return {id,c,bp,site,lay,field,output,G};
}
if(import.meta.url===new URL(`file://${process.argv[1]}`).href){
 const ids=process.argv.slice(2).map(Number);if(!ids.length)ids.push(7,1240);
 for(const id of ids){const o=makeMonumentalCity(id),{lay,site,field,output}=o;
  const groups=output.groups;let mesh=0,tris=0;
  for(const group of groups)group.traverse(x=>{if(x.isMesh){mesh++;tris+=(x.geometry.index?.count||x.geometry.attributes?.position?.count||0)/3;}});
  const summary={id,name:o.c.name,R:lay.Rt,cityR:site.cityR,hill:field.heightM(0,0),v22:lay.v22,
   cathedral:lay.matillaCathedralV22,palaces:lay.palaceComplexes?.length,
   bridges:lay.bridges?.length||0,buildings:output.prefabSlots?.length||0,
   mesh,triangles:Math.round(tris)};
  console.log(JSON.stringify(summary));
  for(const group of groups)group.traverse(x=>x.geometry?.dispose?.());
 }
}
