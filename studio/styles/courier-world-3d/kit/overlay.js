/* Screen-space text (SVG string per frame): headline, tag, wordmark and captions. Text is never zoomed. */
import {prog,easeOut,easeIn,litWord} from './timeline.js';
const INK='#E8F6FA',AMBER='#FBBF24',BG='#0A0F1C';
const esc=s=>s.replace(/&/g,'&amp;').replace(/</g,'&lt;');
export const t=(x,y,str,size,weight=800,fill=INK)=>`<text x="${x}" y="${y}" font-size="${size}" font-weight="${weight}" fill="${fill}" text-anchor="middle" font-family="Inter">${str}</text>`;
/* fade and rise in, fade out before `to` */
export const item=(f,from,to,body)=>{if(f<from||f>=to)return '';
 const a=easeOut(prog(f,from,from+8)),op=a*(1-easeIn(prog(f,to-8,to)));
 return op<=0?'':`<g opacity="${op.toFixed(3)}" transform="translate(0,${((1-a)*18).toFixed(2)})">${body}</g>`;};
export const head=(str,size=72,y=370)=>t(540,y,esc(str),size);
export const tag=(x,y,w,text,size=32)=>`<rect x="${x-w/2}" y="${y-25}" width="${w}" height="50" rx="14" fill="${BG}" fill-opacity=".92" stroke="#4f7aa6" stroke-width="2"/>`+t(x,y+11,esc(text),size,700);
export const wordmark=(name,y=1408)=>`<text x="540" y="${y}" font-size="36" font-weight="800" fill="${INK}" text-anchor="middle" font-family="Inter" letter-spacing="6"><tspan fill="${AMBER}">\u25a0 </tspan>${esc(name)}</text>`;
const meas=document.createElement('canvas').getContext('2d');
export function captions(chunks,f){
 const c=chunks.find(c=>f>=c.from&&f<c.to);if(!c)return '';
 meas.font='700 50px Inter';
 const lines=[[]];c.words.forEach((w,i)=>{const line=lines.at(-1);if(line.length&&meas.measureText([...line,i].map(j=>c.words[j].t).join(' ')).width>800)lines.push([i]);else line.push(i);});
 const lit=litWord(c,f),span=i=>i===lit?`<tspan fill="${AMBER}">${esc(c.words[i].t)}</tspan>`:esc(c.words[i].t);
 return `<rect x="120" y="1312" width="840" height="${26+lines.length*62}" rx="22" fill="${BG}" opacity=".85"/>`+lines.map((l,n)=>t(540,1370+n*62,l.map(span).join(' '),50,700)).join('');
}
