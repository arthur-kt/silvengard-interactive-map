// SILVENGARD ATLAS v22 — genuine in-scene geometry, NOT concept-art images.
// Castamor: a high inhabited mountain citadel reached by a long switchback road.
// Elucitor: separated, immense imperial palace and monumental Matilla cathedral.
// Uses the existing merged Mesher: all primitives of one material become one draw call.
import {addTower,addBanner,addWallSegment,tc} from './settlements.js?v=20.0';
const PI=Math.PI;
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
const delta=(a,b)=>Math.atan2(Math.sin(a-b),Math.cos(a-b));
const stone=tc('#c7c4bb'),light=tc('#e1d6c0'),shadow=tc('#898b92'),slate=tc('#4d5869'),
 ivory=tc('#ece2c9'),gold=tc('#d8bd81'),pale=tc('#d6d0c2'),port=tc('#756d66');
function frame(env,origin,rot=0,scale=1){
 const [u,v]=origin,[wx,wz]=env.world(u,v),y=env.G(env.cx+u,env.cy+v)+.07;
 const c=Math.cos(rot),s=Math.sin(rot),relative=(dx,dz)=>[u+dx*c+dz*s,v-dx*s+dz*c];
 const place=(dx,dz)=>{const [uu,vv]=relative(dx*scale,dz*scale),[x,z]=env.world(uu,vv);return [x,z,uu,vv]};
 const box=(kind,dx,dz,w,h,deep,up=0,tint=stone)=>{
  const [x,z]=place(dx,dz);env.m.box(kind,w*scale,h*scale,deep*scale,{at:[x,y+up*scale,z],rot,tint});
 };
 const cylinder=(kind,dx,dz,r0,r1,h,sides,up=0,tint=stone)=>{
  const[x,z]=place(dx,dz);env.m.cyl(kind,r0*scale,r1*scale,h*scale,sides,{at:[x,y+up*scale,z],rot,tint});
 };
 const tower=(dx,dz,r,h,capH=12,base=0,tint=stone,roof=slate)=>{
  const[x,z,uu,vv]=place(dx,dz);addTower(env.m,{at:[x,y+base*scale,z],r:r*scale,h:h*scale,capH:capH*scale,sides:10,tint,capTint:roof,slits:true});
  env.addSolid?.(env.cx+uu,env.cy+vv,r*scale*.83);
 };
 const banner=(dx,dz,up,h,color)=>{const[x,z]=place(dx,dz);addBanner(env.m,{at:[x,y+up*scale,z],h:h*scale,color,scale:1.7*scale})};
 const solid=(dx,dz,r)=>{const[, ,uu,vv]=place(dx,dz);env.addSolid?.(env.cx+uu,env.cy+vv,r*scale)};
 return {u,v,wx,wz,y,rot,place,relative,box,cylinder,tower,banner,solid};
}

function gateSegment(env,one,two,height,width,color){
 const a=env.world(one[0],one[1]),b=env.world(two[0],two[1]);
 addWallSegment(env.m,{a,b,y:Math.min(env.G(env.cx+one[0],env.cy+one[1]),env.G(env.cx+two[0],env.cy+two[1]))+.08,
  h:height,t:width,tint:color,crenel:true});
}

/** Tall cliff-spire inspired by the supplied *silhouette*, with a working lower town. */
export function buildCastamorCitadelV22(env){
 const {lay,site,m,cx,cy,world,G,addSolid,color}=env;
 const hill=lay.imperialV12?.citadelHill;if(!hill)return null;
 const isV23=lay.v23?.id===1240,offU=isV23?(hill.x||0)/2.2:0,offV=isV23?(hill.z||0)/2.2:0;
 const offset=(u,v)=>[u+offU,v+offV],F=frame(env,[offU,offV]);
 const ang=lay.v22?.gateAngle??-PI/2,outerR=49,segments=28;
 // A paved and stepped stone summit, surrounded by a ring wall. No residences here.
 if(!isV23){
  F.cylinder('stone',0,0,outerR-5,outerR-5,1.25,36,-.7,shadow);
  F.cylinder('stone',0,0,outerR-10,outerR-10,.36,36,.30,light);
 }
 let walls=0,towers=0;
 for(let i=0;i<segments;i++){
  const a0=2*PI*i/segments,a1=2*PI*(i+1)/segments,mid=(a0+a1)/2;
  if(Math.abs(delta(mid,ang))<.17)continue;
  gateSegment(env,offset(Math.cos(a0)*outerR,Math.sin(a0)*outerR),
   offset(Math.cos(a1)*outerR,Math.sin(a1)*outerR),13.5,2.8,pale);walls++;
 }
 for(let i=0;i<10;i++){
  const a=2*PI*i/10+.08,r=outerR;
  F.tower(Math.cos(a)*r,Math.sin(a)*r,3.45,i%3===0?32:25,i%3===0?15:11,0,stone,slate);towers++;
 }
 // Gate at the terminus of the 2.65-turn path: twin barbicans, raised lintel, no blocking slab.
 for(const sg of[-1,1]){
  const a=ang+sg*.19;
  F.tower(Math.cos(a)*outerR,Math.sin(a)*outerR,4.2,29,16,0,pale,slate);towers++;
 }
 const gateX=Math.cos(ang)*outerR,gateZ=Math.sin(ang)*outerR;
 const front=frame(env,offset(gateX,gateZ),-ang-PI/2);
 front.box('stone',0,0,16,4,4,11,pale);
 front.box('gold',0,0,7,.65,4,15,light);
 front.banner(0,-3,17,6,color||'#9a7444');
 // Inner enceinte, upper courtyard and a gothic vertical cluster in the summit.
 F.box('stone',0,-10,58,2.0,54,-.5,port);
 for(const x of[-27,27]){
  F.box('stone',x,-10,2.8,12,54,1,stone);
  for(let z=-30;z<=13;z+=5)F.box('stone',x,z,3.2,1.8,3.2,12.8,light);
 }
 F.box('stone',0,-36,57,12,2.8,1,stone);
 F.box('stone',-18,-11,25,29,26,1.0,pale);
 F.box('roof',-18,-11,27,3,28,30,slate);
 F.box('stone',17,-17,28,34,23,1.0,light);
 F.box('roof',17,-17,30,3.7,24,35,slate);
 // The main donjon's spire rises far above all lower-town roofs.
 F.box('stone',0,-14,21,48,23,2.2,ivory);
 F.box('stone',0,-14,23,3.7,25,47.5,stone);
 F.tower(0,-14,8,66,26,3.5,light,slate);towers++;
 for(const [x,z,h] of [[-20,-26,44],[20,-30,52],[-31,14,35],[30,11,43],[-13,21,35],[12,19,39]]){
  F.tower(x,z,3.9+(h>48?.3:0),h,15,1.5,pale,slate);towers++;
 }
 // Window ribbons, crenelations, galleries and vertical buttresses (visible from afar).
 for(const x of[-8,-3,3,8])for(const h of[15,24,33,42])
  F.box('glass',x,0,1.1,4.8,.24,h,tc('#456278'));
 for(let z=-24;z<=7;z+=7)for(const x of[-13,13]){
  F.box('stone',x,z,1.9,25,3,3,shadow);
  F.box('glass',x+Math.sign(x)*1.7,z,.20,5.5,1.1,22,tc('#384b58'));
 }
 F.box('stone',0,9,39,9,17,1.2,light);
 F.box('roof',0,9,41,3,18,10,slate);
 for(const x of[-31,31]){
  F.box('stone',x,12,14,14,17,1,port);
  F.tower(x,12,3.3,23,13,8,stone,slate);towers++;
 }
 F.banner(-11,3,41,9,color||'#b49a64');F.banner(11,3,41,9,color||'#b49a64');
 F.banner(0,-14,89,8,color||'#b49a64');
 F.solid(0,-14,12);F.solid(-18,-11,10);F.solid(17,-17,10);
 // Exterior buttressed platform and rock-facing artillery terraces at different levels.
 for(const r of(isV23?[]:[67,91])){
  const steps=r===67?22:27;
  for(let i=0;i<steps;i++){
   const a=2*PI*i/steps,a2=2*PI*(i+1)/steps;
   if(Math.abs(delta(a,ang))<.17||i%4===0)continue;
   const u=Math.cos(a)*r,v=Math.sin(a)*r,p=Math.cos(a2)*r,q=Math.sin(a2)*r;
   if(G(cx+u,cy+v)<1||G(cx+p,cy+q)<1)continue;
   gateSegment(env,offset(u,v),offset(p,q),r===67?4.5:3.0,r===67?1.6:1.1,shadow);
  }
  for(let j=0;j<6;j++){
   const a=(j+.5)*2*PI/6+.42;
   if(Math.abs(delta(a,ang))<.20)continue;
   const u=offU+Math.cos(a)*r,v=offV+Math.sin(a)*r,[x,z]=world(u,v),gy=G(cx+u,cy+v);
   addTower(m,{at:[x,gy+.04,z],r:2.3,h:10+(j%3)*2,capH:6,sides:9,tint:stone,capTint:slate});towers++;
  }
 }
 // V23: rock buttresses and the LOWER TOWN's own polygonal curtain wall.
 // No second or third concentric cylinder around the escarpment.
 if(isV23){
  for(const [a,r,h] of [[.12,58,18],[1.16,72,13],[2.35,62,15],[3.38,78,13],[4.36,64,18],[5.26,70,14]]){
   const u=offU+Math.cos(a)*r,v=offV+Math.sin(a)*r,[x,z]=world(u,v),gy=G(cx+u,cy+v);
   if(gy>0)m.box('stone',3.3,h,5.0,{at:[x,gy-1,z],rot:-a,tint:tc('#84837e')});
  }
  const polygon=lay.v23.wallPolygon||[];
  for(let j=0;j<polygon.length;j++){
   const a=polygon[j],b=polygon[(j+1)%polygon.length],len=Math.hypot(b[0]-a[0],b[1]-a[1]);
   const pieces=Math.ceil(len/8);
   for(let k=0;k<pieces;k++){
    const t0=k/pieces,t1=(k+1)/pieces,mid=(t0+t1)/2,
      x=a[0]*(1-mid)+b[0]*mid,z=a[1]*(1-mid)+b[1]*mid;
    const gate=Math.hypot(x-272,z-121)<10||Math.hypot(x-145,z+151)<10||Math.hypot(x+62,z-144)<10;
    if(gate)continue;
    const u=a[0]*(1-t0)+b[0]*t0,v=a[1]*(1-t0)+b[1]*t0,
      uu=a[0]*(1-t1)+b[0]*t1,vv=a[1]*(1-t1)+b[1]*t1;
    if(G(cx+u,cy+v)>.6&&G(cx+uu,cy+vv)>.6){gateSegment(env,[u,v],[uu,vv],5.2,1.8,pale);walls++}
   }
  }
  for(const [u,v] of [[272,121],[145,-151],[-62,144],[82,218],[240,-102]]){
   const [x,z]=world(u,v),gy=G(cx+u,cy+v);
   if(gy>0){addTower(m,{at:[x,gy,z],r:3.4,h:15,capH:6,sides:10,tint:pale,capTint:slate});towers++;}
  }
 }
 // The spiraling road is visibly supported by parapets, gates and occasional buttresses.
 let parapets=0;
 const road=lay.roads.find(r=>r.access),pts=road?.pts||[];
 for(let i=5;i+3<pts.length;i+=4){
  const a=pts[i],b=pts[i+3],dx=b[0]-a[0],dz=b[1]-a[1],len=Math.hypot(dx,dz);
  if(len<.4)continue;
  const n=[-dz/len,dx/len],mid=[(a[0]+b[0])/2,(a[1]+b[1])/2],sg=Math.sign(n[0]*mid[0]+n[1]*mid[1])||1;
  const off=(road.w||3.5)*1.05+.8;
  const start=[a[0]+sg*n[0]*off,a[1]+sg*n[1]*off];
  const end=[b[0]+sg*n[0]*off,b[1]+sg*n[1]*off];
  const [x,z]=world(...start),[xx,zz]=world(...end),gy=Math.min(G(cx+start[0],cy+start[1]),G(cx+end[0],cy+end[1]));
  const L=Math.hypot(xx-x,zz-z),yaw=Math.atan2(-(zz-z),xx-x);
  m.box('stone',L+1,1.8,.66,{at:[(x+xx)/2,gy+.05,(z+zz)/2],rot:yaw,tint:tc('#989590')});parapets++;
  if(i%28<4){m.box('stone',1.25,3.5,1.7,{at:[(x+xx)/2,gy-2.0,(z+zz)/2],tint:port})}
 }
 lay.v22.monumentStats={castleTowers:towers,castleWalls:walls,roadParapets:parapets,castleHeightUnits:92};
 return {castle:true,style:isV23?'asymmetric-escarpment-v23':'vertical-gothic-cliff',towers,walls,roadParapets:parapets,radius:outerR,height:92,
  summitElevationM:Math.round(G(cx+offU,cy+offV)*2.2)};
}

/** A distinct hilltop IMPERIAL palace with large open gardens and processional front. */
export function buildElucitorPalaceV22(env){
 const {lay,d,m,cx,cy,G,landAt,color}=env;
 if(!landAt(cx+d.u,cy+d.v))return null;
 const rot=-d.ang-PI/2,F=frame(env,[d.u,d.v],rot,lay?.v24?.id===7?1.13:1),w=61,deep=42;
 // Three successive monumental courts; a gap in the south wall admits the main boulevard.
 F.box('stone',0,0,126,1.8,89,-.85,shadow);
 for(const side of[-1,1]){
  F.box('stone',side*w,0,3.1,13,88,.6,pale);
  // Full back rampart; front rampart broken into two side wings at the gate.
  if(side<0)F.box('stone',0,-deep,123,13,3.2,.6,pale);
  else for(const sx of[-1,1])F.box('stone',sx*35,deep,53,13,3.2,.6,pale);
  for(let i=-5;i<=5;i++){
   F.box('stone',side*w,i*7.5,3.5,1.3,3.6,13.5,light);
   if(Math.abs(i)>1)F.box('stone',i*10.7,-side*deep,3.8,1.3,3.8,13.5,light);
  }
 }
 // An actual open ground-level portal, with a 10.8-unit-high arched lintel.
 F.box('stone',0,deep,18,4.6,4.5,10.8,pale);
 for(const x of[-11,11])F.tower(x,deep,4.4,30,12,0,pale,slate);
 for(const x of[-w,w])for(const z of[-deep,deep])F.tower(x,z,5.2,32,15,0,light,slate);
 // Palatial nave, two wings, domed senate hall and a soaring imperial lantern.
 F.box('stone',0,-12,33,40,30,1.9,ivory);
 F.box('stone',0,-12,37,3.5,34,41.7,stone);
 F.cylinder('stone',0,-15,11,10,27,14,44,light);
 F.cylinder('gold',0,-15,12,0,18,14,71,gold);
 F.tower(0,-15,5.0,85,21,2.2,ivory,slate);
 for(const side of[-1,1]){
  F.box('stone',side*36,-13,30,27,29,1.5,stone);
  F.box('roof',side*36,-13,32,4.4,31,28.3,tc('#8a5e4f'));
  F.tower(side*39,-28,4.1,46,17,1.8,pale,slate);
  F.tower(side*45,5,3.8,37,13,1.8,stone,slate);
  // Rhythm of colonnades and imperial loggias facing the city.
  for(let i=0;i<6;i++){
   const x=side*(10+i*8);
   F.cylinder('stone',x,24,.65,.62,15,10,.8,ivory);
   F.box('stone',x,24,2.0,.7,2.1,15.7,light);
  }
  F.box('stone',side*32,24,57,2.3,8.0,16.4,pale);
 }
 for(const x of[-9,-4,4,9])for(const h of[14,24,34])F.box('glass',x,4,.75,4.7,.28,h,tc('#476878'));
 // Garden parterres and pavilions keep the estate open instead of burying it in houses.
 for(const s of[-1,1])for(const z of[10,22]){
  const x=s*24;
  F.box('stone',x,z,19,.20,10,.35,port);
  for(let j=0;j<4;j++)F.cylinder('stone',x-7+j*4.5,z-2,.5,.48,5.3,8,.6,light);
 }
 F.cylinder('stone',0,25,6.8,6.8,.4,20,.65,light);
 F.cylinder('gold',0,25,.85,.65,6.0,10,1.0,gold);
 for(const z of[52,57,62,67,72]){
  const [x,wz,uu,vv]=F.place(0,z),ground=G(cx+uu,cy+vv);
  m.box('stone',24,.55,3.4,{at:[x,ground+.05,wz],rot,tint:light});
 }
 F.banner(-15,36,37,6,color);F.banner(15,36,37,6,color);
 F.solid(0,-14,14);for(const side of[-1,1]){F.solid(side*36,-13,11);F.solid(side*w,0,2.2)}
 const radius=lay?.v24?.id===7?81:71;
 lay.v22.monumentStats={...(lay.v22.monumentStats||{}),palaceRadius:radius,palaceTowerHeight:lay?.v24?.id===7?Math.round(106*1.13):106};
 return {u:d.u,v:d.v,radius,height:106,style:'imperial-monumental-v22',label:'Paço Imperial de Elucitor'};
}

/** Very large, cathedral-scale sanctuary, including the traditional high circular core. */
export function buildMatillaCathedralV22(env){
 const {lay,d,m,cx,cy,G,landAt,addSolid,color}=env;
 if(!landAt(cx+d.u,cy+d.v))return null;
 const rot=-d.ang-PI/2,F=frame(env,[d.u,d.v],rot,lay?.v24?.id===7?.72:1);
 // A processional platform and a long nave make the basilica unmistakable.
 F.box('stone',0,-2,72,1.35,108,-.65,tc('#c6bead'));
 F.box('stone',0,-9,33,37,71,.50,ivory);
 F.box('roof',0,-9,35,7.1,73,37.7,slate);
 F.box('stone',0,-21,61,30,22,.6,light);  // transept
 F.box('roof',0,-21,62,6.7,24,30.4,slate);
 // Cylindrical high crossing tower: recognizable from the earlier Matilla design,
 // but now proportionate to a monumental cathedral.
 F.cylinder('stone',0,-25,17.2,16.4,52,24,3.1,ivory);
 for(const y of[18,34,51])F.cylinder('stone',0,-25,18,17.6,1.25,24,y,pale);
 F.cylinder('roof',0,-25,18.3,0,23,24,55,slate);
 F.tower(0,-25,3.3,80,18,3.5,ivory,slate);
 // Twin towers + monumental west facade, rose window and clustered spires.
 for(const side of[-1,1]){
  F.box('stone',side*22,31,16,40,18,.7,light);
  F.tower(side*22,31,7.6,73,21,1.0,pale,slate);
  F.tower(side*31,19,3.8,51,15,1,light,slate);
  F.banner(side*15,37,26,6,color||'#c8af70');
  for(let j=0;j<8;j++){
   const z=-37+j*7;
   F.box('stone',side*17.4,z,2.4,32,4.4,.6,stone);
   F.box('glass',side*16.65,z,.27,13.5,3.1,13.0,tc('#5b7694'));
   F.box('stone',side*19,z,2.7,1.5,5,33.3,pale);
  }
 }
 F.box('stone',0,31,42,46,9,1.0,light);
 F.box('stone',0,31,23,3.0,9,46,ivory);
 F.cylinder('gold',0,35,6.8,6.8,.9,20,33,gold); // circular rose-window frame
 F.cylinder('glass',0,35,5.5,5.5,.2,20,33.8,tc('#577b93'));
 F.box('wood',0,36,9.5,14,1.0,1.0,port);
 for(const side of[-1,1])F.box('stone',side*5,36.1,1.3,15,1.9,1.0,pale);
 // Rhythmic flying buttresses stepping along the nave in two visible lines.
 for(const side of[-1,1])for(let i=0;i<8;i++){
  const z=-39+i*9;
  F.box('stone',side*21.5,z,2.4,22,3.1,.8,stone);
  F.box('stone',side*18.6,z,6.8,1.7,3.4,21.4,ivory);
  F.box('stone',side*22.3,z,2.8,2.5,4.0,22.7,light);
 }
 // Chapels around transept and tall sanctuary at the eastern end.
 for(const side of[-1,1])F.tower(side*31,-28,5.2,44,17,.9,light,slate);
 F.box('stone',0,-47,26,30,21,1,light);
 F.cylinder('roof',0,-52,13.9,0,16,16,30,slate);
 // Forecourt and broad stair, with statues and lanterns outside the sanctuary.
 F.cylinder('stone',0,56,25,25,.45,20,.30,pale);
 for(const z of[57,62,67]){
  const [x,zz,uu,vv]=F.place(0,z),y=G(cx+uu,cy+vv);
  m.box('stone',24,.60,3.2,{at:[x,y+.05,zz],rot,tint:ivory});
 }
 for(const side of[-1,1]){
  F.cylinder('stone',side*14,56,1.3,1.0,8.0,9,.5,ivory);
  F.cylinder('gold',side*14,56,2.2,0,4.0,10,8.5,gold);
 }
 F.solid(0,-8,14);F.solid(0,-25,13);
 for(const side of[-1,1]){F.solid(side*22,31,7);F.solid(side*30,-28,4)}
 lay.v22.monumentStats={...(lay.v22.monumentStats||{}),cathedralTowers:7,cathedralHeight:lay?.v24?.id===7?70.6:98,cathedralFootprint:lay?.v24?.id===7?[51.9,77.8]:[72,108]};
 return {cathedral:true,style:lay?.v24?.id===7?'matilla-proporcional-v24':'matilla-grand-v22',height:lay?.v24?.id===7?70.6:98,footprint:lay?.v24?.id===7?[51.9,77.8]:[72,108],towers:7};
}

/** V23 stone retaining walls and a protected patrician vineyard within Elucitor.
 * City-wide political walls and the cathedral/palace remain unchanged. */
export function buildElucitorWardWallsV23(env){
 const {lay,cx,cy,G,world,m,addSolid}=env;
 if(lay?.v23?.id!==7||lay?.v24?.id===7)return null;
 let segments=0,towers=0,terraces=0;
 for(const [kind,site,r,height] of [
  ['palace',lay.v22.palace,94,8.4],
  ['cathedral',lay.v22.cathedral,76,6.0]
 ]){
  const gateAngle=Math.atan2(-site.v,-site.u);
  const steps=68;
  for(let i=0;i<steps;i++){
   const a=i*2*PI/steps,b=(i+1)*2*PI/steps,mid=(a+b)/2;
   // Processional road remains open at the ward's principal gate.
   if(Math.abs(delta(mid,gateAngle))<.20)continue;
   const r0=r*(1+.035*Math.sin(a*5+(kind==='palace'?.3:1.2))),
    r1=r*(1+.035*Math.sin(b*5+(kind==='palace'?.3:1.2))),
    u=site.u+Math.cos(a)*r0,v=site.v+Math.sin(a)*r0,
    uu=site.u+Math.cos(b)*r1,vv=site.v+Math.sin(b)*r1;
   if(G(cx+u,cy+v)<.5||G(cx+uu,cy+vv)<.5)continue;
   gateSegment(env,[u,v],[uu,vv],height,2.1,kind==='palace'?stone:light);
   segments++;
  }
  for(let i=0;i<8;i++){
   const a=i*2*PI/8+.1;
   if(Math.abs(delta(a,gateAngle))<.21)continue;
   const u=site.u+Math.cos(a)*r,v=site.v+Math.sin(a)*r;
   if(G(cx+u,cy+v)<.5)continue;
   const [x,z]=world(u,v),y=G(cx+u,cy+v);
   addTower(m,{at:[x,y+.03,z],r:2.5,h:kind==='palace'?12:10,
    capH:5,sides:8,tint:stone,capTint:slate});towers++;
  }
 }
 const vineyard=lay.v23.vineyard;
 if(vineyard){
  // Pruned grapevines planted in bounded rows, not another field of random houses.
  const angle=vineyard.angle||0,c=Math.cos(angle),s=Math.sin(angle);
  for(let row=-3;row<=3;row++){
   for(let col=-6;col<=6;col++){
    const dx=col*3.05,dz=row*4.10;
    const u=vineyard.u+dx*c+dz*s,v=vineyard.v-dx*s+dz*c;
    if(Math.hypot(u-vineyard.u,v-vineyard.v)>vineyard.r-3)continue;
    const [x,z]=world(u,v),y=G(cx+u,cy+v);
    if(y<.6)continue;
    m.cyl('wood',.10,.11,1.6,6,{at:[x,y,z],tint:port});
    m.box('roof',2.1,.67,.86,{at:[x,y+1.25,z],rot:angle,tint:tc('#637c50')});
    terraces++;
   }
  }
 }
 lay.v23.monumentStats={retainingWallSegments:segments,retainingTowers:towers,vineyardPlants:terraces};
 return {segments,towers,vineyardPlants:terraces};
}
