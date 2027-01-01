/* The works floor: two machines, a track, a plug and a handset that stay on screen while the story happens to them.
   The storyboard gives events on spoken words; state and camera are worked out from the frame number alone. */
import {P,ROSE,NAVY} from '../look/theme.js';
import {G,R,T,S,D,W,clip,detail} from '../look/svg.js';
import {viewAt,at,toScreen} from '../look/camera.js';
import {lowerRoom,deckPlate,plate,plateBox,leader,brackets,missing} from '../look/parts.js';
import {run,out,inOut,slow,latch,show,stamp,lerp,clamp} from '../look/motion.js';
import * as O from './objects.js';

export const WIDE={z:1.06,x:-30.6,y:12.2};
const FLOOR={z:.98,x:10.2,y:10};   // the whole floor with the handset and the plug above the captions
/* what the camera frames, per subject: [x,y,w,h] in the world */
const BOXES={left:[60,430,400,560],right:[550,430,410,440],notes:[90,548,322,132],drawer:[70,590,380,380],slot:[562,495,386,340],
 game:[370,1040,280,210],plug:[640,1040,320,180],strip:[552,690,406,320],photo:[640,700,230,320],rightStrip:[548,430,414,580]};
const view=name=>{if(name==='wide')return WIDE;if(name==='floor')return FLOOR;
 const[x,y,w,h]=BOXES[name],z=Math.max(1.06,Math.min(2.4,900/w,760/h));return{z,x:510-(x+w/2)*z,y:800-(y+h/2)*z};};
const subject={note:'notes',mark:'notes',open:'drawer',close:'drawer',missing:'slot',copy:'slot',stale:'slot',wipe:'slot',scores:'right',score:'right',photo:'photo',strip:'strip',rename:'game',item:'game',send:'floor',saved:null,label:null,look:null};
const push=(v,k)=>({z:v.z*k,x:510-(510-v.x)*k,y:800-(800-v.y)*k});

/* Camera: to each event's subject, arriving with the word, then a slow push. */
export function plan(events,lights,a,b){const shots=[],strip=events.find(e=>e.do==='strip');
 for(const e of events){const name=e.view??(e.do==='look'||e.do==='label'?e.target:e.do==='saved'?(e.target==='left'?'notes':'right'):subject[e.do]);if(name)shots.push({at:e.at,name:name==='right'&&strip&&e.at>=strip.at?'rightStrip':name});}
 if(lights?.off!==undefined){shots.push({at:lights.off-6,name:'plug'},{at:lights.off+16,name:'right'});}
 if(lights?.on!==undefined)shots.push({at:lights.on-4,name:'plug'},{at:lights.on+14,name:'right'});
 shots.sort((p,q)=>p.at-q.at);
 const views={W:shots.length&&shots[0].at<a+8?view(shots[0].name):WIDE},moves=[];let free=a,last=shots.length&&shots[0].at<a+8?shots[0].name:'wide';
 shots.forEach((s,i)=>{const start=Math.max(free,s.at-8),end=start+14,next=i+1<shots.length?Math.max(end,shots[i+1].at-8):b-1;
  if(s.name===last||end>=b-1||(i+1<shots.length&&shots[i+1].at-8<end))return;
  views['v'+i]=view(s.name);views['p'+i]=push(views['v'+i],1.04);moves.push([start,end,'v'+i,inOut,.15]);if(next-end>10)moves.push([end,next,'p'+i,slow]);free=next;last=s.name;});
 return{views,moves};}

/* Everything the events have done up to frame f. */
function stateAt(f,d,events,lights){
 const st={notes:[],open:{},slot:null,scores:null,photo:0,snapshot:null,name:d.game?.name??'',hat:false,travel:[],stamps:[],labels:[],strip:null,wipe:null,brackets:null};
 const off=lights?.off,on=lights?.on,dead=off!==undefined&&f>=off,back=on!==undefined&&f>=on;
 for(const e of events){if(e.at>f)continue;const k=f-e.at,side=e.target;
  if(e.do==='note')st.notes.push({t:e.text,p:run(f,e.at,e.at+14,x=>x),mark:0});
  if(e.do==='mark'){const n=st.notes.find(n=>n.t===e.text);if(n)n.mark=run(f,e.at,e.at+8,out);}
  if(e.do==='open')st.open[e.drawer-1]={open:latch(f,e.at,e.at+10,58),holds:e.holds,text:e.text};
  if(e.do==='close'&&st.open[e.drawer-1])st.open[e.drawer-1].open=1-latch(f,e.at,e.at+12,58);
  if(e.do==='missing')st.slot={missing:run(f,e.at,e.at+8,out)};
  if(e.do==='copy')st.slot={name:e.text,at:e.at,stale:0};
  if(e.do==='stale'&&st.slot?.name)st.slot.stale=run(f,e.at,e.at+6);
  if(e.do==='wipe'){st.wipe={edge:lerp(500,682,run(f,e.at,e.at+12)),until:e.at+24};if(k>=12&&st.slot)st.slot.gone=true;}
  if(e.do==='scores'){st.scores={title:e.text,list:e.rows.map(r=>({name:r[0],value:r[1],at:e.at+10})),at:e.at};}
  if(e.do==='score'&&st.scores)st.scores.list.unshift({name:e.name,value:e.value,hi:true,at:e.at});
  if(e.do==='photo'){st.photo=latch(f,e.at,e.at+11,176);st.snapshot=st.scores?{at:e.at,names:st.scores.list.map(r=>r.name)}:{at:e.at,names:[]};}
  if(e.do==='rename')st.name=e.text;
  if(e.do==='item')st.hat=true;
  if(e.do==='send'&&k<24)st.travel.push({from:e.from,to:e.to,what:e.what,text:e.text,u:run(f,e.at,e.at+22)});
  if(e.do==='saved')st.stamps.push(e);
  if(e.do==='strip')st.strip=e;
  if(e.do==='label')st.labels.push(e);
 }
 st.dead=dead&&!back;st.restored=back;st.on=on;st.off=off;
 return st;}

function boardContent(f,d,st){
 const right=d.right,values=right.cells??[],volatile=right.volatile!==false;
 const rowsAt=list=>O.rows(st.scores.title,list.slice(0,4));
 if(st.scores){
  const full=st.scores.list.map(r=>({...r,p:run(f,r.at,r.at+5,x=>x)}));
  if(volatile&&st.off!==undefined&&f>=st.off){
   if(st.dead){const o=1-run(f,st.off+4,st.off+30);return o>0?G(rowsAt(full),'translate(0 0)',{opacity:+o.toFixed(3)}):'';}
   /* power is back: only what the last photo held returns */
   const kept=full.map((r,i)=>st.snapshot?.names.includes(r.name)?{...r,p:run(f,st.on+6+(full.length-i)*4,st.on+12+(full.length-i)*4,x=>x)}:{missing:run(f,st.on+44,st.on+56)});
   return rowsAt(kept);}
  const roll=run(f,st.scores.at,st.scores.at+14);
  if(roll<1)return clip(G(O.cells(values,right.slot??'',''),`translate(0 ${-328*roll})`)+G(rowsAt(full),`translate(0 ${328*(1-roll)})`),574,504,362,328);
  return rowsAt(full);}
 if(volatile&&st.off!==undefined&&f>=st.off+4)return'';
 let copy='';const s=st.slot;
 if(s?.missing!==undefined)copy=s.missing>0?clip(missing(765,569,156,88),755,560,176*s.missing,106):'';
 else if(s&&!s.gone){copy=O.copyCard(...O.SL[1],s.name,{stale:s.stale,left:clamp(.8-(f-s.at)/900,.25,.8)});if(st.wipe)copy=clip(copy,740,st.wipe.edge,230,220);}
 return O.cells(values,right.slot??'',copy);}

export function draw(f,d,events,lights){
 const st=stateAt(f,d,events,lights);
 const fall=st.off===undefined?0:f<st.off-6?0:st.on!==undefined&&f>=st.on-8?1-run(f,st.on-8,st.on-1,out):run(f,st.off-6,st.off+2);
 let w=lowerRoom()+deckPlate()+O.cabinet({name:d.left.name,notes:st.notes,drawers:d.left.drawers??[],open:st.open})+O.board({name:d.right.name,content:boardContent(f,d,st),photo:st.dead?st.photo:st.photo});
 if(d.game)w+=O.rail()+O.game(st.name,st.hat,d.game.label??'game');
 for(const t of st.travel){const[x,y]=O.route(t.from,t.to,t.u);w+=O.parcel(x,y,t.what,t.text);}
 if(st.wipe&&f<st.wipe.until)w+=O.squeegee(f<st.wipe.until-12?st.wipe.edge:lerp(682,500,run(f,st.wipe.until-12,st.wipe.until)));
 if(d.plug!==false&&(st.off!==undefined||d.plug))w+=O.plug(fall);
 for(const e of st.stamps){const[x,y]=e.target==='left'?[276,691]:[697,576];w+=stamp(O.savedMark(x,y),f,e.at,x+50,y+20);}
 if(st.strip)w+=strip(f,st.strip);
 return w;}
/* the order rail under the board: what happened, in order */
function strip(f,e){const y=893,n=e.items.length,size=28,wide=e.items.map(t=>Math.max(30,W(t,size,700))),gap=22;
 const total=wide.reduce((q,w)=>q+w,0)+gap*(n-1),x0=755-total/2,xs=wide.map((w,i)=>x0+wide.slice(0,i).reduce((q,v)=>q+v,0)+gap*i+w/2);
 const L=x0-22,R_=x0+total+22;
 let s=R(L+4,y+6,R_-L,104,{fill:P.shadow})+R(L,y,R_-L,104,{fill:'#FBF9F6',...S(NAVY,5)})+D(`M${L+20} ${y+40}H${R_-26}`,S(NAVY,6))+D(`M${R_-36} ${y+28}L${R_-14} ${y+40}L${R_-36} ${y+52}Z`,{fill:NAVY});
 e.items.forEach((label,i)=>{const x=xs[i],a=e.at+i*8;if(f<a)return;s+=stamp(R(x-12,y+28,24,24,{fill:i===n-1?ROSE:'#FBF9F6',...S(NAVY,4)})+T(x,y+86,label,size,{a:'middle',w:700,c:NAVY}),f,a,x,y+40);});
 return s;}

/* Labels are fixed to the screen, with a leader to the thing while the camera rests. */
export function overlay(f,d,events,lights,v){const st=stateAt(f,d,events,lights);let s='';
 const e=st.labels.at(-1);if(!e)return s;
 const out_=e.at+(e.frames??75);if(f>=out_)return s;
 const right=e.target==='right'||e.target==='slot'||e.target==='plug',x=right?950:60,o={kind:e.key?'key':'tag',a:right?'end':'start',w:700},box=plateBox(x,232,e.text,34,o);
 s+=show(plate(x,232,e.text,34,o),f,e.at,out_,box);
 if(v.still&&f>=e.at+6&&f<out_-4){const[bx,by,bw]=BOXES[e.target]??BOXES.right,[tx,ty]=toScreen(v,bx+bw/2,by);
  if(ty>box.y+box.h+24&&tx>30&&tx<990)s+=leader([[box.x+box.w/2,box.y+box.h],[box.x+box.w/2,box.y+box.h+16],[tx,box.y+box.h+16],[tx,ty]]);}
 return s;}
