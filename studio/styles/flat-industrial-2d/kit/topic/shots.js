/* TOPIC (placeholder): the shot list as code. scene(f) returns the whole picture for frame f from f alone. */
import {P,setTheme,lightAt,NAVY} from '../look/theme.js';
import {G,R,D,T,S,W,defs,line,setZoom,resetClips} from '../look/svg.js';
import {viewAt,at,toScreen} from '../look/camera.js';
import {backdrop,lowerRoom,deckPlate,wallFill,wallLines,label,plate,leader,sheet,corner,wordmark} from '../look/parts.js';
import {beam,buildCaptions,captionAt} from '../look/captions.js';
import {run,inOut,slow,latch,press,leaderOn} from '../look/motion.js';
import {TEXT,CAPTIONS,MIN_WORD} from './words.js';
import {machineBack,machineFront,shelf,block,PLACES} from './things.js';

/* ==== camera. A name ending in b is where the slow push of that view ends ==== */
const VIEWS={WIDE:{z:1.06,x:-30.6,y:12.2},A:{z:1.9,x:6.5,y:-487},Ab:{z:2,x:-20,y:-535},B:{z:1.9,x:-924.5,y:-487},
 DETAIL:{z:2.3,x:-1226.5,y:-669},DETAILb:{z:2.4,x:-1302,y:-707},DARK:{z:1.9,x:6.5,y:-487},DARKb:{z:2,x:-20,y:-535}};
/* [first frame, last frame, view, easing, dip]. Start each move on a spoken word. */
const MOVES=[[12,28,'A'],[28,50,'Ab',slow],[52,68,'WIDE'],[75,91,'B'],[91,103,'DETAIL'],[103,150,'DETAILb',slow],
 [152,170,'A',inOut,.2],[172,192,'DETAIL',inOut,.3],[192,228,'DETAILb',slow],[230,244,'WIDE'],[262,278,'DARK'],[278,298,'DARKb',slow]];
const PAGES={FULL:{z:1,x:0,y:0},LEFT:{z:1.8,x:110,y:-231},LEFTb:{z:1.86,x:92,y:-245},RIGHT:{z:1.8,x:-890,y:-231},RIGHTb:{z:1.86,x:-918,y:-245}};
const PAGE_MOVES=[[312,326,'LEFT'],[326,336,'LEFTb',slow],[336,350,'RIGHT'],[350,360,'RIGHTb',slow],[360,376,'FULL']];
const SHEET=[300,310],OFF=252,ON=288,X=[70,560];

/* ==== the works floor ==== */
const LEAVE=170,LAND=188;
function works(f,v){let s=backdrop(v,VIEWS.WIDE,[265,755]);setZoom(v.z,v.p);
 const gone=f>=LEAVE,home=f>=LAND,from=X[0]+PLACES[2],to=X[1]+PLACES[1];
 let w=lowerRoom()+deckPlate()+machineBack(X[0],'Part A',{press:press(f,12)})+machineBack(X[1],'Part B',{press:press(f,75),empty:home?undefined:1})+shelf();
 w+=block(X[0]+PLACES[0],1)+block(X[0]+PLACES[1],2)+block(from+(to-from)*(gone?run(f,LEAVE,LAND):0),3,{moving:gone&&!home});
 s+=G(w+machineFront(X[0])+machineFront(X[1]),at(v));setZoom();return s;}
/* Labels are fixed to the screen. A leader is drawn while the camera rests or makes a slow push; its end follows the camera. */
function labels(f,v){let s='';const t=TEXT,[tx,ty]=toScreen(v,X[1]+PLACES[1]+49,730);
 if(f<t.headline.b)t.headline.t.forEach((h,i)=>{s+=T(56,330+i*126,h,132,{ls:-4});});
 const lead=l=>leaderOn(f,l.a,l.b)&&v.still?leader([[960,263],[1010,263],[1010,ty],[tx,ty]]):'';
 s+=label(f,t.empty.a,t.empty.b,t.empty.t,960,226,46,{kind:'key',a:'end'})+lead(t.empty);
 s+=label(f,t.landed.a,t.landed.b,t.landed.t,960,226,46,{a:'end'})+lead(t.landed);
 return s+label(f,t.side.a,t.side.b,t.side.t,60,232,32,{kind:'tag',w:700});}

/* ==== a summary on a drawing sheet, zoomed as one piece. Both halves: same fill, same type, same time ==== */
function summary(){let s=wallFill(-200)+wallLines(0)+sheet(226,1068)+D('M510 226V1160',S(NAVY,5))+[[60,226],[960,226],[60,1294],[960,1294]].map(p=>corner(...p)).join('');
 s+=D('M84 822H486M534 822H936',S(NAVY,6));
 [[285,'Part A',0],[735,'Part B',1]].forEach(([cx,name,i])=>{s+=G(machineBack(X[i],name)+shelf0(X[i])+block(X[i]+PLACES[1],i+1)+machineFront(X[i]),`translate(${cx-(X[i]+195)*.96} ${262-430*.96}) scale(.96)`)
  +T(cx-193,908,name+':',38,{w:700})+T(cx-193,972,'one short',62,{ls:-1})+T(cx-193,1040,'line each',62,{ls:-1});});
 const wt=30*1.25+W('THE TECH PROFESSOR',30)+18*30*.14;
 return s+D('M285 1068V1096H735V1068',S(NAVY,6,{'stroke-linejoin':'miter'}))+plate(510,1106,'both together',54,{kind:'key',a:'middle',riv:true})+wordmark(510-wt/2,1252,30)+R(-10,-6,1100,6,{fill:NAVY});}
const shelf0=x=>R(x+24,780,342,28,{fill:'#F4F0EB',...S(NAVY,5)});

/* ==== put together ==== */
let caps=[];
/* returns the length of the video in frames */
export function load(voice){caps=buildCaptions(CAPTIONS,voice.words,{min:MIN_WORD});return Math.round(voice.seconds*30);}
export function scene(f){resetClips();setZoom();setTheme(lightAt(f,OFF,ON));
 const v=viewAt(f,VIEWS,'WIDE',MOVES),g=viewAt(f,PAGES,'FULL',PAGE_MOVES),onWorks=f<SHEET[1];let s;
 if(onWorks)s=works(f,v)+labels(f,v);
 else{setZoom(g.z,g.p);s=G(summary(),at(g));setZoom();}
 if(f>SHEET[0]&&onWorks)s+=G(summary(),`translate(0 ${1326*(1-latch(f,...SHEET,1326))})`);
 line.p=onWorks?v.p:g.p;const d=defs();setZoom();
 return{pic:d+s+beam(),cap:captionAt(caps,f),grain:P.on?'L':'D'};}
