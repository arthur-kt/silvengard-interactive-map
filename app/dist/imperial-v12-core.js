// Silvengard v12 — paisagismo imperial e geografia local (matematica pura).
// Os perfis modificam apenas as cenas locais, nao o mapa politico.
export const IMPERIAL_V12_M=2.2;
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const smooth=(a,b,x)=>{const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t)};
export function castamorHillHeight(site,x,z){
 const hill=site?.imperialV12?.citadelHill;
 if(!hill)return 0;
 const dx=x-(hill.x||0),dz=z-(hill.z||0),r=Math.hypot(dx,dz);
 if(hill.profile==='escarpment-v23'){
  // Irregular high rock with a steep face and an offset summit. No concentric cake tiers.
  const a=Math.atan2(dz,dx),H=hill.heightM||210;
  const jagged=1+.060*Math.sin(a*5+1.18)+.030*Math.sin(a*9-1.4)+.015*Math.cos(a*2+.3);
  const rr=Math.hypot(dx,dz)/jagged;
  const summit=1-smooth(121,151,rr);
  const shelf=1-smooth(151,285,rr);
  const crack=(Math.sin(dx*.093+dz*.058)*Math.cos(dx*.028-dz*.087)
    +.64*Math.sin(dx*.19-dz*.12)+.38*Math.cos(dx*.32+dz*.27));
  const face=smooth(119,157,rr)*(1-smooth(274,308,rr));
  const facets=Math.pow(Math.abs(Math.sin(a*7.5+rr*.019)),1.3)*6.4;
  return Math.max(0,H*(.84*summit+.16*shelf)+face*(crack*4.8-facets));
 }
 if(hill.profile==='monumental-v22'){
  // Broad accessible summit / sheer inner crag / lower rock skirt. The 2.65-turn
  // ramp lets the pedestrian ascend gradually despite the dramatic face.
  const H=hill.heightM||225;
  const upper=1-smooth(hill.plateauM*.84,hill.plateauM*1.83,r);
  const lower=1-smooth(hill.plateauM*1.65,hill.radiusM,r);
  const rough=(Math.sin(dx*.037+dz*.021)*Math.cos(dz*.043-dx*.017)+
   Math.sin(dx*.095-dz*.061)*.42)*2.9;
  const exposed=smooth(hill.plateauM*.82,hill.plateauM*1.14,r)*(1-smooth(hill.radiusM*.87,hill.radiusM,r));
  return H*(upper*.74+lower*.26)+rough*exposed;
 }
 const plateau=hill.plateauM||78,edge=hill.radiusM||275;
 return (hill.heightM||78)*(1-smooth(plateau,edge,r));
}
export function miningPassPoint(site,forwardM,acrossM=0){
 const a=site?.imperialV12?.miningPass?.angle||0;
 return {x:Math.cos(a)*forwardM-Math.sin(a)*acrossM,
         z:Math.sin(a)*forwardM+Math.cos(a)*acrossM};
}
export function miningRidgeHeight(site,x,z){
 const mine=site?.imperialV12?.miningPass;
 if(!mine)return 0;
 const a=mine.angle||0,forward=x*Math.cos(a)+z*Math.sin(a),across=-x*Math.sin(a)+z*Math.cos(a);
 const center=mine.centerM||188,span=mine.spreadM||116,half=mine.halfLengthM||520;
 const profile=Math.exp(-Math.pow((forward-center)/span,2));
 const taper=1-smooth(half*.76,half*1.15,Math.abs(across));
 // Desfiladeiro baixo e caminhavel, ladeado por paredes rochosas de verdade.
 const low=smooth((mine.passageHalfM||12)*.72,(mine.passageHalfM||12)*3,Math.abs(across));
 return Math.max(0,(mine.heightM||95)*profile*taper*low);
}
export function makeCastamorAccessRoad({radiusM=275,plateauM=78,angle=0,M=IMPERIAL_V12_M,loops=1.7}={}){
 const pts=[],outer=radiusM*.99/M,inner=plateauM*.73/M;
 const count=360;
 // Radius decreases as angle advances: a continuous cart-width serpentine ramp.
 for(let i=0;i<=count;i++){
  const t=i/count,r=outer+(inner-outer)*t,a=angle+loops*2*Math.PI*t;
  pts.push([Math.cos(a)*r,Math.sin(a)*r]);
 }
 return {pts,w:3.3,main:true,access:true,a:angle,loops};
}
export function rimaeRampartLine(angle,startM=230,endM=1500,stepM=46){
 const points=[];for(let m=startM;m<endM;m+=stepM){points.push({x:Math.cos(angle)*m,z:Math.sin(angle)*m,m});}
 points.push({x:Math.cos(angle)*endM,z:Math.sin(angle)*endM,m:endM});
 return points;
}
export function cityImperialRole(cityId){
 const ids={1240:'castamor',20:'lorvus',1244:'alia',27:'tramor',15:'rimae-fort',17:'rimae-fort',28:'rimae-fort',161:'rimae-market'};
 return ids[Number(cityId)]||null;
}
