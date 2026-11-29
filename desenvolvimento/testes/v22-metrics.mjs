import {makeMonumentalCity} from './v22-cities-smoke.mjs';
for(const id of [7,1240]){
 const o=makeMonumentalCity(id),{lay,field}=o,access=lay.roads.find(r=>r.access);
 const findRoads=(r)=>{const grades=[];let path=0;for(let i=1;i<r.pts.length;i++){const a=r.pts[i-1],b=r.pts[i],dist=Math.hypot(b[0]-a[0],b[1]-a[1])*2.2;if(dist<.1)continue;path+=dist;grades.push(Math.abs(field.heightM(...b.map(q=>q*2.2))-field.heightM(...a.map(q=>q*2.2)))/dist)}grades.sort((a,b)=>a-b);return {lenM:Math.round(path),grade95:grades[Math.floor(grades.length*.95)],gradeMax:grades.at(-1)}};
 if(access)console.log('access',id,findRoads(access),`from ${field.heightM(...access.pts[0].map(x=>x*2.2)).toFixed(1)}m to ${field.heightM(...access.pts.at(-1).map(x=>x*2.2)).toFixed(1)}m`);
 if(id===7){
  const p=lay.v22.palace,t=lay.v22.cathedral, w=o.site.v22Elucitor?.waterway;
  console.log('landmarks',Object.fromEntries([['palace',p],['cathedral',t]].map(([n,c])=>[n,{u:c.u,v:c.v,groundM:field.heightM(c.u*2.2,c.v*2.2),soil:field.shoreM(c.u*2.2,c.v*2.2)}])));
  console.log('terraces',o.site.urbanTerraces);
  console.log('canal',w,'riverSampleSD',field.debug.elucitorWaterwaySD(Math.cos(w.angle)*w.startM-Math.sin(w.angle)*w.crossM,Math.sin(w.angle)*w.startM+Math.cos(w.angle)*w.crossM));
  console.log('avenue',lay.roads.filter(x=>x.v22&&x.main).map(x=>findRoads(x)));
 }
 console.log('roles',o.output.urbanV21?.roles,'slots',o.output.prefabSlots?.length);
 for(const g of o.output.groups)g.traverse(n=>n.geometry?.dispose());
}
