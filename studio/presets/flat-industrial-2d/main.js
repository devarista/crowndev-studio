/* V2 page for render.mjs: init(), seek(f), memory(). Look code is in look/, the templates in topic/scenes.js, this video in topic/story.js. */
import {bakeGrain} from './look/svg.js';
import {scene,load} from './topic/scenes.js';
import story from './topic/story.js';
const $=id=>document.getElementById(id);
window.init=async()=>{
 /* the kit keeps the picture on its own layer; headless Chrome then left old pieces of it in captured frames */
 $('pic').style.willChange='auto';
 const fonts=['700 20px Inter','800 20px Inter','700 20px Caveat'];
 await Promise.all(fonts.map(f=>document.fonts.load(f)));
 for(const f of fonts)if(!document.fonts.check(f))throw new Error('Font missing: '+f);
 const r=await fetch('/voice.json');if(!r.ok)throw new Error('2b-voice/voice.json is missing');
 const frames=load(story,await r.json());
 await Promise.all([bakeGrain($('grainL'),'light'),bakeGrain($('grainD'),'dark')]);
 return{gpu:'SVG, no WebGL',frames};};
window.seek=f=>{const s=scene(f);$('pic').innerHTML=s.pic;$('cap').innerHTML=s.cap;$('grainL').style.display=s.grain==='L'?'block':'none';$('grainD').style.display=s.grain==='D'?'block':'none';return 0;};
window.memory=()=>({heapMB:Math.round(performance.memory.usedJSHeapSize/1048576)});
window.ready=true;
