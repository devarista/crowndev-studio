/* The factory line: editor, change detector, check station, test station, result, on one serpentine conveyor.
   The storyboard gives events on spoken words; parts, machines and camera follow from the frame number alone. */
import {NAVY,ROSE,CREAM,SLATE,P} from '../look/theme.js';
import {G,R,D,T,S,SS,W,hatch,shadow,rivet,detail,clip} from '../look/svg.js';
import {viewAt,follow,at} from '../look/camera.js';
import {plate,plateBox,lamp,pendant,cone} from '../look/parts.js';
import {run,out,inOut,slow,show,stamp,latch,lerp,clamp} from '../look/motion.js';

const AT={editor:[300,760],detector:[900,760],check:[900,1360],tests:[300,1360],result:[500,1960]};
const BUILD=[1090,1960];                                   // the full-build press, beside the line
const NAMES={editor:'EDIT',detector:'CHANGES',check:'CHECK',tests:'TESTS',result:'RESULT'};
const WIDE={z:.55,x:180,y:105};
const station=name=>{const[x,y]=name==='build'?BUILD:AT[name];return{z:1.8,x:510-x*1.8,y:880-(y-60)*1.8};};
const closeUp=name=>{const[x,y]=AT[name];return{z:2.35,x:510-x*2.35,y:870-(y-60)*2.35};};
const VIEWS=name=>name==='wide'?WIDE:name.endsWith('_close')?closeUp(name.slice(0,-6)):station(name);
const push=(v,k)=>({z:v.z*k,x:510-(510-v.x)*k,y:600-(600-v.y)*k});   // grows downward, so the top stays clear of the text
const subject={part:'editor',send:null,work:null,detect:'detector_close',skip:'tests_close',gate:'check_close',fault:'result_close',build:'build',signal:'wide',open:'wide',queue:'check',mark:null,sign:null,headline:null,timer:null,look:null};

export function plan(events,a,b){const shots=[];
 for(const e of events){const name=e.view??(e.do==='look'?e.target:e.do==='send'?e.to:e.do==='work'?e.target+'_close':subject[e.do]);if(name)shots.push({at:e.at,name});}
 shots.sort((p,q)=>p.at-q.at);
 /* while the timer or a headline is up, no tight close-up: it would push the station title under it */
 const up=events.filter(e=>e.do==='timer'||e.do==='headline').map(e=>[e.at,e.at+(e.frames??90)]);
 for(const q of shots)if(up.some(([x,y])=>q.at<y&&q.at+20>x))q.name=q.name.replace('_close','');
 const first=shots.length&&shots[0].at<a+10?shots[0].name:'editor';
 /* only real moves are kept: a new framing that stays long enough to be seen. The hold then runs until the next one. */
 const kept=[];let last=first;
 shots.forEach((q,n)=>{if(q.name===last||(n+1<shots.length&&shots[n+1].at-q.at<24&&shots[n+1].name!==q.name))return;kept.push(q);last=q.name;});
 const views={W:VIEWS(first)},moves=[];let free=a;
 const hold=(key,base,from,to,n)=>{if(to-from<12)return;/* a smaller push while big text is up, so it keeps its air */
  const k=to-from>45&&!up.some(([x,y])=>from<y&&to>x)?1.11:1.05,side=(n%2?1:-1)*(to-from>45?26:10),v=push(base,k);views[key]={...v,x:v.x+side};moves.push([from,to,key,slow]);};
 hold('p',views.W,a,kept.length?Math.max(a,kept[0].at-8):b-1,0);
 kept.forEach((q,n)=>{const start=Math.max(free,q.at-8),end=start+16;if(end>=b-1)return;
  const next=n+1<kept.length?Math.max(end,kept[n+1].at-8):b-1;
  views['v'+n]=VIEWS(q.name);moves.push([start,end,'v'+n,inOut,.12]);hold('p'+n,views['v'+n],end,next,n+1);free=Math.max(end,next);});
 return{views,moves};}

/* The wall follows the camera by .4, so the machines slide in front of it. Only what is on screen is drawn. */
export function wall(v){const w=follow(v,WIDE,.4),x0=-w.x/w.s,x1=(1080-w.x)/w.s,y0=-w.y/w.s,y1=(1330-w.y)/w.s;let s='';
 const from=(a,step)=>Math.floor(a/step)*step;
 for(let y=from(y0,216);y<y1;y+=216){s+=D(`M${x0} ${y}H${x1}`,S(P.seam,2.5));
  for(let x=from(x0,216);x<x1+216;x+=216)s+=D(`M${x} ${y}V${y+216}`,S(P.seam,2.5))+[[14,14],[202,14]].map(([a,b])=>`<circle cx="${x+a}" cy="${y+b}" r="4" fill="${P.seam}"/>`).join('');}
 /* a roof truss every third panel */
 for(let y=from(y0,648);y<y1;y+=648){s+=R(x0,y+40,x1-x0,14,{fill:P.ghostFill,...S(P.ghost,3)})+R(x0,y+130,x1-x0,14,{fill:P.ghostFill,...S(P.ghost,3)});
  for(let x=from(x0,92);x<x1+92;x+=92)s+=D(`M${x} ${y+130}L${x+46} ${y+54}L${x+92} ${y+130}`,SS(P.ghost,7));}
 return G(s,at(w));}

/* a pressure dial: the needle swings only while its machine works */
const dial=(x,y,r,k)=>{const a=(-130+k*260)*Math.PI/180;
 return `<circle cx="${x}" cy="${y}" r="${r}" fill="#FBF9F6" stroke="${NAVY}" stroke-width="6"/>`
  +[-130,-65,0,65,130].map(d=>{const q=d*Math.PI/180;return D(`M${x+Math.sin(q)*r*.72} ${y-Math.cos(q)*r*.72}L${x+Math.sin(q)*r*.88} ${y-Math.cos(q)*r*.88}`,SS(NAVY,3));}).join('')
  +D(`M${x} ${y}L${x+Math.sin(a)*r*.66} ${y-Math.cos(a)*r*.66}`,SS(ROSE,7))+`<circle cx="${x}" cy="${y}" r="6" fill="${NAVY}"/>`;};
const pipe=d=>D(d,SS(P.line,26,{'stroke-linejoin':'round'}))+D(d,SS(P.metal,16,{'stroke-linejoin':'round'}));
const joint=(x,y)=>R(x-18,y-9,36,18,{rx:3,fill:P.metal,...S(NAVY,4)});
const valve=(x,y,a)=>`<circle cx="${x}" cy="${y}" r="30" fill="none" stroke="${NAVY}" stroke-width="12"/><circle cx="${x}" cy="${y}" r="30" fill="none" stroke="${ROSE}" stroke-width="5"/>`
 +[0,60,120].map(d=>D(`M${x-26} ${y}H${x+26}`,{...SS(NAVY,6),transform:`rotate(${d+a} ${x} ${y})`})).join('')+`<circle cx="${x}" cy="${y}" r="8" fill="${NAVY}"/>`;

/* Lamps, pipes and dials in the gaps. Nothing here sits behind a word. */
function fittings(f,st){const w=st.work.check,busy=w&&f<w.at+w.frames,k=w?(busy?run(f,w.at,w.at+w.frames,slow):w.frames>45?.75:.1):0;
 const turn=w?Math.min(f-w.at,w.frames)*6:0;let s='';
 for(const [x,y] of [[600,560],[600,1150],[170,1760],[830,1760]])s+=cone(x,y,330,520)+clip(pendant(x,y),x-90,y-170,180,190)+R(x-30,y-184,60,18,{rx:3,fill:P.metal,...S(NAVY,4)});
 s+=pipe('M600 660V900')+joint(600,700)+joint(600,860)+valve(600,780,turn);
 s+=pipe('M600 1250V1480H500')+joint(600,1290)+dial(600,1370,50,k);
 s+=pipe('M-20 420V1180H100')+joint(-20,560)+joint(-20,900)+dial(-20,760,44,st.edit===undefined?.15:.15+.6*Math.sin(Math.PI*clamp((f-st.edit)/24)));
 /* a cable tray along the top, and the footing under the last row */
 s+=pipe('M-200 250H1500')+[0,1,2,3,4,5].map(i=>joint(-100+i*280,250)).join('');
 for(let x=-200;x<1500;x+=240)s+=R(x,2240,22,300,{fill:P.deck,...S(P.line,4)})+D(`M${x+22} 2252L${x+240} 2520M${x+240} 2252L${x+22} 2520`,SS(P.lowInk,9));
 return s;}

/* rollers under the level runs of the belt: they turn with it */
function rollers(f){let s='';const a=f*9%360;
 for(const [y,x0,x1] of [[Y('editor'),330,1120],[Y('check'),110,1120],[Y('result'),110,470]]){
  for(let x=x0;x<=x1;x+=130)s+=R(x-6,y+30,12,34,{fill:P.deck,...S(P.line,3)})+`<circle cx="${x}" cy="${y+34}" r="17" fill="${P.metal}" stroke="${NAVY}" stroke-width="5"/>`+D(`M${x-11} ${y+34}H${x+11}`,{...SS(NAVY,4),transform:`rotate(${a} ${x} ${y+34})`});}
 return s;}

/* ---- the conveyor ---- */
const Y=s=>AT[s][1]+180;                                  // belt height under a station
const ROUTE=[[AT.editor[0],Y('editor')],[AT.detector[0],Y('detector')],[1150,Y('detector')],[1150,Y('check')],[AT.check[0],Y('check')],[AT.tests[0],Y('tests')],[80,Y('tests')],[80,Y('result')],[AT.result[0],Y('result')]];
const STOP={editor:0,detector:1,check:4,tests:5,result:8};
const LEN=ROUTE.reduce((l,p,i)=>(i?[...l,l[i-1]+Math.hypot(p[0]-ROUTE[i-1][0],p[1]-ROUTE[i-1][1])]:[0]),[]);
function along(d){let i=1;while(i<LEN.length-1&&LEN[i]<d)i++;const q=clamp((d-LEN[i-1])/((LEN[i]-LEN[i-1])||1));
 return[lerp(ROUTE[i-1][0],ROUTE[i][0],q),lerp(ROUTE[i-1][1],ROUTE[i][1],q)];}
const line_=()=>'M'+ROUTE.map(p=>p.join(' ')).join('L');
function belt(f){const d=line_();
 return D(d,SS(P.line,58,{'stroke-linejoin':'round','stroke-linecap':'round'}))+D(d,SS(P.metal,44,{'stroke-linejoin':'round','stroke-linecap':'round'}))
 +D(d,SS(SLATE,30,{'stroke-linecap':'butt','stroke-dasharray':'14 26','stroke-dashoffset':-(f*4%40)}));}
/* a changed file: a card with code bars; the rose one is the edit */
const block=(x,y,fixed)=>shadow(x-44,y-92,88,84,6,10)+R(x-44,y-92,88,84,{rx:6,fill:'#FBF9F6',...S(NAVY,5)})+[0,1,2].map(i=>R(x-28,y-76+i*22,i===2?34:56,10,{fill:i===1&&!fixed?ROSE:SLATE})).join('');

/* ---- stations ---- */
const frame=(name,label,body,active)=>{const[x,y]=AT[name];
 return shadow(x-200,y-300,400,420,8,16)+R(x-200,y-300,400,420,{rx:10,fill:P.body,...S(P.line,6)})+hatch(x-194,y-294,388,16)
  +R(x-176,y-268,352,66,{rx:4,fill:'#FBF9F6',...S(NAVY,4)})+T(x,y-219,label,label.length>9?38:52,{a:'middle',c:NAVY})
  +R(x-176,y-180,352,270,{rx:6,fill:P.surface,...S(P.line,5)})+hatch(x-173,y-177,346,12)
  /* lid, footing, grilles and the run lamp */
  +R(x-212,y-318,424,26,{rx:5,fill:P.dark,...S(P.line,5)})+D(`M${x-198} ${y-308}H${x+198}`,S('#5B5D8C',3))
  +R(x+134,y-338,44,20,{rx:3,fill:P.dark,...S(P.line,4)})+lamp(x+156,y-340,12,active)
  +R(x-186,y+98,372,18,{rx:3,fill:P.dark,...S(P.line,4)})+[-3,-2,-1,0,1,2,3].map(i=>D(`M${x+i*22} ${y+102}v10`,SS('#A9A6BC',6))).join('')
  +[-1,1].map(q=>[0,1,2,3,4,5].map(i=>D(`M${x+q*188} ${y-150+i*18}h${-q*6}`,SS('#8987A6',5))).join('')).join('')
  +R(x-168,y-260,336,50,{rx:2,fill:'none',...S('#A9A6BC',2)})
  +body+detail(()=>[[-182,-278],[182,-278],[-182,80],[182,80]].map(([a,b])=>rivet(x+a,y+b)).join(''));};
const gear=(x,y,r,a)=>{let s='';for(let i=0;i<8;i++)s+=R(x-7,y-r-10,14,18,{fill:P.metal,...S(NAVY,3),transform:`rotate(${a+i*45} ${x} ${y})`});return s+`<circle cx="${x}" cy="${y}" r="${r}" fill="${P.metal}" stroke="${NAVY}" stroke-width="5"/><circle cx="${x}" cy="${y}" r="${r*.35}" fill="${ROSE}" stroke="${NAVY}" stroke-width="4"/>`;};

const BODY={
 editor(f,st){const[x,y]=AT.editor,k=st.edit===undefined?0:Math.sin(Math.PI*clamp((f-st.edit)/20));
  /* the edit arm presses down on the card */
  const t=st.edit===undefined?99:f-st.edit,typing=t<24;
  let s=R(x-150,y-160,300,130,{rx:4,fill:NAVY})+[0,1,2,3].map(i=>{const full=[190,240,150,210][i],w=i===2?full*clamp(t/20):full;
   return `<circle cx="${x-134}" cy="${y-136+i*28}" r="4" fill="#8987A6"/>`+R(x-118,y-142+i*28,w,12,{fill:i===2?ROSE:'#8987A6'})+(i===2&&typing?R(x-114+w,y-146,9,20,{fill:CREAM}):'');}).join('');
  /* the keys */
  for(let r=0;r<2;r++)for(let c=0;c<4;c++){const down=typing&&(c*3+r*5)%7===Math.floor(t/3)%7;
   s+=R(x-152+c*38+r*10,y-6+r*34+(down?5:0),30,24,{rx:4,fill:down?ROSE:P.metal,...S(NAVY,3)});}
  return s+D(`M${x+130} ${y-170}V${y-10+k*70}H${x+40}`,SS(NAVY,22))+D(`M${x+130} ${y-170}V${y-10+k*70}H${x+40}`,SS(P.metal,12))+R(x+6,y-16+k*70,46,34,{rx:4,fill:ROSE,...S(NAVY,4)});},
 detector(f,st){const[x,y]=AT.detector;let s='';const sweep=st.detect===undefined?-1:run(f,st.detect,st.detect+18,x=>x);
  for(let r=0;r<3;r++)for(let c=0;c<4;c++){const bx=x-158+c*82,by=y-160+r*74,hot=r===1&&c===2&&sweep>=.6;
   s+=R(bx,by,68,60,{rx:4,fill:hot?ROSE:'#FBF9F6',...S(NAVY,hot?6:3)});
   if(!hot&&st.detect!==undefined&&sweep>=c/4)s+=D(`M${bx+18} ${by+32}l12 12l22 -24`,S(NAVY,6));}
  const cx=x-170+clamp(sweep)*330;
  s+=D(`M${x-170} ${y-170}H${x+170}`,SS(NAVY,8))+R(cx-22,y-182,54,24,{rx:4,fill:ROSE,...S(NAVY,4)});
  if(sweep>=0&&sweep<1)s+=R(cx,y-158,10,232,{fill:ROSE,opacity:.85});
  return s;},
 check(f,st){const[x,y]=AT.check,w=st.work.check,busy=w&&f<w.at+w.frames,p=w?run(f,w.at,w.at+w.frames,t=>t):0,a=busy?(f-w.at)*(w.frames>45?3:14):w?w.frames*14:0;
  let s=(st.gate===undefined?gear(x-84,y-96,46,a)+gear(x+14,y-62,34,-a*1.35):'')+R(x-160,y+26,320,34,{rx:4,fill:'#FBF9F6',...S(NAVY,4)})+R(x-154,y+32,308*p,22,{fill:w&&w.frames>45?SLATE:ROSE});
  if(st.gate===undefined){const up=busy?Math.abs(Math.sin((f-w.at)/4))*34:0;
   s+=R(x+92,y-158,44,60,{rx:4,fill:P.metal,...S(NAVY,4)})+D(`M${x+114} ${y-98}v${18+up}`,SS(NAVY,12))+R(x+88,y-80+up,52,22,{rx:4,fill:ROSE,...S(NAVY,4)});}
  s+=[0,1,2,3,4,5,6,7,8].map(i=>D(`M${x-150+i*38} ${y+68}v10`,SS(NAVY,3))).join('');
  if(w&&!busy&&st.gate===undefined)s+=stamp(`<circle cx="${x+112}" cy="${y-104}" r="52" fill="${ROSE}" stroke="${NAVY}" stroke-width="6"/>`+D(`M${x+86} ${y-104}l18 20l34 -40`,S(NAVY,10)),f,w.at+w.frames,x+112,y-104);
  if(st.gate!==undefined){const g=latch(f,st.gate,st.gate+10,130),reach=run(f,st.gate,st.gate+14,out),end=x+170-reach*104;
   s+=R(x-156,y-150,140,120,{rx:8,fill:'#FBF9F6',...S(NAVY,6)})+T(x-86,y-104,'DATA',34,{a:'middle',c:NAVY})+T(x-86,y-56,'IN USE',30,{a:'middle',w:700,c:NAVY})
    +D(`M${x+172} ${y-90}H${end}`,SS(NAVY,22))+D(`M${x+172} ${y-90}H${end}`,SS(P.metal,12))+R(end-26,y-108,30,36,{rx:4,fill:ROSE,...S(NAVY,4)})
    +R(x+8,y-178,22,20+g*150,{fill:ROSE,...S(NAVY,4)});}
  return s;},
 tests(f,st){const[x,y]=AT.tests;let s='';const k=st.skip;
  for(let i=0;i<4;i++){const bx=x-160+i*82,hot=i===1||i===2,lit=k!==undefined&&f>=k+8+i*4;
   s+=R(bx,y-150,68,170,{rx:6,fill:'#FBF9F6',...S(NAVY,4)})+lamp(bx+34,y-116,15,lit&&hot);
   if(k!==undefined&&lit)s+=hot?D(`M${bx+18} ${y-30}l12 12l22 -26`,S(NAVY,7)):D(`M${bx+14} ${y-46}h40M${bx+40} ${y-60}l16 14l-16 14`,S(SLATE,7));
   const wt=st.work.tests,dip=wt&&hot&&f<wt.at+wt.frames?Math.abs(Math.sin((f-wt.at+i*5)/6))*10:0;
   s+=D(`M${bx+34} ${y-180}v${14+dip}`,SS(NAVY,10))+R(bx+20,y-168+dip,28,14,{rx:3,fill:P.metal,...S(NAVY,3)});
   if(st.work.tests&&hot){const w=st.work.tests;if(f<w.at+w.frames)s+=R(bx+14,y-80+((f-w.at)*7+i*20)%80,40,14,{fill:ROSE});}}
  if(k!==undefined)s+=T(x-126,y+62,'SKIP',30,{a:'middle',c:P.ink})+T(x-3,y+62,'RUN',30,{a:'middle',c:P.ink})+T(x+120,y+62,'SKIP',30,{a:'middle',c:P.ink});
  return s;},
 result(f,st){const[x,y]=AT.result,on=st.done!==undefined&&f>=st.done;
  let s=lamp(x,y-70,70,on);
  s+=R(x+76,y+20,96,14,{rx:4,fill:NAVY});
  if(on){const h=48*run(f,st.done,st.done+12,out);s+=R(x+84,y+28,80,h,{fill:'#FBF9F6',...S(NAVY,3)})+[0,1,2].map(i=>h>14+i*12?R(x+94,y+38+i*12,i===1?60:44,6,{fill:i===1?ROSE:SLATE}):'').join('');}
  for(let i=0;i<5;i++)s+=R(x-166,y-150+i*30,40,18,{rx:3,fill:on&&f>=st.done+i*3?ROSE:'#FBF9F6',...S(NAVY,3)});
  if(st.fault!==undefined&&f>=st.fault)s+=stamp(D(`M${x+92} ${y-2}l40 -70l40 70Z`,{fill:ROSE,...S(NAVY,6)})+T(x+132,y-16,'!',40,{a:'middle',c:NAVY}),f,st.fault,x+132,y-30);
  return s;}
};

function stateAt(f,events){const st={work:{},marks:[],signs:{},part:null,queue:null,headline:null,timer:null};
 for(const e of events){if(e.at>f)continue;
  if(e.do==='part'){st.part={from:0,to:0,at:e.at,fixed:false};st.edit=e.at;st.done=undefined;}
  if(e.do==='send'){const now=st.part?st.part.to:0;st.part={from:now,to:LEN[STOP[e.to]],at:e.at,frames:e.frames??24,fixed:st.part?.fixed||e.to==='editor'};}
  if(e.do==='work'){st.work[e.target]={at:e.at,frames:Math.round((e.seconds??.5)*30)};}
  if(e.do==='detect')st.detect=e.at;
  if(e.do==='skip')st.skip=e.at;
  if(e.do==='gate')st.gate=e.at;
  if(e.do==='fault')st.fault=e.at;
  if(e.do==='queue')st.queue={at:e.at,count:e.count};
  if(e.do==='build')st.build=e.at;
  if(e.do==='open')st.open=e.at;
  /* the answer going back clears the line for the last shot */
  if(e.do==='signal'){st.signal=e.at;st.done=e.at;st.queue=st.gate=st.build=st.open=st.fault=undefined;}
  if(e.do==='mark')st.marks.push(e);
  if(e.do==='sign')st.signs[e.target]=e.text;
  if(e.do==='headline')st.headline=e;
  if(e.do==='timer')st.timer=e;
 }
 return st;}

export function draw(f,d,events){const st=stateAt(f,events);
 let s='';for(let x=-400;x<1700;x+=216)s+=D(`M${x} -200V2600`,S(P.seam,2.5));for(let y=-80;y<2600;y+=216)s+=D(`M-400 ${y}H1700`,S(P.seam,2.5));
 s+=fittings(f,st);
 for(const row of [Y('editor'),Y('check'),Y('result')])s+=R(-200,row+62,1600,26,{fill:P.deck,...S(P.line,4)})+hatch(-200,row+88,1600,26,{op:.7});
 for(const row of [Y('editor'),Y('check'),Y('result')])for(let x=-170;x<1400;x+=54)s+=`<circle cx="${x}" cy="${row+75}" r="4" fill="${P.line}"/>`;
 s+=rollers(f)+belt(f);
 const here=st.part?Object.keys(STOP).find(n=>LEN[STOP[n]]===st.part.to&&f>=st.part.at+(st.part.frames??0)):undefined;
 for(const name in AT){const w=st.work[name],busy=w&&f<w.at+w.frames;s+=frame(name,st.signs[name]??NAMES[name],BODY[name](f,st),busy||name===here);}
 /* the card on the belt, and those piling up in front of the check station */
 if(st.queue){for(let i=0;i<st.queue.count;i++){const a=st.queue.at+i*9;if(f<a)break;s+=stamp(block(1150-i*98,Y('check')),f,a,1150-i*98,Y('check')-50);}}
 if(st.part){const p=st.part,u=p.frames?run(f,p.at,p.at+p.frames):1,[x,y]=along(lerp(p.from,p.to,u));
  s+=R(x-56,y-12,112,16,{rx:4,fill:P.metal,...S(NAVY,4)})+[-36,36].map(a=>`<circle cx="${x+a}" cy="${y+8}" r="11" fill="${NAVY}"/><circle cx="${x+a}" cy="${y+8}" r="4" fill="${CREAM}"/>`).join('')+block(x,y-8,p.fixed);}
 if(st.build!==undefined&&f>=st.build){const[x,y]=BUILD;
  /* the full build press stands apart and stays dark */
  s+=stamp(R(x-200,y-230,400,300,{rx:10,fill:P.ghostFill,...S(P.line,5,{'stroke-dasharray':'18 14'})})+T(x,y-100,'FULL BUILD',50,{a:'middle',c:P.ink})+T(x,y-20,'not in the 0.2 s',44,{a:'middle',w:700,c:P.ink}),f,st.build,x,y-80);}
 if(st.open!==undefined&&f>=st.open){let o='';for(const n of ['detector','tests','check','editor']){const[x,y]=AT[n];
   for(const px of [x-232,x+214]){o+=R(px,y-330,18,470,{fill:ROSE,...S(NAVY,4)});for(let k=0;k<4;k++)o+=D(`M${px} ${y-260+k*110}h18`,S(NAVY,4));}
   o+=R(x-232,y-338,464,20,{fill:P.metal,...S(NAVY,4)})+hatch(x-232,y-338,464,20,{op:.7});}
  s+=G(o,'translate(0 0)',{opacity:run(f,st.open,st.open+10)});}
 if(st.signal!==undefined){const u=run(f,st.signal,st.signal+36),[x,y]=along(lerp(LEN.at(-1),0,u));if(u<1)s+=`<circle cx="${x}" cy="${y}" r="34" fill="${ROSE}" stroke="${NAVY}" stroke-width="8"/>`;}
 for(const m of st.marks){const[x,y]=AT[m.target];s+=stamp(R(x-120,y-368,240,64,{rx:12,fill:'#FBF9F6',...S(NAVY,5)})+`<image href="${m.icon}" x="${x-108}" y="${y-363}" width="216" height="54" preserveAspectRatio="xMidYMid meet"/>`,f,m.at,x,y-336);}
 return s;}

/* Fixed to the screen: the headline above the line and the big timer. */
export function overlay(f,d,events){const st=stateAt(f,events);let s='';
 const h=st.headline;
 if(h&&f<h.at+(h.frames??90)){const size=h.text.length>18?46:56,b=plateBox(510,222,h.text,size,{a:'middle'});s+=show(plate(510,222,h.text,size,{a:'middle',kind:h.key?'key':'tag'}),f,h.at,h.at+(h.frames??90),b);}
 const t=st.timer;
 if(t&&f<t.at+(t.frames??90)){const w=Math.max(360,W(t.text,150)+80);
  const tall=t.note2?222:172,art=shadow(510-w/2,220,w,tall,14,14)+R(510-w/2,220,w,tall,{rx:14,fill:'#FBF9F6',...S(NAVY,8)})+T(510,336,t.text,124,{a:'middle',c:NAVY,ls:-4})+(t.note?T(510,378,t.note,32,{a:'middle',w:700,c:NAVY}):'')+(t.note2?T(510,424,t.note2,32,{a:'middle',w:700,c:NAVY}):'');
  s+=stamp(art,f,t.at,510,306);}
 return s;}
