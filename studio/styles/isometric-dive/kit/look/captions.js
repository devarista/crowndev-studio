/* Captions from voice.json, in the same colours. No voice file: no captions. */
const esc=s=>s.replace(/&/g,'&amp;').replace(/</g,'&lt;'),m=document.createElement('canvas').getContext('2d');
let chunks;
export function captions(voice,f){
 if(!chunks){chunks=[];let c=[];voice.words.forEach((w,i)=>{c.push({t:w.word,at:Math.round(w.start*30)});if(c.length>=4||/[.?!,]$/.test(w.word)||i===voice.words.length-1){chunks.push(c);c=[];}});}
 let k=chunks.findIndex((c,i)=>f<(chunks[i+1]?.[0].at??Infinity)),c=chunks[k];if(!c||(k===0&&f<c[0].at-3))return '';
 m.font='800 58px Inter';const sp=16,ws=c.map(w=>m.measureText(w.t).width),tot=ws.reduce((a,b)=>a+b)+sp*(c.length-1),fit=Math.min(1,820/tot);let x=-tot/2,s='';
 const lit=c.reduce((a,w,i)=>f>=w.at?i:a,-1);
 c.forEach((w,i)=>{if(i===lit)s+=`<rect x="${x-9}" y="-52" width="${ws[i]+18}" height="70" rx="6" fill="#D5B0B0" stroke="#1A1D46" stroke-width="3"/>`;s+=`<text x="${x}" y="0" font-family="Inter" font-weight="800" font-size="58" fill="#1A1D46">${esc(w.t)}</text>`;x+=ws[i]+sp;});
 return `<g transform="translate(510,1420) scale(${fit})"><rect x="${-tot/2-36}" y="-72" width="${tot+72}" height="110" rx="10" fill="#FBF9F6" stroke="#1A1D46" stroke-width="5"/>${s}</g>`;}
