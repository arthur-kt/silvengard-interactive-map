// v24 — muralhas acompanhando o tecido urbano, cidade alta sobre muros de contenção.
// Somente Elucitor: sem alterar as muralhas ou cidades políticas do mapa.
import {addWallSegment,addTower,tc} from './settlements.js?v=20.0';
const P=Math.PI,M=2.2;
const stone=tc('#c2b39a'),soft=tc('#d1c5aa'),dark=tc('#9b907c'),slate=tc('#52606a');
function atPoint(c,side,angle){
 const a=Math.cos(angle),b=Math.sin(angle);
 return [c.u+a*side[0]-b*side[1],c.v+b*side[0]+a*side[1]];
}
function walledLine(env,a,b,height=3.8,thick=1.6,tint=stone){
 const aa=env.world(...a),bb=env.world(...b);
 const ya=env.G(env.cx+a[0],env.cy+a[1]),yb=env.G(env.cx+b[0],env.cy+b[1]);
 if(ya<.25||yb<.25)return false;
 addWallSegment(env.m,{a:aa,b:bb,y:Math.min(ya,yb)+.45,h:height,t:thick,tint,crenel:true});
 // Colisores distribuídos por segmento, preservando as aberturas de portão.
 const len=Math.hypot(b[0]-a[0],b[1]-a[1]);
 env.addSolid?.(env.cx+(a[0]+b[0])/2,env.cy+(a[1]+b[1])/2,Math.min(5.4,len*.57));
 return true;
}
export function buildElucitorCityWallsV24(env){
 const {lay,m,cx,cy,G,world,landAt,addSolid}=env;
 if(lay?.v24?.id!==7)return null;
 const q=lay.v24,ang=q.port,R=q.outerR,points=[];
 let curtain=0,wardWalls=0,upperCityWalls=0,towers=0,terracePiers=0;
 // A muralha do centro é poligonal, próxima às casas e com quatro portões.
 for(let i=0;i<20;i++){
  const a=2*P*i/20+ang+.055;
  const d=Math.atan2(Math.sin(a-ang),Math.cos(a-ang));
  const radius=R*(1+.048*Math.cos(4*a-.3)+.035*Math.cos(7*a+.4)+.045*Math.exp(-d*d/.12));
  points.push([Math.cos(a)*radius,Math.sin(a)*radius]);
 }
 for(let i=0;i<points.length;i++){
  const a=points[i],b=points[(i+1)%points.length],len=Math.hypot(b[0]-a[0],b[1]-a[1]);
  const parts=Math.ceil(len/10);
  for(let j=0;j<parts;j++){
   const t=j/parts,tt=(j+1)/parts,m=(t+tt)*.5,
    u=a[0]*(1-m)+b[0]*m,v=a[1]*(1-m)+b[1]*m,
    theta=Math.atan2(v,u);
   const gate=[ang,ang+P,ang+P/2,ang-P/2].some(g=>Math.abs(Math.atan2(Math.sin(theta-g),Math.cos(theta-g)))<.037);
   if(gate)continue;
   const from=[a[0]*(1-t)+b[0]*t,a[1]*(1-t)+b[1]*t];
   const to=[a[0]*(1-tt)+b[0]*tt,a[1]*(1-tt)+b[1]*tt];
   if(walledLine(env,from,to,4.0,1.5,stone))curtain++;
  }
 }
 for(let i=0;i<points.length;i+=2){
  const [u,v]=points[i];if(!landAt(cx+u,cy+v))continue;
  const [x,z]=world(u,v);addTower(m,{at:[x,G(cx+u,cy+v),z],r:2.0,h:8,capH:4,sides:8,tint:soft,capTint:slate});towers++;
 }
 // O palácio está em um quadrilátero elevado. O muro acompanha o contorno
 // ortogonal de seu platô; não há anel circular nem morro arredondado.
 const palace=q.palace,rot=q.palaceRot,halfW=183/M,halfD=144/M;
 const corners=[[-halfW,-halfD],[halfW,-halfD],[halfW,halfD],[-halfW,halfD]]
  .map(pt=>atPoint(palace,pt,-rot));
 const entrance=Math.atan2(-palace.v,-palace.u);
 for(let i=0;i<4;i++){
  const a=corners[i],b=corners[(i+1)%4],steps=Math.max(4,Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/9));
  for(let j=0;j<steps;j++){
   const t=j/steps,tt=(j+1)/steps,mid=(t+tt)/2,
    mx=a[0]*(1-mid)+b[0]*mid,mz=a[1]*(1-mid)+b[1]*mid;
   const toward=Math.atan2(mz-palace.v,mx-palace.u);
   // Portão e escadaria de entrada: lado voltado para a cidade.
   if(Math.abs(Math.atan2(Math.sin(toward-entrance),Math.cos(toward-entrance)))<.13)continue;
   const p=[a[0]*(1-t)+b[0]*t,a[1]*(1-t)+b[1]*t],pp=[a[0]*(1-tt)+b[0]*tt,a[1]*(1-tt)+b[1]*tt];
   if(!walledLine(env,p,pp,6.5,2.1,soft))continue;
   wardWalls++;
   // Contrafortes próximos do terraço criam a separação visível com a cidade baixa.
   if(j%3===0){
    const nx=Math.cos(toward),nz=Math.sin(toward),out=[mx+nx*15,mz+nz*15],inn=[mx-nx*7,mz-nz*7];
    const high=G(cx+inn[0],cy+inn[1]),low=G(cx+out[0],cy+out[1]);
    if(high-low>3){
     const [wx,wz]=world(mx,mz);
     m.box('stone',2.0,Math.max(3,high-low),3.1,{at:[wx,low+Math.max(3,high-low)*.5,wz],rot:-toward,tint:dark});
     terracePiers++;
    }
   }
  }
 }
 // Segundo recinto: contenções da Cidade Alta, aberto em direção ao Paço.
 // É um bairro distinto, não outro anel concêntrico de pedra ou um morro isolado.
 const high={u:Math.cos(q.far)*R*.19,v:Math.sin(q.far)*R*.19};
 const upperCorners=[[-118/M,-154/M],[118/M,-154/M],[118/M,154/M],[-118/M,154/M]]
  .map(pt=>atPoint(high,pt,-rot));
 for(let i=0;i<4;i++){
  const a=upperCorners[i],b=upperCorners[(i+1)%4],len=Math.hypot(b[0]-a[0],b[1]-a[1]),steps=Math.ceil(len/7);
  for(let j=0;j<steps;j++){
   const t=j/steps,tt=(j+1)/steps,mid=(t+tt)*.5,
    u=a[0]+(b[0]-a[0])*mid,v=a[1]+(b[1]-a[1])*mid;
   // A face elevada abre-se ao palácio; não atravessar o pátio imperial.
   const towardPalace=u*Math.cos(q.far)+v*Math.sin(q.far);
   if(towardPalace>R*.275)continue;
   // Portão de ligação com o Mercado Baixo e acesso aos degraus.
   if(Math.hypot(u,v)<13)continue;
   const from=[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];
   const to=[a[0]+(b[0]-a[0])*tt,a[1]+(b[1]-a[1])*tt];
   if(walledLine(env,from,to,4.1,1.5,stone))upperCityWalls++;
  }
 }
 for(let i=0;i<4;i++){
  const [u,v]=corners[i];if(!landAt(cx+u,cy+v))continue;
  const [x,z]=world(u,v);addTower(m,{at:[x,G(cx+u,cy+v)+.1,z],r:3.0,h:14,capH:7,sides:10,tint:soft,capTint:slate});towers++;
 }
 const data={outerWallSegments:curtain,upperWardSegments:wardWalls,upperCityWalls,towers,retainingButtresses:terracePiers};
 q.wallStats=data;return data;
}
