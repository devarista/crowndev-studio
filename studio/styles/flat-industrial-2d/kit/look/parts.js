/* LOOK flat-industrial-2d: neutral parts. No topic here. */
import {P,M,I,NAVY,SLATE,ROSE,CREAM} from './theme.js';
import {R,C,D,S,SS,T,W,G,hatch,shadow,rivet,line} from './svg.js';
import {at,follow} from './camera.js';
import {show} from './motion.js';

/* ---- wall and light ---- */
/* Wall colour is laid down unscaled first; the seams and truss reach far past the frame because this layer is scaled and moved. */
export const wallFill=(x0=0)=>R(x0,0,1080-x0,1920,{fill:P.wall});
export function wallLines(shift=0,x0=-200,x1=1280,y1=1340){let s='';
 for(let i=-2;i<8;i++){const x=i*216+54+shift;if(x<x0)continue;s+=D(`M${x} 0V${y1}`,S(P.seam,2.5));for(let k=0;k<6;k++)s+=C(x-14,96+k*216,3.5,{fill:P.seam})+C(x+14,96+k*216,3.5,{fill:P.seam});}
 for(let k=0;k<6;k++)s+=D(`M${x0} ${204+k*216}H${x1}`,S(P.seam,2.5));
 let t=R(x0-10,36,x1-x0+20,16,{fill:P.ghostFill,...S(P.ghost,3)})+R(x0-10,132,x1-x0+20,16,{fill:P.ghostFill,...S(P.ghost,3)});
 for(let i=-3;i<17;i++){if(i*92-60+shift<x0)continue;t+=D(`M${i*92-60+shift} 132L${i*92-14+shift} 52L${i*92+32+shift} 132`,SS(P.ghost,7));}
 return s+t;}
export const pendant=(x,y,on=P.pow)=>D(`M${x} -40V${y-52}`,S(P.line,5))+R(x-13,y-60,26,20,{fill:P.dark,...S(P.line,4)})
 +D(`M${x-26} ${y-40}H${x+26}L${x+82} ${y}H${x-82}Z`,{fill:P.body,...S(P.line,5)})+D(`M${x-14} ${y-30}L${x-52} ${y-8}`,S(I('#77779C',P.inset),4))
 +R(x-60,y,120,9,{fill:on?ROSE:P.dark,...S(P.line,4)});
/* The cone follows the lamps, its colour follows the wall. */
export const cone=(x,y,w,h)=>P.pow?D(`M${x-62} ${y+8}H${x+62}L${x+w/2} ${y+h}H${x-w/2}Z`,{fill:P.cone,opacity:.95}):'';
export function lamp(x,y,r,on=P.pow){const L=P.on;
 return (on?C(x,y,r*1.75,{fill:ROSE,opacity:.38}):'')+C(x,y,r+6,{fill:L?CREAM:NAVY,...S(L?NAVY:CREAM,3.5)})
 +C(x,y,r,{fill:on?ROSE:NAVY,...S(L?NAVY:CREAM,3.5)})
 +(on?D(`M${x-r*.45} ${y-r*.1}A${r*.5} ${r*.5} 0 0 1 ${x+r*.05} ${y-r*.5}`,S('#FFF',4)):C(x,y,r*.55,{fill:'none',...S(CREAM,3)}));}

/* Everything behind the machines, from the camera. home = the view in which it is drawn 1:1 ; lamps = x of each pendant.
   The wall follows the camera by .4, lamps and cones by .6. A last sliver of lamp at the top edge is left out.
   Call it at normal line weight, before setZoom(v.z,v.p). */
export function backdrop(v,home,lamps){const w=follow(v,home,.4),p=follow(v,home,.6);
 return wallFill()+G(wallLines(-20),at(w))+G(lamps.map(x=>cone(x,150,796,1300)).join('')+(159*p.s+p.y>9?lamps.map(x=>pendant(x,150)).join(''):''),at(p));}

/* ---- floor and track ---- */
export function lowerRoom(){let s=R(-200,1034,1480,500,{fill:P.low});
 for(const x of [40,970])s+=R(x-15,1034,30,400,{fill:M('#D5C9C5','#1B1E47'),...S(P.lowInk,4)});
 return s+D('M55 1040L250 1235L55 1430M250 1040L55 1235',SS(P.lowInk,10))+hatch(-200,1034,1480,30,{op:.8});}
export function deckPlate(){let s=R(-200,1000,1480,34,{fill:P.deck,...S(P.line,5)})+D('M-200 1010H1280',S(P.line,2.5));for(let x=-180;x<1280;x+=54)s+=C(x,1022,4,{fill:P.line});return s;}
/* Track: a wide dark stroke with a light one inside. Both ways share one drawing so a joint has no seam. */
export const track=paths=>paths.map(d=>D(d,SS(P.line,28,{'stroke-linecap':'butt'}))).join('')+paths.map(d=>D(d,SS(M(CREAM,P.body),28-10*line.k,{'stroke-linecap':'butt'}))).join('');
export const sleepers=(x,y0,y1)=>{let s='';for(let y=y0;y<y1;y+=22)s+=D(`M${x-7} ${y}H${x+7}`,S(I('#9C99B4',P.inset),3.5));return s;};

/* ---- labels ---- */
/* plate: the only container for on-screen text. kind: plain | key (rose) | tag (navy). plateBox gives its place without drawing it. */
export function plateBox(x,y,t,size,o={}){const{a='start',pad=.5,riv=false,w=800}=o,tw=W(t,size,w),px=size*pad+(riv?20:0),h=o.h||Math.round(size*1.62),bw=tw+px*2;
 return{x:a==='middle'?x-bw/2:a==='end'?x-bw:x,y,w:bw,h,tx:px};}
export function plate(x,y,t,size,o={}){const{kind='plain',riv=false,w=800}=o,{x:X,w:bw,h}=plateBox(x,y,t,size,o);
 const f=kind==='key'?ROSE:kind==='tag'?I(NAVY,CREAM):P.plate,ink=kind==='key'?NAVY:kind==='tag'?I(CREAM,NAVY):P.ink;
 return shadow(X,y,bw,h,3,Math.max(6,size*.17))+R(X,y,bw,h,{rx:3,fill:f,...S(kind==='key'&&!P.on?NAVY:P.line,4)})
  +(riv?C(X+17,y+h/2,5,{fill:'none',...S(ink,2.5)})+C(X+bw-17,y+h/2,5,{fill:'none',...S(ink,2.5)}):'')
  +T(X+bw/2,y+h/2+size*.36,t,size,{a:'middle',c:ink,w});}
/* A label with its whole life: stamps in on frame a, leaves on frame b. o as for plate(). */
export const label=(f,a,b,t,x,y,size,o={})=>show(plate(x,y,t,size,o),f,a,b,plateBox(x,y,t,size,o));
/* leader: elbow line, square end on the target */
export const leader=(pts)=>D('M'+pts.map(p=>p.join(' ')).join('L'),S(P.wall,10))+D('M'+pts.map(p=>p.join(' ')).join('L'),S(P.line,4,{'stroke-linejoin':'miter'}))
 +R(pts.at(-1)[0]-8,pts.at(-1)[1]-8,16,16,{fill:ROSE,...S(P.line,4,{'stroke-linejoin':'miter'})});

/* ---- the two fixed patterns ---- */
export function brackets(x,y,w,h){const b=Math.min(26,h*.3);
 return D(`M${x} ${y+b}V${y}H${x+b}M${x+w-b} ${y}H${x+w}V${y+b}M${x+w} ${y+h-b}V${y+h}H${x+w-b}M${x+b} ${y+h}H${x}V${y+h-b}`,S(P.line,8,{'stroke-linejoin':'miter','stroke-linecap':'butt'}));}
export const missing=(x,y,w,h)=>hatch(x,y,w,h,{id:'hw',op:.55})+R(x,y,w,h,{fill:'none',...S(P.line,3.5,{'stroke-dasharray':`${13*line.p} ${11*line.p}`,'stroke-linecap':'butt'})})+brackets(x,y,w,h);
export const stale=(x,y,w,h)=>{let s='';for(let b=x+w-13;b>=x+4;b-=20)s+=R(b,y,8,h,{fill:I('#50507A',CREAM)});return s;};

/* ---- sheet and channel mark ---- */
export const sheet=(y,h)=>R(74,y+14,900,h,{fill:P.shadow})+R(60,y,900,h,{fill:'#FBF9F6',...S(NAVY,6)});
export const corner=(x,y)=>R(x-11,y-11,22,22,{fill:NAVY});
export const post=x=>R(x,330,60,1010,{fill:NAVY,...S(NAVY,5)})+D(`M${x+12} 390V1330`,S('#5B5D8C',5));
export const wordmark=(x,y,size)=>{const t='THE TECH PROFESSOR',ls=size*.14;return R(x,y-size*.76,size*.78,size*.78,{fill:ROSE,...S(I(NAVY,ROSE),3.5,{'stroke-linejoin':'miter'})})+T(x+size*1.25,y,t,size,{ls});};
