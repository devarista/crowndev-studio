/* LOOK flat-industrial-2d: palette, light and dark tables, and the light change.
   Surfaces mix in hard steps; ink (lines, text, grain) switches once; the lamps are a separate flag. */
export const NAVY='#1A1D46',SLATE='#3B3B5E',ROSE='#D5B0B0',CREAM='#F4F0EB';
export const THEME={
 light:{line:NAVY,ink:NAVY,wall:CREAM,cone:'#FDFBF8',seam:'rgba(26,29,70,.13)',ghost:'rgba(26,29,70,.17)',ghostFill:'#EAE2DC',
  low:'#EADBD8',lowInk:'rgba(26,29,70,.16)',paper:'#FBF9F6',deck:'#F4F0EB',plate:'#FBF9F6',shadow:'rgba(26,29,70,.17)',
  body:SLATE,bodyHi:'#50507A',bodyLo:'#2A2B52',dark:NAVY,inset:CREAM,surface:'#FFFDFA',metal:'#D9CFCB',grain:[.16,.15,.30,.085]},
 dark:{line:CREAM,ink:CREAM,wall:NAVY,cone:NAVY,seam:'rgba(244,240,235,.08)',ghost:'rgba(244,240,235,.10)',ghostFill:'#1E214C',
  low:'#141738',lowInk:'rgba(244,240,235,.09)',paper:'#24274F',deck:'#24274F',plate:'#1A1D46',shadow:'rgba(8,9,28,.55)',
  body:'#262952',bodyHi:'#2D305B',bodyLo:'#1E214B',dark:'#11132F',inset:'rgba(244,240,235,.62)',surface:'#14163A',metal:'#2D305B',grain:[.96,.94,.92,.07]}};
const INK=['line','ink','seam','ghost','lowInk','inset'];
const SURFACE=['wall','cone','ghostFill','low','paper','deck','plate','shadow','body','bodyHi','bodyLo','dark','surface','metal'];

const parse=c=>{if(c[0]==='#'){const h=c.length===4?[...c.slice(1)].map(x=>x+x).join(''):c.slice(1);return[0,2,4].map(i=>parseInt(h.slice(i,i+2),16)).concat(1);}
 return c.match(/[\d.]+/g).map(Number);};
export function mix(a,b,t){if(t<=0)return a;if(t>=1)return b;const p=parse(a),q=parse(b),v=p.map((x,i)=>x+(q[i]-x)*t);
 return `rgba(${v.slice(0,3).map(Math.round).join(',')},${+v[3].toFixed(3)})`;}

/* P is the table every part reads. P.on = the ink is the light theme's ink. P.pow = the lamps are lit. P.t = 0 light, 1 dark. */
export const P={};
export function setTheme({t=0,ink=t<.5,pow=true}={}){
 P.t=t;P.on=ink;P.pow=pow;
 for(const k of INK)P[k]=(ink?THEME.light:THEME.dark)[k];
 for(const k of SURFACE)P[k]=mix(THEME.light[k],THEME.dark[k],t);}
export const M=(light,dark)=>mix(light,dark,P.t);   // a surface colour
export const I=(light,dark)=>P.on?light:dark;       // an ink colour
setTheme();
/* The light change as a state: lamps on one frame, surfaces in three steps over 6 frames, ink once. Give the result to setTheme(). */
export function lightAt(f,off,on=Infinity){
 const t=f<off?0:f<off+2?1/3:f<off+4?2/3:f<on?1:f<on+2?2/3:f<on+4?1/3:0;
 return{t,pow:f<off||f>=on,ink:f<off+2||f>=on+2};}
