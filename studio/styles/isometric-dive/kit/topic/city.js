/* Sample world 1: the town. Two hero buildings, A (CODE) and B (CLOUD), each with a big window the camera can enter. */
import {C} from '../look/theme.js';
import {Ink,portal} from '../look/ink.js';
import {building,sign,tree,lamp,car,person,tank,mast,ac,vent,pane,door} from '../look/parts.js';
export const LOT=11.6,EDGE=9;const W=4.6;
export const WIN={A:{o:[2.2,5,8.2],U:[W,0,0],V:[0,W,0]},B:{o:[8.2,5.6,-LOT+6.8],U:[0,0,-W],V:[0,W,0]}};
const SIGNS=['BOOKS','TEA','RADIO','TOYS','SOUP','VINYL','BIKES','PIXEL','NEWS','LAMPS'],BLADES=['RAMEN','GAMES','BYTE','DISCO','ROBOT','MAPS','HOTEL','PIANO'];
const COLS=[C.ROSE,C.PAPER,C.LILAC,C.BLUSH,C.SLATE,C.CREAM,C.STEEL];
const wrap=(v,n)=>((v%n)+n)%n;
export function city(U){
 const b=new Ink(11);let nw=0,nb=0;b.box(-120,-1,-120,240,.98,240,C.ROAD,{ink:0});
 for(let i=-7;i<=7;i++)for(let j=-7;j<=7;j++){
  const s=(i-j)*LOT*.707,q=(i+j)*LOT*.707*.577;if(Math.abs(s)>31||q<-46||q>42)continue;
  const x=i*LOT,z=j*LOT,k=wrap(i*5+j*3,7),n=wrap(i*7+j*4,10);
  b.box(x,-.02,z,EDGE,.24,EDGE,C.WALK);for(const g of[3,6]){b.line([x+g,.23,z+EDGE],[x+g,.23,z+EDGE-.8],{ink:.5});b.line([x+EDGE,.23,z+g],[x+EDGE-.8,.23,z+g],{ink:.5});}
  for(let m=0;m<4;m++){const p=.6+m*LOT/4;b.box(x+p,-.02,z+EDGE+1.2,1.3,.03,.16,C.PAPER,{ink:0});b.box(x+EDGE+1.2,-.02,z+p,.16,.03,1.3,C.PAPER,{ink:0});}
  if((i+j)%2===0)for(let m=0;m<5;m++)b.box(x+EDGE+.3+m*.45,-.02,z+6.2,.24,.035,1.8,C.PAPER,{ink:0});
  if(b.rnd()<.7)lamp(b,x+.5,z+8.6);
  b.at([x,.22,z],()=>{
   if(i===0&&j===0)return heroA(b);if(i===0&&j===-1)return heroB(b);
   if(i===1&&j===1)return park(b);if(i===1&&j===-1)return kiosk(b);
   const low=(i===1&&j===0)||(i===0&&j===1);
   building(b,{x:.8,z:.8,h:low?1.6:4.5+wrap(i*3+j*5,5)*1.35,col:COLS[k],base:COLS[(k+2)%7],trim:[C.METAL,C.PAPER,C.STEEL][n%3],roof:low?'flat':['flat','tile','flat','round','flat','tile'][wrap(i*2+j*3,6)],
    word:n%3?SIGNS[nw++*3%10]:null,blade:low||n%2?null:BLADES[nb++*3%8],on:n%4===1?'left':'right',tiles:[C.STEEL,C.SLATE,C.ROSE][n%3],stripes:n%2?[C.PAPER,C.ROSE]:[C.PAPER,C.STEEL],top:low?'dish':undefined,blank:low?'rl':''});
  });}
 const g=b.mesh(U,0),out={group:g,portals:{},doors:[]};
 for(const key of['A','B']){const w=WIN[key],p=portal([w.o[0],w.o[1]+.22,w.o[2]+(key==='B'?0:0)].map((v,i)=>v+(key==='A'?[0,0,.03][i]:[.03,0,0][i])),w.U,w.V,0);g.add(p);out.portals[key]=p;
  /* two glass panels that slide apart */
  for(const sd of[0,1]){const d=new Ink(3+sd),F=key==='A'?d.left(...w.o):d.right(...w.o);F.plate(sd*W/2,.22,W/2,W,.1,C.PAPER,{ink:.8});
   for(const [a,l] of[[.5,1.1],[.9,1.5]])F.line(sd*W/2+a,1.3,sd*W/2+a+l*.5,1.3+l,{ink:.6},.13);F.plate(sd?W/2+.12:W/2-.27,2,.15,.8,.2,C.SLATE);
   const m=d.mesh(U,0);g.add(m);out.doors.push({m,key,dir:(sd?1:-1)*W/2});}}
 const cars=[[C.ROSE,0,1,2,0],[C.PAPER,0,0,1,.45],[C.STEEL,0,-1,1,.7],[C.PAPER,1,0,1,.2],[C.ROSE,1,1,1,.62],[C.BLUSH,0,2,1,.3],[C.STEEL,1,-1,2,.5],[C.ROSE,1,2,1,.05],[C.PAPER,0,-3,1,.6],[C.ROSE,0,3,1,.9],[C.PAPER,1,0,1,.52],[C.ROSE,1,0,1,.86],[C.STEEL,1,1,1,.3],[C.PAPER,1,-1,1,.05],[C.ROSE,1,-1,1,.33],[C.BLUSH,0,0,1,.15],[C.ROSE,0,0,1,.75],[C.PAPER,0,-1,1,.4],[C.ROSE,0,-1,1,.12],[C.PAPER,0,1,2,.5],[C.STEEL,1,2,1,.55],[C.PAPER,1,-2,1,.4],[C.ROSE,1,-2,1,.8]].map(([c,turn,lane,laps,ph])=>{const d=new Ink(5);car(d,c,turn);const m=d.mesh(U,0);g.add(m);return{m,turn,lane,laps,ph};});
 /* u runs 0..1 over the loop, open = how far each window is open */
 out.pose=(u,open)=>{for(const c of cars){const p=-58+116*((u*c.laps+c.ph)%1),q=(c.lane*LOT)+EDGE+(c.turn?.62:1.95);c.turn?c.m.position.set(q,0,p):c.m.position.set(p,0,q);}
  for(const d of out.doors){const k=open[d.key];d.key==='A'?d.m.position.set(d.dir*k,0,.04):d.m.position.set(.04,0,-d.dir*k);}};
 return out;}
function frame(F,x,y){const t=.3;F.plate(x-t,y-t,W+2*t,t,.4,C.METAL);F.plate(x-t,y+W,W+2*t,t,.4,C.METAL);F.plate(x-t,y,t,W,.4,C.METAL);F.plate(x+W,y,t,W,.4,C.METAL);F.plate(x-t-.3,y-t-.3,W+2*t+.6,.3,.75,C.SLATE);}
function heroA(b){building(b,{x:.8,z:.8,h:9.2,col:C.ROSE,base:C.SLATE,trim:C.PAPER,word:null,blank:'l',top:'mast'});
 const F=b.left(0,0,8.2);frame(F,2.2,5);sign(F,'CODE',2.35,10.35,1.25);vent(F,7.24,8.4,.88);
 person(b,3.2,0,8.75,{top:C.PAPER,dir:'z'});}
function heroB(b){building(b,{x:.8,z:.8,h:10.4,col:C.PAPER,base:C.STEEL,trim:C.ROSE,word:null,blank:'r',top:'dish',deck:C.STEEL});
 const F=b.right(8.2,0,8.2);frame(F,1.4,5.6);sign(F,'CLOUD',1,11.1,1.2);vent(F,6.45,9,.9);}
function park(b){b.box(.6,0,.6,7.8,.12,7.8,C.BLUSH);tree(b,2,2.2,1.1);tree(b,6.4,2,1);tree(b,2.2,6.6,.95,C.LILAC);b.cyl(5.4,.1,5.6,1.7,.5,C.METAL,{n:24});b.cyl(5.4,.6,5.6,1.4,.02,C.STEEL,{n:24,ink:.6});b.cyl(5.4,.6,5.6,.3,.9,C.PAPER,{n:12});person(b,3.7,.1,4.2,{top:C.STEEL});}
function kiosk(b){b.box(1.4,0,1.4,4,2.6,4,C.BLUSH);b.box(1.1,2.6,1.1,4.6,.35,4.6,C.SLATE);const F=b.right(5.4,0,5.4);pane(F,.6,.9,2.8,1.1);sign(F,'TEA',.75,2.95,.9);tree(b,7.2,7,.9);tree(b,7.3,2,1);person(b,6.6,0,4.4,{top:C.ROSE,dir:'x'});}
