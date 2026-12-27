/* LOOK flat-industrial-2d: caption beam, fixed to the screen, and the caption itself. */
import {P,M,NAVY,ROSE} from './theme.js';
import {R,D,S,SS,T,W,hatch,rivet} from './svg.js';
export function beam(){let s=R(0,1500,1080,420,{fill:P.low})+hatch(0,1500,1080,34,{id:'hs'});
 for(let i=-1;i<6;i++)s+=D(`M${i*230-20} 1534L${i*230+210} 1764M${i*230+210} 1534L${i*230-20} 1764`,SS(P.lowInk,12));
 for(let i=0;i<6;i++)s+=R(i*230-34,1534,28,230,{fill:P.low,...S(P.lowInk,4)});
 s+=R(-10,1764,1100,26,{fill:P.low,...S(P.lowInk,4)})+hatch(0,1790,1080,130,{id:'hw',op:.45});
 s+=R(-10,1312,1100,22,{fill:P.shadow})+R(-10,1326,1100,174,{fill:M('#FBF9F6','#1F224D'),...S(P.line,5)})
 +D('M0 1342H1080M0 1484H1080',S(P.line,2.5));
 for(const x of [28,1052])for(const y of [1366,1413,1460])s+=rivet(x,y,7);return s;}
/* 1 or 2 lines, active word in the rose block; active = -1 for none */
export function caption(lines,active,size=lines.length>1?54:60){let s='',n=0;const sp=W(' ',size)*1.7,lh=size*1.2,y0=1413-(lines.length-1)*lh/2+size*.36;
 lines.forEach((ln,i)=>{const ws=ln.split(' '),tot=ws.reduce((a,w)=>a+W(w,size),0)+sp*(ws.length-1);let x=510-tot/2;const y=y0+i*lh;
  for(const w of ws){const wd=W(w,size);if(n++===active)s+=R(x-10,y-size*.85,wd+20,size*1.1,{rx:3,fill:ROSE,...S(NAVY,3.5)});
   s+=T(x,y,w,size,{c:n-1===active?NAVY:P.ink});x+=wd+sp;}});return s;}
/* Optional shortest time for the rose block on a word, min frames. The next word waits for it, but never more than `late` frames
   after its own start, and never into the last `min` frames before the phrase leaves. min = 0: exactly the voice timing. */
export function holdWords(starts,out,min=4,late=3){const s=[...starts];
 if(min)for(let i=1;i<s.length;i++)s[i]=Math.max(s[i],Math.min(s[i-1]+min,s[i]+late,out-min));
 return s;}
/* Phrases [in, out, [lines]] take their words, in order, from voice.json. The block jumps on each word's start frame, or as holdWords says. */
export function buildCaptions(phrases,words,{fps=30,min=4,late=3}={}){let i=0;const clean=t=>t.replace(/[\u2019']/g,"'");
 const list=phrases.map(([a,b,lines])=>{const starts=lines.join(' ').split(' ').map(w=>{const v=words[i++];
   if(!v||clean(v.word)!==clean(w))throw new Error(`Caption word ${i} is "${w}" but the voice says "${v?.word}"`);return Math.round(v.start*fps);});return{a,b,lines,starts:holdWords(starts,b,min,late)};});
 if(i!==words.length)throw new Error(`Captions use ${i} of ${words.length} words`);return list;}
export function captionAt(list,f){const c=list.find(c=>f>=c.a&&f<c.b);if(!c)return'';
 let n=-1;c.starts.forEach((s,i)=>{if(f>=s)n=i;});return caption(c.lines,n);}
