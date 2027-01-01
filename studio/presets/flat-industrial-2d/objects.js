/* The drawn objects of flat-industrial-2d, ported from the approved works-floor video and driven by data.
   All sit in the same world: cabinet x 70..450 (or shifted), board x 560..950, deck at y 1000. */
import {P,M,I,NAVY,SLATE,ROSE,CREAM} from '../look/theme.js';
import {R,C,D,S,SS,T,W,G,hatch,shadow,rivet,clip,detail,pressMark} from '../look/svg.js';
import {lamp,missing,stale,track,sleepers} from '../look/parts.js';
import {lerp} from '../look/motion.js';

export const avatar=(x,y,s)=>R(x,y,s,s,{rx:5,fill:'#EBD6D5',...S(NAVY,3.5)})+C(x+s/2,y+s*.38,s*.19,{fill:NAVY})+D(`M${x+s*.16} ${y+s-2}C${x+s*.16} ${y+s*.56} ${x+s*.84} ${y+s*.56} ${x+s*.84} ${y+s-2}Z`,{fill:NAVY});
export function dial(x,y,r,left=.7){const a=-Math.PI/2+left*2*Math.PI,ex=x+r*.72*Math.cos(a),ey=y+r*.72*Math.sin(a);
 return C(x,y,r,{fill:'#FBF9F6',...S(NAVY,r*.16)})+D(`M${x} ${y}V${y-r*.72}A${r*.72} ${r*.72} 0 ${left>.5?1:0} 1 ${ex} ${ey}Z`,{fill:ROSE,...S(NAVY,r*.07)})+D(`M${x} ${y}L${ex} ${ey}`,S(NAVY,r*.13))+C(x,y,r*.12,{fill:NAVY})+R(x-r*.18,y-r*1.32,r*.36,r*.26,{fill:NAVY});}
/* profile record: index card with a tab */
export function card(x,y,w,name,o={}){const h=w*.62,k=w/240;
 const out=`M${x} ${y+22*k}V${y+6*k}Q${x} ${y} ${x+6*k} ${y}H${x+96*k}L${x+112*k} ${y+22*k}H${x+w-6*k}Q${x+w} ${y+22*k} ${x+w} ${y+28*k}V${y+h}H${x}Z`;
 return (o.lift?D(out,{fill:P.shadow,transform:`translate(${o.lift} ${o.lift})`}):'')+D(out,S('#FBF9F6',15*k))+D(out,{fill:'#FBF9F6',...S(NAVY,5*k)})+R(x+3*k,y+24*k,w-6*k,13*k,{fill:ROSE})+D(`M${x} ${y+38*k}H${x+w}`,S(NAVY,3.5*k))
  +avatar(x+16*k,y+52*k,76*k)+T(x+108*k,y+94*k,name,o.size||40*k,{c:NAVY})+D(`M${x+108*k} ${y+114*k}H${x+206*k}M${x+108*k} ${y+128*k}H${x+176*k}`,S('#A9A6BC',6*k,{'stroke-linecap':'butt'}));}
/* the copy that lives on the board: x,y = its slot. stale 0..1: how far the old-bars are printed */
export function copyCard(x,y,name,o={}){const old=o.stale||0;
 return R(x+14,y+58,150,88,{rx:3,fill:P.shadow})+R(x+8,y+52,154,90,{rx:3,fill:'#FBF9F6',...S(NAVY,4)})+R(x+10,y+54,150,10,{fill:ROSE})+avatar(x+16,y+72,44)+(old?stale(x+10,y+54,150,86*old):'')
  +(old?`<text x="${x+66}" y="${y+96}" font-family="Inter" font-weight="800" font-size="31" fill="none" stroke="#FBF9F6" stroke-width="12" stroke-linejoin="round">${name}</text>`:'')+T(x+66,y+96,name,31,{c:NAVY})+dial(x+150,y+139,28,o.left??.7);}
/* cap, side view. cx,by = middle of the dome's base; w = dome width */
export function cap(cx,by,w){const k=w/170;
 return G(D('M-10 -100Q-9 -109 2 -109Q13 -109 14 -100Z',{fill:ROSE,...S(NAVY,5)})+D('M-85 0C-91 -62 -56 -99 2 -99C57 -99 88 -64 85 0Z',{fill:NAVY,...S(CREAM,5)})+D('M-84 -24H84L85 -2H-85Z',{fill:ROSE})+D('M54 -25C92 -31 134 -22 155 -7C167 3 161 14 148 11C120 4 90 2 54 3Z',{fill:NAVY,...S(CREAM,5)}),`translate(${cx} ${by}) scale(${k})`);}
export const savedMark=(x,y,s=27)=>{const w=W('saved',s,800)+s*1.72,h=s*1.5;return R(x,y,w,h,{rx:3,fill:'#FBF9F6',...S(NAVY,4)})+D(`M${x+s*.36} ${y+s*.78}l${s*.26} ${s*.28}l${s*.5} -${s*.6}`,S(NAVY,s*.17))+T(x+s*1.34,y+s*1.1,'saved',s,{c:NAVY});};
/* request slip or record on its way, centre x,y. what: ask | record | change | item */
export function parcel(cx,cy,what,name=''){if(what==='record')return card(cx-58,cy-36,116,name,{lift:12,size:24});
 const x=cx-58,y=cy-28;let teeth='';for(let i=0;i<5;i++)teeth+='l-11.6 -6l-11.6 6';const out=`M${x} ${y}H${x+116}V${y+56}${teeth}Z`;
 let s=D(out,{fill:P.shadow,transform:'translate(12 12)'})+D(out,{fill:'#FBF9F6',...S(NAVY,4)})+R(x+2,y+2,112,10,{fill:ROSE});
 if(what==='ask')s+=T(cx,y+42,name||'?',28,{a:'middle',w:700,c:NAVY});
 if(what==='change')s+=avatar(x+12,y+17,28)+D(`M${x+50} ${y+25}H${x+102}M${x+50} ${y+38}H${x+86}`,S('#A9A6BC',7,{'stroke-linecap':'butt'}));
 if(what==='item')s+=cap(cx-10,y+47,48);
 return s;}

const DRAWERS=[690,782,874];
function drawerFront(x,y,w,h,name){return shadow(x,y,w,h,5,7)+R(x,y,w,h,{rx:5,fill:P.bodyHi,...S(I(NAVY,P.inset),4.5)})+R(x+9,y+9,w-18,h-18,{rx:2,fill:'none',...S(P.inset,2.5,{opacity:I(.75,.55)})})
 +R(x+22,y+h/2-21,162,42,{rx:2,fill:M('#FBF9F6',P.bodyLo),...S(I(NAVY,P.inset),3)})+T(x+103,y+h/2+11,name,30,{a:'middle',w:700,c:P.ink})+R(x+w-112,y+h/2-8,86,24,{rx:4,fill:P.shadow})+R(x+w-116,y+h/2-14,86,22,{rx:4,fill:M(ROSE,P.body),...S(I(NAVY,P.inset),3.5)});}
const folders=()=>[[112,8,'#D9CFCB'],[208,27,'#EBD6D5'],[304,46,'#FBF9F6']].map(([x,t,f])=>D(`M${x} 766V706Q${x} 704 ${x+2} 704H${x+t}V694Q${x+t} 692 ${x+t+2} 692H${x+t+32}Q${x+t+34} 692 ${x+t+34} 694V704H${x+86}Q${x+88} 704 ${x+88} 706V766Z`,{fill:f,...S(NAVY,3)})+D(`M${x+12} 720H${x+66}M${x+12} 732H${x+50}`,S('#A9A6BC',4,{'stroke-linecap':'butt'}))).join('');
function openDrawer(i,name,d){const y=DRAWERS[i],o=d.open,front=y+58*o;
 let inside=d.holds==='record'?card(120,y-98+156*(1-o),250,d.text):d.holds==='item'?R(92,y-118+166*(1-o),318,140,{rx:6,fill:'#FBF9F6',...S(NAVY,6)})+cap(236,y-2+166*(1-o),150):G(folders(),`translate(0 ${y-690})`);
 return R(90,y,322,86,{fill:P.dark,...S(P.line,4.5)})+clip(inside,0,y-390,560,front-y+390)+R(74,y+4+58*o,354,18*o,{fill:P.shadow})+drawerFront(90-18*o,front,322+36*o,86+8*o,name);}
/* o: name, notes [{t,p,mark}], drawers [names], open {i:{open,holds,text}} */
export function cabinet(o){let s=shadow(70,430,390,572,6,16)+R(70,456,380,520,{fill:P.body,...S(P.line,6)})+R(420,459,27,514,{fill:P.bodyLo})+hatch(420,459,27,514,{op:.5})
  +R(60,430,400,30,{rx:4,fill:P.dark,...S(P.line,5)})+R(82,972,356,28,{fill:P.dark,...S(P.line,5)})
  +R(90,476,236,58,{rx:3,fill:M('#FBF9F6',P.bodyLo),...S(I(NAVY,P.inset),4)})+T(208,519,o.name,42,{a:'middle'})+rivet(100,486,3.5)+rivet(316,486,3.5)+rivet(100,524,3.5)+rivet(316,524,3.5)+lamp(378,505,15);
 s+=R(90,548,322,132,{rx:4,fill:P.dark,...S(I('#6C6C93',P.inset),3)})+R(112,566,290,108,{rx:3,fill:M('#D9CFCB','#A98B90'),...S(NAVY,3)})+R(106,560,290,108,{rx:3,fill:M('#FBF9F6',ROSE),...S(NAVY,4)})
  +D('M106 612H396M106 652H396',S(M('#C9C3CC','#B08E94'),2.5))+D('M148 562V666',S(M(ROSE,'#8D7079'),3));
 for(let i=0;i<4;i++)s+=C(127,577+i*25,5,{fill:NAVY})+D(`M127 ${577+i*25}C108 ${570+i*25} 96 ${573+i*25} 98 ${580+i*25}`,S(M('#8C8BA8',CREAM),4));
 (o.notes||[]).slice(-2).forEach((l,line)=>{if(l.p<=0)return;const y=606+line*41,w=W(l.t,44,700,'Caveat');
  if(l.mark)s+=R(154,y-30,(w+16)*l.mark,38,{rx:2,fill:ROSE,...S(NAVY,3)});
  s+=clip(T(162,y,l.t,44,{f:'Caveat',w:700,c:NAVY}),148,567,l.p<1?14+(w+4)*l.p:248,99);});
 const open=o.open||{};
 DRAWERS.forEach((y,i)=>{if(!(open[i]?.open>0))s+=drawerFront(90,y,322,86,o.drawers[i]||'');});
 return s+DRAWERS.map((y,i)=>open[i]?.open>0?openDrawer(i,o.drawers[i]||'',open[i]):'').join('');}

export const SL=[[582,512],[758,512],[582,671],[758,671]];
const cell=(i,tag,body)=>{const[x,y]=SL[i];return R(x,y,170,151,{rx:3,fill:'#F7F3EE',...S('#B9B5C6',2.5)})+body+(tag?R(x+7,y+7,W(tag,32,700)+20,40,{rx:2,fill:NAVY})+T(x+17,y+38,tag,32,{w:700,c:CREAM}):'');};
/* Four places: three tagged values and the slot a copy lands in (place 1). */
export const cells=(values,slotTag,copy)=>[0,2,3].map((i,k)=>values[k]?cell(i,values[k][0],T(SL[i][0]+85,SL[i][1]+124,values[k][1],60,{a:'middle',c:NAVY})):'').join('')+cell(1,slotTag,copy);
/* list: [name, value, highlighted] ; {missing:0..1} = the missing pattern. p = printed 0..1 */
export function rows(title,list){const x=574,y=504,w=362,ink=I(NAVY,CREAM);
 let s=T(x+18,y+40,title,33,{w:700,c:ink})+D(`M${x+14} ${y+54}H${x+w-14}`,S(ink,4));
 list.forEach((r,i)=>{const yy=y+63+i*65;
  if(r.missing!==undefined){if(r.missing>0)s+=clip(missing(x+13,yy+3,w-26,55),x,yy-6,w*r.missing,70);return;}
  let t=(r.hi?R(x+11,yy+1,w-22,58,{rx:3,fill:I(ROSE,'none'),...S(ink,4)}):'')+T(x+26,yy+44,r.name,38,{c:ink})+T(x+w-26,yy+44,r.value,38,{a:'end',c:ink});
  if(r.p>0)s+=r.p<1?clip(t,x,yy-4,w*r.p,70):t;});
 return s;}
/* a photo of the board sliding out of its clip */
export function photo(x,y,w){const k=w/142,X=x+9*k,Y=y+9*k,iw=124*k,ih=113*k;
 let s=R(x+9*k,y+9*k,w,154*k,{fill:P.shadow})+R(x,y,w,154*k,{rx:2,fill:M('#FBF9F6',ROSE),...S(NAVY,5)})+R(X,Y,iw,ih,{fill:M('#EFE6E2','#E3CBCA'),...S(NAVY,3)})+R(X,Y,iw,26*k,{fill:M(SLATE,NAVY),...S(NAVY,3)})+C(X+14*k,Y+13*k,5.5*k,{fill:ROSE});
 return s+[38,62,86].map(d=>R(X+13*k,Y+d*k,50*k,11*k,{fill:NAVY})+R(X+iw-41*k,Y+d*k,28*k,11*k,{fill:NAVY})).join('');}
/* o: name, photo (slid out 0..1), content */
export function board(o){let s=R(588,866,22,134,{fill:P.dark,...S(P.line,4)})+R(900,866,22,134,{fill:P.dark,...S(P.line,4)})+R(572,986,54,14,{fill:P.dark,...S(P.line,4)})+R(884,986,54,14,{fill:P.dark,...S(P.line,4)})
  +D('M610 890H900',S(P.line,5))+(o.photo>0?photo(684,876-176*(1-o.photo),142):'')+R(738,868,34,24,{rx:3,fill:M(ROSE,P.body),...S(P.line,4)});
 s+=shadow(560,430,390,430,8,16)+R(560,492,390,360,{rx:4,fill:P.dark,...S(P.line,5)})+R(574,504,362,328,{fill:P.surface,...S(I(NAVY,'rgba(244,240,235,.55)'),3)})+(o.content||'');
 s+=R(560,430,390,66,{rx:8,fill:M(SLATE,P.body),...S(P.line,5)})+lamp(598,464,15)+R(634,439,150,48,{rx:3,fill:M('#FBF9F6',P.bodyLo),...S(I(NAVY,P.inset),3.5)})+T(709,476,o.name,36,{a:'middle'})
  +[0,1,2,3,4].map(i=>D(`M${812+i*26} 450V480`,SS(I(NAVY,P.inset),7))).join('');
 return s+R(546,840,418,24,{rx:4,fill:P.metal,...S(P.line,5)})+R(612,826,78,15,{rx:4,fill:M(NAVY,P.body),...S(P.line,3)})+R(842,820,66,21,{rx:3,fill:M(ROSE,P.body),...S(P.line,3.5)});}
/* the wiping arm: edge = the blade's lower edge */
export function squeegee(edge){const top=edge-36,arm=`M960 760V414H936V${top}`;
 return D(arm,SS(P.line,22,{'stroke-linejoin':'miter'}))+D(arm,SS(P.metal,14,{'stroke-linejoin':'miter'}))+R(752,top+12,196,36,{fill:P.shadow})+R(752,edge-10,196,10,{fill:NAVY})+R(752,top,196,26,{rx:4,fill:P.bodyHi,...S(P.line,4)});}

/* ---- between the machines: track, plug, game ---- */
const LEFT=[[505,800],[505,742],[490,726],[456,726]],RIGHT=[[505,800],[505,742],[520,726],[556,726]];
const d3=b=>`M${b[0].join(' ')}C${b.slice(1).map(p=>p.join(' ')).join(' ')}`;
export const rail=(end=1064)=>track([d3(LEFT),d3(RIGHT),`M505 ${end}V800`])+sleepers(505,816,end-4)+C(505,790,15,{fill:M(ROSE,P.body),...S(P.line,4.5)})+R(446,706,16,40,{rx:2,fill:P.metal,...S(P.line,4)})+R(548,706,16,40,{rx:2,fill:P.metal,...S(P.line,4)});
const bez=(b,i,t)=>b[0][i]*(1-t)**3+3*b[1][i]*(1-t)**2*t+3*b[2][i]*(1-t)*t*t+b[3][i]*t**3;
/* The way a thing travels between two places: game, left dock, right dock. u 0..1 */
export function route(from,to,u){const leg=(side,t)=>{const b=side==='left'?LEFT:RIGHT;return[bez(b,0,t),bez(b,1,t)];};
 const way=who=>who==='game'?[[505,1060],[505,800]]:[[505,800],...[.25,.5,.75,1].map(t=>leg(who,t))];
 const pts=[...(from==='game'?way('game'):way(from).reverse()),...(to==='game'?way('game').reverse():way(to))];
 const len=[0];for(let i=1;i<pts.length;i++)len.push(len[i-1]+Math.hypot(pts[i][0]-pts[i-1][0],pts[i][1]-pts[i-1][1]));
 const d=Math.min(1,Math.max(0,u))*len.at(-1);let i=1;while(i<len.length-1&&len[i]<d)i++;
 const q=(d-len[i-1])/((len[i]-len[i-1])||1);return[lerp(pts[i-1][0],pts[i][0],q),lerp(pts[i-1][1],pts[i][1],q)];}
/* out 0 = seated in the socket, 1 = fallen out */
export function plug(out){const turn=62*out,gap=60*Math.min(1,out*3),x=760-gap+(22*out),y=1130-16*out,f=x+76;
 const socket=R(850,1064,92,136,{fill:M('#EFE6E2',P.body),...S(P.line,5)})+hatch(850,1064,92,136,{id:'hs',op:.8})+R(834,1084,34,92,{rx:3,fill:M('#FBF9F6',P.bodyLo),...S(P.line,5)})+D('M836 1112H860M836 1148H860',SS(P.line,11,{'stroke-linecap':'butt'}));
 const cable=`M676 1056C676 ${lerp(1130,1078,out)} ${lerp(x-74,692,out)} ${lerp(1130,1058,out)} ${x-36*Math.cos(turn*Math.PI/180)} ${y-36*Math.sin(turn*Math.PI/180)}`;
 const body=R(f,1107,44,10,{fill:M('#FBF9F6',CREAM),...S(P.line,3.5)})+R(f,1143,44,10,{fill:M('#FBF9F6',CREAM),...S(P.line,3.5)})+D(`M${f} 1096V1164H${f-52}L${f-78} 1146V1114L${f-52} 1096Z`,{fill:M(ROSE,P.body),...S(P.line,5.5)})+R(f-112,1119,36,22,{rx:3,fill:P.dark,...S(P.line,4)})+D(`M${f-40} 1112V1148M${f-26} 1112V1148M${f-12} 1112V1148`,S(P.line,4.5));
 return socket+D(cable,SS(P.line,18))+D(cable,SS(M('#77779C',P.body),7))+G(body,`translate(${x} ${y}) rotate(${turn}) translate(${-x} -1130)`)+(out>0&&out<.6?D('M818 1096l-17 -12M814 1122h-20',S(ROSE,6)):'');}
/* the handset: name on its screen, with or without a hat */
export function game(name,hat,label){const screen=D('M438 1158H572V1174H438Z',{fill:ROSE})+R(492,1136,24,22,{fill:CREAM})+R(496,1120,16,16,{fill:CREAM})+(hat?cap(505,1122,40):'')+T(505,hat?1104:1112,name,30,{a:'middle',c:CREAM});
 return R(392,1074,250,176,{rx:40,fill:P.shadow})+R(380,1062,250,176,{rx:40,fill:M('#FBF9F6',P.body),...S(P.line,6)})+R(486,1050,38,16,{rx:3,fill:P.metal,...S(P.line,4)})+R(436,1078,138,98,{rx:8,fill:NAVY,...S(P.line,4.5)})+(P.pow?screen:D('M452 1160L556 1094',S('rgba(244,240,235,.25)',6)))
  +D('M396 1130h12v-12h12v12h12v12h-12v12h-12v-12h-12z',{fill:M(NAVY,P.dark),...S(P.line,3)})+C(596,1118,11,{fill:M(ROSE,P.dark),...S(P.line,4)})+C(608,1148,11,{fill:M(NAVY,P.dark),...S(P.line,4)})+T(505,1217,label,32,{a:'middle',c:I(NAVY,CREAM)});}

/* A whole machine fitted into a box, for the smaller pictures. kind: cabinet | board */
export function fitted(kind,name,x,y,w,h){const[sx,sy,sw,sh]=kind==='cabinet'?[60,430,400,572]:[546,430,418,572];
 const k=Math.min(w/sw,h/sh),s=kind==='cabinet'?cabinet({name,drawers:['','',''],notes:[{t:'saved',p:1}]}):board({name,content:cells([['','7'],['','12'],['','340']].map(([,v],i)=>[['level','friends','coins'][i],v]),'',copyCard(...SL[1],'Max'))});
 return G(s,`translate(${x+(w-sw*k)/2-sx*k} ${y+(h-sh*k)/2-sy*k}) scale(${k})`);}
