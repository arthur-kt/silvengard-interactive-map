import {makeMonumentalCity} from './v23-cities-smoke.mjs';
const M=2.2;
for(const id of [7,1240]){
 const o=makeMonumentalCity(id),{field,lay,site,output}=o;
 const road=lay.roads.find(x=>x.access);
 let max=0,avg=0,count=0,L=0;
 if(road)for(let i=1;i<road.pts.length;i++){
  const a=road.pts[i-1],b=road.pts[i],step=Math.hypot(b[0]-a[0],b[1]-a[1])*M;
  if(step<.01)continue;
  const h=field.heightM(a[0]*M,a[1]*M),h1=field.heightM(b[0]*M,b[1]*M);
  const slope=Math.abs(h1-h)/step;
  max=Math.max(max,slope);avg+=slope;count++;L+=step;
 }
 const hill=site.imperialV12?.citadelHill;
 const summary={
  id,slots:output.prefabSlots.length,roles:output.urbanV21?.roles,
  avgWidth:output.prefabSlots.reduce((a,x)=>a+x.w,0)/output.prefabSlots.length,
  avgFloors:output.prefabSlots.reduce((a,x)=>a+x.floors,0)/output.prefabSlots.length,
  radii:lay.Rt,hill:hill?{x:hill.x,z:hill.z,top:field.heightM(hill.x,hill.z),slopeE:field.heightM(hill.x+175,hill.z),slopeW:field.heightM(hill.x-175,hill.z),slopeS:field.heightM(hill.x,hill.z+175),background:field.heightM(1000,1000)}:undefined,
  road:road?{pts:road.pts.length,maxGrade:max,meanGrade:avg/count,lenM:L}:undefined,
  monument:lay.v23?.monumentStats,waterway:site.v22Elucitor?.waterway??null,bridges:lay.bridges?.length,
  terraces:site.urbanTerraces?.map(x=>({label:x.label,heightM:x.heightM,radiusM:x.radiusM})),
  reserve:lay.v21.reserves.length
 };
 console.log(JSON.stringify(summary));
 output.groups.forEach(g=>g.traverse(x=>x.geometry?.dispose?.()));
}
