/* Page for render.mjs: init(), seek(f), memory(). Look code is in look/, this video's code is in topic/. The video is as long as voice.json says. */
import {bakeGrain} from './look/svg.js';
import {scene,load} from './topic/shots.js';
const $=id=>document.getElementById(id);
window.init=async()=>{
 await Promise.all(['700 20px Inter','800 20px Inter','700 20px Caveat'].map(f=>document.fonts.load(f)));
 for(const f of ['700 20px Inter','800 20px Inter','700 20px Caveat'])if(!document.fonts.check(f))throw new Error('Font missing: '+f);
 const r=await fetch('/voice.json');if(!r.ok)throw new Error('2b-voice/voice.json is missing');
 const frames=load(await r.json());
 await Promise.all([bakeGrain($('grainL'),'light'),bakeGrain($('grainD'),'dark')]);
 return{gpu:'SVG, no WebGL',frames};};
window.seek=f=>{const s=scene(f);$('pic').innerHTML=s.pic;$('cap').innerHTML=s.cap;$('grainL').style.display=s.grain==='L'?'block':'none';$('grainD').style.display=s.grain==='D'?'block':'none';return 0;};
window.memory=()=>({heapMB:Math.round(performance.memory.usedJSHeapSize/1048576)});
window.ready=true;
