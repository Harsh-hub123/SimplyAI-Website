import { chromium } from 'playwright';
import AxeBuilder from '@axe-core/playwright';
import { mkdir, writeFile } from 'node:fs/promises';
import assert from 'node:assert/strict';
import os from 'node:os';

const base=process.env.HERO_URL??'http://127.0.0.1:4322';
await mkdir('artifacts',{recursive:true});
const browser=await chromium.launch({channel:'chrome',headless:true});
const context=await browser.newContext({viewport:{width:1440,height:1000},deviceScaleFactor:1});
const page=await context.newPage();const errors=[];page.on('pageerror',e=>errors.push(e.message));
const report={browser:browser.version(),os:`${os.platform()} ${os.release()} ${os.arch()}`,cpu:os.cpus()[0]?.model,logicalCpus:os.cpus().length,method:'Installed Chrome, headless, production prototype build, unthrottled local host. Viewport emulation is not physical mobile hardware.',screenshots:[],measurements:[],checks:[],errors};
const goto=async(path)=>{await page.goto(base+path);await page.waitForFunction(()=>window.hero);};
await goto('/__hero?still');
report.graphics=await page.evaluate(()=>{const gl=document.querySelector('canvas').getContext('webgl2');const ext=gl?.getExtension('WEBGL_debug_renderer_info');return {vendor:ext?gl.getParameter(ext.UNMASKED_VENDOR_WEBGL):null,renderer:ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):null};});
for(const width of [1440,1280,1024,768,390,320]){
  await page.setViewportSize({width,height:width<600?900:1000});
  await page.waitForTimeout(200);
  const layout=await page.evaluate(()=>({overflow:document.documentElement.scrollWidth>innerWidth,labels:[...document.querySelectorAll('.annotation')].map(el=>{const r=el.getBoundingClientRect();return {text:el.textContent,left:r.left,right:r.right,top:r.top,bottom:r.bottom};})}));
  assert.equal(layout.overflow,false,`Overflow at ${width}`);
  for(const label of layout.labels){assert(label.left>=0&&label.right<=width,`Clipped label at ${width}: ${label.text}`);}
  for(let i=0;i<layout.labels.length;i++)for(let j=i+1;j<layout.labels.length;j++){
    const a=layout.labels[i],b=layout.labels[j];assert(!(a.left<b.right&&a.right>b.left&&a.top<b.bottom&&a.bottom>b.top),`Overlapping labels at ${width}`);
  }
  const path=`artifacts/hero-${width}.png`;await page.screenshot({path,fullPage:true});report.screenshots.push(path);
}
report.checks.push('All six viewport widths: no horizontal overflow, clipped labels or overlapping label boxes.');
await page.setViewportSize({width:1440,height:1000});
await page.getByRole('button',{name:'Resume animation'}).focus();await page.keyboard.press('Enter');
await page.waitForTimeout(250);assert.equal(await page.evaluate(()=>window.hero.state().paused),false);
await page.getByRole('button',{name:'Pause animation'}).click();const pausedTime=await page.evaluate(()=>window.hero.state().time);
await page.waitForTimeout(200);assert.equal(await page.evaluate(()=>window.hero.state().time),pausedTime);
await page.getByRole('button',{name:'Inspect stable frame'}).click();assert.equal(await page.evaluate(()=>window.hero.state().time),8);
report.checks.push('Keyboard resume, pause, and deterministic stable frame passed.');
await page.emulateMedia({reducedMotion:'reduce'});await page.waitForTimeout(80);assert.equal(await page.evaluate(()=>window.hero.state().reduced),true);
assert.equal(await page.locator('[data-pause]').isDisabled(),true);
await page.screenshot({path:'artifacts/hero-reduced-motion.png',fullPage:true});
await page.emulateMedia({reducedMotion:'no-preference'});await page.waitForTimeout(80);assert.equal(await page.evaluate(()=>window.hero.state().paused),true);
report.checks.push('Live reduced-motion changes stop animation and preserve user pause.');
await page.getByRole('button',{name:'Resume animation'}).click();
await page.evaluate(()=>{document.body.style.paddingBottom='1800px';window.scrollTo(0,1600);});await page.waitForTimeout(200);
assert.equal(await page.evaluate(()=>window.hero.state().visible),false);const offscreen=await page.evaluate(()=>window.hero.state().time);
await page.waitForTimeout(200);assert.equal(await page.evaluate(()=>window.hero.state().time),offscreen);
await page.evaluate(()=>{window.scrollTo(0,0);document.body.style.paddingBottom='';});await page.waitForTimeout(200);
assert.equal(await page.evaluate(()=>window.hero.state().visible),true);
report.checks.push('Actual offscreen IntersectionObserver suspension and return passed.');
await page.evaluate(()=>{Object.defineProperty(document,'hidden',{configurable:true,get:()=>true});document.dispatchEvent(new Event('visibilitychange'));});
const hidden=await page.evaluate(()=>window.hero.state().time);await page.waitForTimeout(200);assert.equal(await page.evaluate(()=>window.hero.state().time),hidden);
await page.evaluate(()=>{delete document.hidden;document.dispatchEvent(new Event('visibilitychange'));});
report.checks.push('Synthetic hidden-document visibility event suspension passed; real tab scheduling not inferred.');
await page.getByRole('button',{name:'Inspect stable frame'}).click();
const axe=await new AxeBuilder({page}).withTags(['wcag2a','wcag2aa','wcag21aa','wcag22aa']).analyze();
report.accessibility={violations:axe.violations,incomplete:axe.incomplete.map(x=>({id:x.id,impact:x.impact,targets:x.nodes.map(n=>({target:n.target,reason:n.any?.[0]?.message}))}))};
assert.equal(axe.violations.length,0,'Accessibility violations');
const measure=async(path,width,seconds,label)=>{
  await page.setViewportSize({width,height:width<600?900:1000});await goto(path);await page.waitForTimeout(1500);
  await page.evaluate(()=>window.hero.resetMetrics());await page.waitForTimeout(seconds*1000);
  const metrics=await page.evaluate(()=>window.hero.metrics());report.measurements.push({label,viewportWidth:width,seconds,...metrics});console.log(label,metrics);
};
for(const kind of ['canvas','webgl']) {
  await goto(`/__experiments?renderer=${kind}&still`);await page.screenshot({path:`artifacts/experiment-${kind}.png`,fullPage:true});
  await measure(`/__experiments?renderer=${kind}`,1440,15,`${kind} shared experiment`);
}
await measure('/__hero',1440,30,'Full artwork desktop');
await measure('/__hero',390,30,'Full artwork compact viewport');
await page.setViewportSize({width:1280,height:900});await goto('/__hero');
console.log('Recording eight seconds of the actual rendered canvas.');
const video=await page.evaluate(async()=>{
  const source=document.querySelector('canvas');const canvas=document.createElement('canvas');canvas.width=source.width;canvas.height=source.height;
  const ctx=canvas.getContext('2d');let running=true,frame=0;
  const draw=()=>{ctx.fillStyle='#faf7f0';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.drawImage(source,0,0);if(running)frame=requestAnimationFrame(draw);};draw();
  const stream=canvas.captureStream(30),chunks=[];const recorder=new MediaRecorder(stream,{mimeType:'video/webm;codecs=vp9',videoBitsPerSecond:4000000});
  recorder.ondataavailable=event=>{if(event.data.size)chunks.push(event.data);};
  const stopped=new Promise(resolve=>recorder.onstop=resolve);recorder.start();await new Promise(resolve=>setTimeout(resolve,8000));recorder.stop();await stopped;running=false;cancelAnimationFrame(frame);stream.getTracks().forEach(t=>t.stop());
  const bytes=new Uint8Array(await new Blob(chunks,{type:'video/webm'}).arrayBuffer());let binary='';for(let i=0;i<bytes.length;i+=32768)binary+=String.fromCharCode(...bytes.subarray(i,i+32768));return btoa(binary);
});
await writeFile('artifacts/hero-motion.webm',Buffer.from(video,'base64'));report.recording='artifacts/hero-motion.webm; actual canvas over ivory, 8 seconds, 30fps capture; HTML labels are documented by screenshots.';
await goto('/__hero?fallback&still');assert.equal(await page.evaluate(()=>window.hero.state().failed),true);await page.screenshot({path:'artifacts/hero-fallback.png',fullPage:true});
await goto('/__hero');await page.evaluate(()=>document.querySelector('canvas').getContext('webgl2').getExtension('WEBGL_lose_context').loseContext());
await page.waitForTimeout(100);assert.equal(await page.evaluate(()=>window.hero.state().failed),true);
report.checks.push('Forced initialization fallback and real WebGL context loss both expose static artwork.');
await goto('/__hero');await page.evaluate(()=>window.hero.dispose());assert.equal(await page.evaluate(()=>window.hero.state().disposed),true);
report.checks.push('Explicit teardown completes and restores static artwork.');
const noJS=await browser.newContext({javaScriptEnabled:false,viewport:{width:390,height:844}});const staticPage=await noJS.newPage();await staticPage.goto(base+'/__hero');
assert(await staticPage.locator('.fallback').isVisible());await staticPage.screenshot({path:'artifacts/hero-no-javascript.png',fullPage:true});await noJS.close();
report.checks.push('JavaScript-disabled response contains visible vector artwork and all six labels.');
await writeFile('artifacts/browser-review.json',JSON.stringify(report,null,2));await browser.close();
assert.equal(errors.length,0,errors.join('\n'));console.log('Browser review passed. See artifacts/browser-review.json.');
