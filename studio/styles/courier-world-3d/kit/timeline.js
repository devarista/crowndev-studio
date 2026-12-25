/* Timing helpers: easing and captions built from any voice.json. Frame = 1/30 s. */
export const FPS=30;
export const clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v));
export const prog=(f,a,b)=>clamp((f-a)/(b-a));
export const easeOut=u=>1-Math.pow(1-u,3);
export const easeIn=u=>u*u*u;
export const easeIO=u=>u<.5?4*u*u*u:1-Math.pow(-2*u+2,3)/2;
export const lerp=(a,b,u)=>a+(b-a)*u;
export const out=(f,a,b)=>easeOut(prog(f,a,b));
export const io=(f,a,b)=>easeIO(prog(f,a,b));
export const inn=(f,a,b)=>easeIn(prog(f,a,b));
/* video length: last spoken word plus an end hold */
export const framesFor=(voice,hold=1.2)=>Math.ceil((voice.words.at(-1).end+hold)*FPS);
/* up to max words per caption, breaking early at sentence ends and commas */
export function buildCaptions(voice,max=5){
 const chunks=[];let cur=[];
 voice.words.forEach((w,i)=>{cur.push({t:w.word,at:Math.round(w.start*FPS)});
  if(cur.length>=max||/[.?!]$/.test(w.word)||(cur.length>=3&&/[,;:]$/.test(w.word))||i===voice.words.length-1){chunks.push({words:cur});cur=[];}});
 chunks.forEach((c,i)=>{c.from=c.words[0].at;c.to=chunks[i+1]?chunks[i+1].words[0].at:Infinity;});
 if(chunks.length)chunks[0].from=0;
 return chunks;
}
export function litWord(chunk,f){let k=-1;chunk.words.forEach((w,i)=>{if(f>=w.at)k=i;});return k;}
