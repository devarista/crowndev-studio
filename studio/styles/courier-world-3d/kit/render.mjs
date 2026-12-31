// Deterministic renderer (Node built-ins only): local server + headless Chrome over DevTools + FFmpeg pipe.
// node render.mjs                              -> ../animation.mp4
// node render.mjs --stills 0,135,276 --out DIR -> PNG stills (also prints hashes)
// node render.mjs --from 620 --to 700 --video X.mp4
// node render.mjs --shard 2/8 --video X.mp4    -> silent part 2 of 8 (studio/cloud-runner.mjs joins the parts)
// add --draft to a video                     -> half size, every second frame, scaled back to 1080x1920 at 30 fps
// node render.mjs --page FILE.html --out X.png -> picture of a whole plain page, such as style frames
import http from 'node:http';import fs from 'node:fs';import path from 'node:path';import os from 'node:os';
import {spawn} from 'node:child_process';import {createHash} from 'node:crypto';
import {fileURLToPath} from 'node:url';

const HERE=path.dirname(fileURLToPath(import.meta.url));
const arg=(n,d)=>{const i=process.argv.indexOf('--'+n);return i<0?d:process.argv[i+1];};
const page=arg('page'),shard=arg('shard')?.split('/').map(Number);
const SRC=page?path.dirname(path.resolve(page)):HERE;
const VOICE=path.join(HERE,'../../2b-voice');
const draft=process.argv.includes('--draft'),STEP=draft?2:1;
const FPS=30,LINUX=process.platform==='linux';
const stills=arg('stills')?.split(',').map(Number);
const video=path.resolve(arg('video',path.join(SRC,'../animation.mp4')));
const CHROME=process.env.CHROME||(LINUX?'google-chrome':'C:/Program Files/Google/Chrome/Application/chrome.exe');
const MIME={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json'};

// Runs inside a --page picture: text a viewer would see as broken. Boxes and lines drawn behind text are not checked.
function layoutReport(){
 const runs=[],found=new Set();
 const say=(kind,y,...texts)=>found.add('LAYOUT '+kind+' at y='+Math.round(y)+': '+texts.map(s=>JSON.stringify(s.slice(0,40))).join(' / '));
 const walker=document.createTreeWalker(document.documentElement,NodeFilter.SHOW_TEXT);
 for(let n;(n=walker.nextNode());){
  const el=n.parentElement,text=n.textContent.replace(/\s+/g,' ').trim();
  if(!text||!el||el.closest('script,style,title,defs,template,noscript'))continue;
  if(!el.checkVisibility({checkOpacity:true,checkVisibilityCSS:true}))continue;
  const clips=[];
  for(let a=el;a&&a!==document.body&&a!==document.documentElement;a=a.parentElement)
   if(/hidden|clip/.test(getComputedStyle(a).overflow))clips.push(a.getBoundingClientRect());
  const range=document.createRange();range.selectNodeContents(n);
  for(const r of range.getClientRects()){
   if(r.width<2||r.height<2)continue;
   const d=r.height*.2,box={l:r.left,r:r.right,t:r.top+d,b:r.bottom-d},seen={...box}; // the line box is taller than the letters
   for(const c of clips){seen.l=Math.max(seen.l,c.left);seen.r=Math.min(seen.r,c.right);seen.t=Math.max(seen.t,c.top);seen.b=Math.min(seen.b,c.bottom);}
   if(seen.r<=seen.l||seen.b<=seen.t)continue; // not visible at all
   if(seen.l>box.l+2||seen.r<box.r-2||seen.t>box.t+2||seen.b<box.b-2)say('cut off',box.t,text);
   else if(box.l<-2||box.r>1082)say('off the page',box.t,text);
   runs.push({el,text,...seen});
  }
 }
 runs.sort((a,b)=>a.t-b.t);
 for(let i=0;i<runs.length;i++)for(let j=i+1;j<runs.length&&runs[j].t<runs[i].b-4;j++){
  const a=runs[i],b=runs[j];
  if(a.el!==b.el&&a.text!==b.text&&Math.min(a.r,b.r)-Math.max(a.l,b.l)>4&&Math.min(a.b,b.b)-b.t>4)say('overlap',b.t,a.text,b.text); // same text twice is a shadow
 }
 if(!runs.length)return['LAYOUT not checked: the page has no text elements (text drawn in a canvas or an image cannot be read).'];
 const all=[...found];
 if(!all.length)return['LAYOUT no problems found in '+runs.length+' pieces of text. Boxes and lines drawn behind text are not checked.'];
 return all.length>40?[...all.slice(0,40),'LAYOUT and '+(all.length-40)+' more']:all;
}

const server=http.createServer((q,r)=>{
 const p=decodeURIComponent(new URL(q.url,'http://x').pathname);
 const file=p==='/voice.json'?path.join(VOICE,'voice.json'):path.join(SRC,p==='/'?(page?path.basename(page):'index.html'):p);
 if(p!=='/voice.json'&&!path.resolve(file).startsWith(SRC)){r.writeHead(403).end();return;}
 fs.readFile(file,(e,b)=>{if(e){r.writeHead(404).end();return;}r.writeHead(200,{'content-type':MIME[path.extname(file)]||'application/octet-stream'}).end(b);});
});
await new Promise(ok=>server.listen(0,'127.0.0.1',ok));

const profile=fs.mkdtempSync(path.join(os.tmpdir(),'animation-chrome-'));
const chrome=spawn(CHROME,['--headless=new','--remote-debugging-port=0','--user-data-dir='+profile,...(LINUX?['--use-angle=swiftshader','--enable-unsafe-swiftshader','--no-sandbox']:['--use-angle=d3d11']),'--ignore-gpu-blocklist',
 '--force-device-scale-factor=1','--hide-scrollbars','--disable-background-networking','--enable-precise-memory-info','about:blank'],{stdio:'ignore'});
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
let ws,send;const errors=[];
try{
 const portFile=path.join(profile,'DevToolsActivePort');
 for(let i=0;i<200&&!fs.existsSync(portFile);i++)await sleep(100);
 await sleep(200);
 const port=fs.readFileSync(portFile,'utf8').split('\n')[0];
 const tabs=await (await fetch(`http://127.0.0.1:${port}/json/list`)).json();
 ws=new WebSocket(tabs.find(t=>t.type==='page').webSocketDebuggerUrl);
 await new Promise((ok,no)=>{ws.onopen=ok;ws.onerror=no;});
 let id=0;const wait=new Map();
 ws.onmessage=m=>{const d=JSON.parse(m.data);
  if(d.id){const w=wait.get(d.id);wait.delete(d.id);d.error?w.no(new Error(d.error.message)):w.ok(d.result);}
  else if(d.method==='Runtime.exceptionThrown')errors.push(d.params.exceptionDetails.exception?.description||d.params.exceptionDetails.text);
  else if(d.method==='Runtime.consoleAPICalled'&&/error|warn/.test(d.params.type))errors.push(d.params.args.map(a=>a.value??a.description).join(' ').slice(0,300));};
 send=(method,params={})=>new Promise((ok,no)=>{const i=++id;wait.set(i,{ok,no});ws.send(JSON.stringify({id:i,method,params}));});
 const evaluate=async expression=>{const r=await send('Runtime.evaluate',{expression,awaitPromise:true,returnByValue:true});
  if(r.exceptionDetails)throw new Error(r.exceptionDetails.exception?.description||r.exceptionDetails.text);return r.result.value;};
 await send('Runtime.enable');await send('Page.enable');
 await send('Emulation.setDeviceMetricsOverride',{width:1080,height:1920,deviceScaleFactor:draft?.5:1,mobile:false});
 await send('Page.navigate',{url:`http://127.0.0.1:${server.address().port}/`});
 if(page){
  for(let i=0;i<300&&await evaluate('document.readyState')!=='complete';i++)await sleep(100);
  await evaluate('document.fonts.ready.then(()=>true)');await sleep(1500);
  const height=await evaluate('Math.max(document.documentElement.scrollHeight,document.body.scrollHeight)');
  const out=path.resolve(arg('out','page.png'));
  fs.writeFileSync(out,Buffer.from((await send('Page.captureScreenshot',{format:'png',captureBeyondViewport:true,clip:{x:0,y:0,width:1080,height:Math.min(height,16000),scale:1}})).data,'base64'));
  console.log('page '+out,'1080x'+height);
  for(const line of await evaluate(`(${layoutReport})()`).catch(e=>['LAYOUT not checked: '+e.message]))console.log(line);
 }else{
 for(let i=0;i<300;i++){if(await evaluate('window.ready===true').catch(()=>false))break;await sleep(100);if(errors.length)throw new Error(errors.join('\n'));}
 const info=await evaluate('window.init()');console.log('GPU:',info.gpu);
 const FRAMES=info.frames,cut=i=>Math.floor(i*FRAMES/shard[1]);
 const from=shard?cut(shard[0]-1):Number(arg('from',0)),to=shard?cut(shard[0])-1:Number(arg('to',FRAMES-1));
 if(to<from)throw new Error(`Nothing to render: frames ${from} to ${to} of ${FRAMES}`);
 const shot=async f=>{const err=await evaluate(`window.seek(${f})`);if(err)errors.push('GL error '+err+' at f'+f);
  return Buffer.from((await send('Page.captureScreenshot',{format:'png',optimizeForSpeed:true})).data,'base64');};

 if(stills){
  const out=path.resolve(arg('out','stills'));fs.mkdirSync(out,{recursive:true});
  for(const f of stills){const png=await shot(f);fs.writeFileSync(path.join(out,`f${String(f).padStart(4,'0')}.png`),png);
   console.log('f'+f,createHash('sha256').update(png).digest('hex').slice(0,16));}
  console.log('memory',JSON.stringify(await evaluate('window.memory()')));
 }else{
  const full=from===0&&to===FRAMES-1,dur=(to-from+1)/FPS;
  const ff=spawn('ffmpeg',['-y','-v','error','-f','image2pipe','-framerate',String(FPS/STEP),'-c:v','png','-i','-',
   ...(shard?[]:['-ss',String(from/FPS),'-i',path.join(VOICE,'voice.wav')]),
   '-vf',(draft?'fps=30,scale=1080:1920:':'scale=')+'out_color_matrix=bt709:out_range=tv,format=yuv420p,setparams=colorspace=bt709:color_primaries=bt709:color_trc=bt709',...(shard?[]:['-af','apad']),'-t',dur.toFixed(4),'-frames:v',String(to-from+1),
   '-c:v','libx264','-crf',draft?'23':'18','-preset',draft?'veryfast':'medium','-threads','4','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-color_range','tv',
   '-c:a','aac','-b:a','192k','-ar','48000','-movflags','+faststart',video],{stdio:['pipe','inherit','inherit']});
  const done=new Promise((ok,no)=>ff.on('close',c=>c?no(new Error('ffmpeg exit '+c)):ok()));
  const t0=Date.now();let first;
  for(let f=from;f<=to;f+=STEP){const png=await shot(f);
   if(!ff.stdin.write(png))await new Promise(r=>ff.stdin.once('drain',r));
   if(f===from)first=await evaluate('window.memory()');
   if((f-from)%200===0)console.log('f'+f,((Date.now()-t0)/1000).toFixed(0)+'s',JSON.stringify(await evaluate('window.memory()')));}
  ff.stdin.end();await done;
  console.log('memory first',JSON.stringify(first),'last',JSON.stringify(await evaluate('window.memory()')));
  if(arg('report'))fs.writeFileSync(arg('report'),JSON.stringify({frames:FRAMES,from,to,seconds:Math.round((Date.now()-t0)/1000)}));
  console.log((full?'full render ':'range ')+video,((Date.now()-t0)/1000).toFixed(0)+'s');
 }
 }
 if(errors.length){console.log('PAGE ERRORS:\n'+[...new Set(errors)].slice(0,20).join('\n'));process.exitCode=1;}
}finally{
 if(send)await send('Browser.close').catch(()=>{});
 ws?.close();server.close();await sleep(800);
 if(chrome.exitCode===null)chrome.kill();
 try{fs.rmSync(profile,{recursive:true,force:true,maxRetries:5,retryDelay:300});}catch{}
}
