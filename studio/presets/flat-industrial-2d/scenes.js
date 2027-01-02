/* V2 scene templates of flat-industrial-2d. Data only comes in; the drawing, camera and motion are fixed here.
   World units are screen pixels at zoom 1. Text drawn in the world is 30 or more, so it never falls under 28 px. */
import {NAVY,ROSE,CREAM,setTheme,lightAt,P} from '../look/theme.js';
import {clip} from '../look/svg.js';
import * as works from './works.js';
import * as factory from './factory.js';
import {fitted,board as machineBoard} from './objects.js';
import {G,R,D,T,S,SS,defs,setZoom,resetClips,hatch,shadow,rivet,detail,line} from '../look/svg.js';
import {viewAt,at} from '../look/camera.js';
import {backdrop,lowerRoom,deckPlate,plate,sheet,corner,wordmark,track,lamp,wallFill} from '../look/parts.js';
import {beam,buildCaptions,captionAt} from '../look/captions.js';
import {run,slow,latch,stamp,inOut} from '../look/motion.js';

const WIDE={z:1.06,x:-30.6,y:12.2},SLIDE=10,CX=510,CY=800;
const text=(x,y,t,size,o={})=>T(x,y,t,size,{a:'middle',...o});
const picture=(a,x,y,s)=>a?`<image href="${a}" x="${x}" y="${y}" width="${s}" height="${s}" preserveAspectRatio="xMidYMid meet"/>`:'';
/* A machine body: the house object for any named thing. */
const box=(x,y,w,h,fill=P.body)=>shadow(x,y,w,h,8,16)+R(x,y,w,h,{rx:8,fill,...S(P.line,6)})+hatch(x+6,y+6,w-12,16)+detail(()=>rivet(x+18,y+h-18)+rivet(x+w-18,y+h-18)+rivet(x+18,y+38)+rivet(x+w-18,y+38));
const card=(x,y,w,h)=>shadow(x,y,w,h,4,14)+R(x,y,w,h,{rx:4,fill:'#FBF9F6',...S(NAVY,5)});

/* The house's drawn objects, seen flat from the front. Each fills the box x, y, w, h. The two machines are the works-floor drawings. */
const OBJECTS={
 cabinet(x,y,w,h){let s=R(x,y,w,h,{rx:6,fill:P.bodyHi,...S(NAVY,5)});const dh=(h-24)/3;
  for(let i=0;i<3;i++){const dy=y+12+i*dh;s+=R(x+14,dy,w-28,dh-10,{rx:4,fill:P.body,...S(CREAM,3)})+R(x+w*.22,dy+(dh-10)/2-13,w*.34,26,{rx:3,fill:'#FBF9F6',...S(NAVY,4)})+R(x+w*.66,dy+(dh-10)/2-9,w*.18,18,{rx:4,fill:ROSE,...S(NAVY,3.5)});}
  return s;},
 board(x,y,w,h){let s=R(x,y,w,h-22,{rx:6,fill:'#FFFDFA',...S(NAVY,7)})+R(x+10,y+h-22,w-20,18,{rx:4,fill:P.metal,...S(NAVY,4)})+R(x+w*.62,y+h-30,w*.2,16,{rx:4,fill:ROSE,...S(NAVY,3.5)});
  for(let i=0;i<4;i++){const cx=x+16+(i%2)*(w/2-10),cy=y+16+Math.floor(i/2)*((h-22)/2-8),cw=w/2-22,ch=(h-22)/2-24;s+=R(cx,cy,cw*.6,16,{fill:NAVY})+R(cx,cy+28,cw,ch-28,{rx:3,fill:'none',...S(NAVY,2.5)})+D(`M${cx+14} ${cy+28+(ch-28)*.5}h${cw*.5}`,S(NAVY,8));}
  return s;},
 server(x,y,w,h){let s=R(x,y,w,h,{rx:6,fill:P.body,...S(NAVY,6)});const uh=(h-20)/4;
  for(let i=0;i<4;i++){const uy=y+10+i*uh;s+=R(x+12,uy,w-24,uh-8,{rx:4,fill:P.dark,...S(CREAM,2.5)})+[0,1,2,3,4].map(k=>D(`M${x+30+k*18} ${uy+10}v${uh-28}`,SS(CREAM,6))).join('')+lamp(x+w-44,uy+(uh-8)/2,9);}
  return s;},
 phone(x,y,w,h){const pw=Math.min(w,h*.55),px=x+(w-pw)/2;
  return shadow(px,y,pw,h,22,10)+R(px,y,pw,h,{rx:22,fill:P.body,...S(NAVY,6)})+R(px+12,y+30,pw-24,h-68,{rx:6,fill:'#FBF9F6',...S(NAVY,4)})+D(`M${px+pw*.38} ${y+16}h${pw*.24}`,S(CREAM,6))+`<circle cx="${px+pw/2}" cy="${y+h*.34}" r="${pw*.13}" fill="${ROSE}" stroke="${NAVY}" stroke-width="5"/>`+[0,1,2].map(i=>D(`M${px+pw*.25} ${y+h*.52+i*30}h${pw*.5}`,S(NAVY,9))).join('');}
};
const drawn=(it,x,y,w,h)=>it.icon?picture(it.icon,x+(w-Math.min(w,h))/2,y+(h-Math.min(w,h))/2,Math.min(w,h)):it.object?OBJECTS[it.object](x,y,w,h):'';

/* Each template returns its parts: {at: frame the part appears (0 = from the start), box, svg}. `cues` gives the frame of item i of n. */
const T_={
 hook(d,c){const items=d.items||[],w=330;
  return items.map((it,i)=>{const w=390,x=items.length===1?315:100+i*430,y=650;
   return{at:c(it,i,items.length),box:[x,y,w,500],svg:box(x,y,w,500)+R(x+22,y+56,w-44,330,{rx:6,fill:'#FBF9F6',...S(NAVY,5)})+drawn(it,x+50,y+80,w-100,282)+plate(x+w/2,y+408,it.label,40,{a:'middle'})};});},
 compare(d,c){return[d.left,d.right].map((it,i)=>{const x=100+i*430,y=520,w=390;
   const art=it.icon||it.object;
   return{at:c(it,i,2),box:[x,y,w,600],focus:[x,y,w,art?420:330],svg:box(x,y,w,600)+plate(x+w/2,y+40,it.title,40,{a:'middle',riv:true})+R(x+24,y+130,w-48,440,{rx:6,fill:'#FBF9F6',...S(NAVY,5)})
    +drawn(it,x+70,y+138,w-140,160)+it.lines.map((l,n)=>text(x+w/2,y+(art?344:220)+n*46,l,38,{c:NAVY})).join('')};});},
 flow(d,c){const n=d.nodes.length,h=Math.min(190,(720-(n-1)*50)/n),step=h+50,y0=480;
  return d.nodes.map((it,i)=>{const x=275,y=y0+i*step,w=470,tx=it.icon?555:510,size=it.icon?36:44,ty=y+h/2+(it.note?-4:16);
   return{at:c(it,i,n),box:[x,y,w,h],svg:(i?track([`M510 ${y-50}V${y}`]):'')+box(x,y,w,h)+R(x+22,y+30,w-44,h-50,{rx:5,fill:'#FBF9F6',...S(NAVY,4.5)})+picture(it.icon,x+36,y+h/2-26,64)
    +text(tx,ty,it.label,size,{c:NAVY})+(it.note?text(tx,ty+38,it.note,30,{c:NAVY,w:700}):'')};});},
 timeline(d,c){const n=d.steps.length,step=Math.min(160,720/n),y0=490;
  return d.steps.map((it,i)=>{const y=y0+i*step;return{at:c(it,i,n),box:[275,y,470,110],
    svg:(i?D(`M510 ${y-step+110}V${y}`,SS(P.line,10)):'')+card(275,y,470,110)+`<circle cx="285" cy="${y+14}" r="30" fill="${ROSE}" stroke="${NAVY}" stroke-width="5"/>`+text(285,y+26,i+1,32,{c:NAVY})+text(510,y+70,it.label,34,{c:NAVY})};});},
 bars(d,c){const n=d.bars.length,max=Math.max(...d.bars.map(b=>b.value))||1,step=Math.min(180,640/n),y0=580;
  return[{at:0,box:[275,460,470,90],still:true,svg:plate(510,470,d.title,40,{a:'middle',kind:'key'})},
   ...d.bars.map((it,i)=>{const y=y0+i*step,w=Math.max(12,240*it.value/max);
    return{at:c(it,i,n),box:[275,y,470,step-30],svg:card(275,y,470,step-30)+T(299,y+44,it.label,32,{c:NAVY,w:700})+R(299,y+64,w,step-118,{fill:NAVY})+T(299+w+16,y+64+(step-118)/2+12,`${it.value} ${d.unit}`,32,{c:NAVY})};})];},
 code(d,c){return[d.before,d.after].map((it,i)=>{const y=480+i*380,x=260,w=500;
   return{at:c(it,i,2),box:[x,y,w,340],svg:card(x,y,w,340)+R(x,y,w,64,{rx:4,fill:i?ROSE:NAVY,...S(NAVY,5)})+T(x+22,y+44,it.title,32,{c:i?NAVY:CREAM})
    +it.lines.map((l,n)=>(it.mark===n+1?R(x+12,y+82+n*50,w-24,46,{rx:3,fill:ROSE}):'')+T(x+24,y+116+n*50,l.replace(/^ +/,m=>'\u00a0'.repeat(m.length)),32,{c:NAVY,w:700})).join('')};});},
 payoff(d){return[{at:0,box:[100,470,820,690],still:true,svg:sheet(470,690)+[[100,470],[920,470],[100,1160],[920,1160]].map(p=>corner(...p)).join('')
   +d.lines.map((l,i)=>text(510,620+i*110,l,64,{c:NAVY})).join('')+(d.plate?plate(510,990,d.plate,50,{a:'middle',kind:'key',riv:true}):'')}];},
 summary(d,c){const half=[d.left,d.right].map((it,i)=>{const cx=i?715:305;
   return{at:c(it,i,2),box:[cx-200,500,400,600],focus:[cx-170,640,340,400],svg:fitted(it.kind,it.name,cx-160,520,320,380)+it.lines.map((l,n)=>text(cx,966+n*56,l,48,{c:NAVY})).join('')};});
  return[{at:0,box:[80,470,860,800],still:true,svg:sheet(470,750)+D('M510 500V1080',S(NAVY,5))+[[60,470],[960,470],[60,1220],[960,1220]].map(p=>corner(...p)).join('')},
   ...half,...(d.plate?[{at:0,box:[300,1100,420,90],still:true,svg:plate(510,1112,d.plate,46,{a:'middle',kind:'key',riv:true})}]:[])];},
 outro(d){const size=30,w=size*.78+18*size*.72;
  if(d.board){const words=d.lines.map((l,i)=>text(755,556+i*62,l,40,{c:NAVY})).join('')+R(610,740,290,74,{rx:3,fill:'#EBD6D5',...S(NAVY,4)})+D('M632 756V798',S(NAVY,6));
   return[{at:0,box:[90,470,840,800],still:true,svg:G(machineBoard({name:d.board,content:words}),'translate(-560 -145) scale(1.42)')+wordmark(510-w/2,1262,size)}];}
  return[{at:0,box:[100,520,820,620],still:true,svg:sheet(520,620)+d.lines.map((l,i)=>text(510,720+i*110,l,62,{c:NAVY})).join('')+wordmark(510-w/2,1060,size)}];}
};

/* Camera. tour: a close-up on each part as it arrives, a slow push, then the wide to finish. */
function closeOn([x,y,w,h],k=1){const z=Math.max(WIDE.z,Math.min(2.4,900/w,760/h))*k;return{z,x:CX-(x+w/2)*z,y:CY-(y+h/2)*z};}
const pushed=(v,k)=>({z:v.z*k,x:CX-(CX-v.x)*k,y:CY-(CY-v.y)*k});
function plan(camera,parts,a,b){const views={W:WIDE},moves=[];
 if(camera==='push-in'){views.P=pushed(WIDE,1.08);moves.push([a+6,b-1,'P',slow]);}
 if(camera==='tour'){const seen=parts.filter(p=>!p.still),home=b-40;let free=a+2;
  seen.forEach((p,i)=>{const s=Math.max(free,p.at-6),m=s+14,next=i+1<seen.length?seen[i+1].at-6:home;if(m>=home)return;
   views['c'+i]=closeOn(p.focus||p.box);views['d'+i]=pushed(views['c'+i],1.04);moves.push([s,m,'c'+i,inOut]);
   if(next-m>8)moves.push([m,next,'d'+i,slow]);free=Math.max(m,next);});
  if(moves.length)moves.push([Math.max(free,home),Math.min(b-1,Math.max(free,home)+18),'W',inOut]);}
 return{views,moves};}

let list=[],caps=[],total=0;
export function load(story,voice){total=Math.round(voice.seconds*30);caps=buildCaptions(story.captions,story.words);
 list=story.scenes.map((s,n)=>{const a=s.from,b=s.to;
  /* an item appears on its cue word; without one, items spread over the first two thirds of the scene */
  const cue=(it,i,k)=>it.at??(i===0?a:a+Math.round(i*(b-a)*.66/k));
  if(s.template==='works')return{...s,a,b,parts:[],...(s.camera==='tour'?works.plan(s.data.events,s.lights,a,b):plan(s.camera,[],a,b))};
  if(s.template==='factory')return{...s,a,b,parts:[],...(s.camera==='tour'?factory.plan(s.data.events,a,b):plan(s.camera,[],a,b))};
  const parts=T_[s.template](s.data,cue);
  return{...s,a,b,parts,...plan(s.camera,parts,a,b)};});
 return total;}
/* lights: the power cut of one scene. */
const lit=(s,f)=>setTheme(s.lights?lightAt(f,s.lights.off,s.lights.on??Infinity):{});
function picture_(s,f){lit(s,f);const v=viewAt(f,s.views,'W',s.moves);
 if(s.template==='factory'){setZoom(v.z,v.p);/* nothing is drawn under the caption beam, so the renderer has no old piece of it to leave there */
  const world=clip(G(factory.draw(f,s.data,s.data.events),at(v)),0,0,1080,1330);setZoom();
  return{svg:wallFill()+clip(factory.wall(v),0,0,1080,1330)+world+factory.overlay(f,s.data,s.data.events),v};}
 let svg=backdrop(v,WIDE,[265,755]);setZoom(v.z,v.p);
 if(s.template==='works'){svg+=G(works.draw(f,s.data,s.data.events,s.lights),at(v));setZoom();
  return{svg:svg+works.overlay(f,s.data,s.data.events,s.lights,v),v};}
 let w=lowerRoom()+deckPlate();
 /* parts are built once at normal line weight, so a close-up draws them a little heavier, as the style's own wide does */
 for(const p of s.parts)if(f>=p.at)w+=p.at<=s.a?p.svg:stamp(p.svg,f,p.at,p.box[0]+p.box[2]/2,p.box[1]+p.box[3]/2);
 svg+=G(w,at(v));setZoom();
 if(s.template==='hook'&&v.name==='W')s.data.lines.forEach((l,i)=>{svg+=T(56,330+i*126,l,110,{ls:-4});});
 return{svg,v};}
export function scene(f){resetClips();setZoom();setTheme();
 let i=list.findIndex(s=>f<s.b);if(i<0)i=list.length-1;
 const s=list[i];let under='',low=1;
 if(i&&s.transition==='sheet'&&f<s.a+SLIDE){const prev=list[i-1],p=picture_(prev,prev.b-1);under=p.svg;low=p.v.p;}
 const cur=picture_(s,f),svg=under?under+G(cur.svg,`translate(0 ${1326*(1-latch(f,s.a-1,s.a+SLIDE,1326))})`):cur.svg;
 /* the hatch patterns of a close-up have their own scale, so the definitions are written for it */
 line.p=Math.min(cur.v.p,low);const d=defs();setZoom();
 return{pic:d+svg+beam(),cap:captionAt(caps,f),grain:P.on?'L':'D',zoom:+cur.v.z.toFixed(3)};}
