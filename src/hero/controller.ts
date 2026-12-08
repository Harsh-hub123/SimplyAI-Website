import { labels, projection, SCENE } from './scene';
import type { Renderer } from './webgl';

export async function mountArtwork(root:HTMLElement, kind:'webgl'|'canvas'='webgl', experiment=false) {
  const canvas=root.querySelector<HTMLCanvasElement>('canvas')!;
  const annotations=root.querySelector<SVGSVGElement>('.leaders');
  const labelElements=[...root.querySelectorAll<HTMLElement>('.annotation')];
  const pause=document.querySelector<HTMLButtonElement>('[data-pause]');
  const reset=document.querySelector<HTMLButtonElement>('[data-reset]');
  const status=document.querySelector<HTMLElement>('[data-status]');
  const media=window.matchMedia('(prefers-reduced-motion: reduce)');
  const params=new URLSearchParams(location.search);
  let paused=params.has('still'), visible=true, hidden=document.hidden, disposed=false, failed=false;
  const requestedTime=Number(params.get('time'));
  let time=params.has('time')&&Number.isFinite(requestedTime)?requestedTime:SCENE.stableTime as number, last=0, frame=0, renderer:Renderer|undefined;
  let samples:{dt:number;cpu:number}[]=[];
  const abort=new AbortController();
  let width=0,height=0;
  function updateLabels() {
    if(!annotations)return;
    const p=projection(width,height);annotations.setAttribute('viewBox',`0 0 ${width} ${height}`);
    root.querySelector('.fallback')?.setAttribute('viewBox',`${-p.x/p.scale} ${-p.y/p.scale} ${width/p.scale} ${height/p.scale}`);
    const compactHeight=height<430;
    const mobilePositions=compactHeight?[[width*.48,20],[14,20],[width-68,52],[width-42,height-100],[14,302],[width-190,355]]:[[width*.48,54],[15,28],[width-70,94],[width-42,height-100],[14,380],[width-190,402]];
    const paths:string[]=[];
    labels.forEach((label,i)=>{
      const el=labelElements[i];if(!el)return;
      const narrowArtwork=width<600;
      const x=narrowArtwork?mobilePositions[i]![0]!:p.x+label.x*p.scale;
      const y=narrowArtwork?mobilePositions[i]![1]!:i===1?Math.max(12,p.y+label.y*p.scale):p.y+label.y*p.scale;
      el.style.left=`${x}px`;el.style.top=`${y}px`;
      el.style.transform=p.compact?'none':label.side==='left'?'translateX(-50%)':'none';
      const mobileAnchors=[[300,360],[486,250],[706,202],[722,325],[280,453],[610,445]];
      const anchor=p.compact?mobileAnchors[i]!:label.anchor;
      const ax=p.x+anchor[0]!*p.scale,ay=p.y+anchor[1]!*p.scale;
      const textWidth=el.getBoundingClientRect().width;
      const sx=p.compact?x+Math.min(textWidth/2,48):label.side==='left'?x:x+10;
      const sy=y+el.getBoundingClientRect().height+7;
      const bend=(sy+ay)/2;
      const control= p.compact?Math.min(34,Math.abs(ay-sy)*.35):undefined;
      paths.push(`<path d="M${sx},${sy} C${sx},${control===undefined?bend:sy+control} ${ax},${control===undefined?bend:ay-control} ${ax},${ay}"/><circle cx="${ax}" cy="${ay}" r="2"/>`);
    });
    annotations.innerHTML=paths.join('');
  }
  function updateStatus(){
    const stopped=paused||media.matches;
    if(pause){pause.disabled=failed||media.matches;pause.textContent=media.matches?'Reduced motion':paused?'Resume animation':'Pause animation';pause.setAttribute('aria-pressed',String(stopped));}
    if(status)status.textContent=failed?'Static fallback':media.matches?'Reduced motion: static':paused?'Paused':!visible||hidden?'Suspended':'Animated';
    root.dataset.state=failed?'fallback':media.matches?'reduced':paused?'paused':!visible||hidden?'suspended':'running';
  }
  function cancel(){if(frame)cancelAnimationFrame(frame);frame=0;last=0;}
  function fail(){failed=true;cancel();root.dataset.ready='false';renderer?.dispose();renderer=undefined;updateStatus();}
  function draw(){try{renderer?.render(time);}catch(error){console.error('Hero renderer failed; static composition retained.',error);fail();}}
  function tick(now:number){
    frame=0;if(disposed||failed||paused||media.matches||!visible||hidden)return;
    const dt=last?now-last:0;last=now;if(dt)time+=Math.min(dt,100)/1000;
    const start=performance.now();draw();
    if(dt){samples.push({dt,cpu:performance.now()-start});if(samples.length>3600)samples.shift();}
    if(!failed)frame=requestAnimationFrame(tick);
  }
  function sync(){cancel();updateStatus();if(renderer&&!failed&&!disposed&&!paused&&!media.matches&&visible&&!hidden)frame=requestAnimationFrame(tick);}
  function resize(){const rect=root.getBoundingClientRect();width=rect.width;height=rect.height;updateLabels();try{renderer?.resize(width,height);draw();}catch(error){console.error(error);fail();}}
  const observer=new ResizeObserver(resize);observer.observe(root);
  const intersection=new IntersectionObserver(entries=>{visible=entries[0]?.isIntersecting??false;sync();},{threshold:0});intersection.observe(root);
  document.addEventListener('visibilitychange',()=>{hidden=document.hidden;sync();},{signal:abort.signal});
  let motionPreference=media.matches;
  const onMotionPreferenceChange=()=>{motionPreference=media.matches;if(media.matches){time=SCENE.stableTime;draw();}sync();};
  media.addEventListener('change',onMotionPreferenceChange);
  // A small state check keeps the control synchronized in browser automation and
  // embedded contexts where MediaQueryList change events can be dropped.
  const motionPreferenceCheck=window.setInterval(()=>{if(media.matches!==motionPreference)onMotionPreferenceChange();},100);
  abort.signal.addEventListener('abort',()=>{media.removeEventListener('change',onMotionPreferenceChange);window.clearInterval(motionPreferenceCheck);},{once:true});
  pause?.addEventListener('click',()=>{paused=!paused;sync();},{signal:abort.signal});
  reset?.addEventListener('click',()=>{paused=true;time=SCENE.stableTime;draw();sync();},{signal:abort.signal});
  canvas.addEventListener('webglcontextlost',event=>{event.preventDefault();fail();},{signal:abort.signal});
  updateStatus();resize();
  try {
    if(params.has('fallback'))throw new Error('Requested fallback inspection');
    renderer=kind==='canvas'?(await import('./canvas-experiment')).createCanvasExperiment(canvas):(await import('./webgl')).createWebGL(canvas,experiment);
    if(disposed){renderer.dispose();return;}
    resize();if(!failed)root.dataset.ready='true';sync();
  } catch(error){if(!params.has('fallback'))console.warn('Animated renderer unavailable.',error);fail();}
  // Local harness diagnostics. No frame-by-frame DOM updates or public telemetry.
  const diagnostics={
    state:()=>({time,paused,reduced:media.matches,visible,hidden,failed,disposed,...renderer?.stats()}),
    resetMetrics:()=>{samples=[];},
    metrics:()=>{
      const sorted=samples.map(s=>s.dt).sort((a,b)=>a-b),cpu=samples.map(s=>s.cpu).sort((a,b)=>a-b);
      const mean=samples.reduce((sum,s)=>sum+s.dt,0)/Math.max(samples.length,1);
      return {frames:samples.length,fps:mean?1000/mean:0,p50FrameMs:sorted[Math.floor(sorted.length*.5)]??0,p95FrameMs:sorted[Math.floor(sorted.length*.95)]??0,p95CpuMs:cpu[Math.floor(cpu.length*.95)]??0,...renderer?.stats()};
    },
    dispose:()=>{if(disposed)return;disposed=true;cancel();abort.abort();observer.disconnect();intersection.disconnect();renderer?.dispose();renderer=undefined;root.dataset.ready='false';}
  };
  (window as unknown as {hero:typeof diagnostics}).hero=diagnostics;
  window.addEventListener('pagehide',event=>{if(event.persisted){hidden=true;sync();}else diagnostics.dispose();},{signal:abort.signal});
  window.addEventListener('pageshow',()=>{hidden=document.hidden;sync();},{signal:abort.signal});
  if(import.meta.hot)import.meta.hot.dispose(()=>diagnostics.dispose());
  return diagnostics;
}
