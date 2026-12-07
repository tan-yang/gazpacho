/**
 * Contrast harness: every visible text node on both pages, in light and dark mode, must
 * meet WCAG AA (4.5:1, or 3:1 for large text). The badge colours are checked separately in
 * the unit tests; this covers the pages themselves.
 */

import { spawn } from 'node:child_process';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { request } from 'node:http';
import path from 'node:path';
const EXT=process.argv[2]; const PORT=Number(process.env.CDP_PORT ?? 9348);
const sleep=(ms)=>new Promise(r=>setTimeout(r,ms));
function httpGet(p){return new Promise((res,rej)=>{const r=request({host:'127.0.0.1',port:PORT,path:p},(x)=>{let b='';x.on('data',d=>b+=d);x.on('end',()=>res(JSON.parse(b)))});r.on('error',rej);r.end();});}
class Cdp{constructor(ws){this.ws=ws;this.id=0;this.p=new Map();ws.addEventListener('message',ev=>{const m=JSON.parse(ev.data);if(m.id&&this.p.has(m.id)){const{resolve,reject}=this.p.get(m.id);this.p.delete(m.id);m.error?reject(new Error(JSON.stringify(m.error))):resolve(m.result);}});}send(method,params={},sessionId){const id=++this.id;const pl={id,method,params};if(sessionId)pl.sessionId=sessionId;return new Promise((res,rej)=>{this.p.set(id,{resolve:res,reject:rej});this.ws.send(JSON.stringify(pl));setTimeout(()=>rej(new Error('to')),30000);});}}
const profile=await mkdtemp(path.join(tmpdir(),'gz-contrast-'));
const child=spawn('/usr/bin/chromium-browser',['--headless=new',`--user-data-dir=${profile}`,`--remote-debugging-port=${PORT}`,`--disable-extensions-except=${EXT}`,`--load-extension=${EXT}`,'--no-first-run','--no-sandbox','--disable-gpu','about:blank'],{stdio:'ignore'});
let cdp;
for(let i=0;i<100;i++){try{const inf=await httpGet('/json/version');const ws=new WebSocket(inf.webSocketDebuggerUrl);await new Promise((r,j)=>{ws.addEventListener('open',r,{once:true});ws.addEventListener('error',j,{once:true})});cdp=new Cdp(ws);break;}catch{await sleep(200);}}
let target;
for(let i=0;i<80;i++){
  const {targetInfos}=await cdp.send('Target.getTargets');
  const ours=targetInfos.filter(x=>x.type==='service_worker'&&/\/background\.js$/.test(x.url));
  for(const t of ours){
    const {sessionId}=await cdp.send('Target.attachToTarget',{targetId:t.targetId,flatten:true});
    const r=await cdp.send('Runtime.evaluate',{expression:'chrome.runtime.getManifest().name',returnByValue:true},sessionId).catch(()=>null);
    await cdp.send('Target.detachFromTarget',{sessionId}).catch(()=>{});
    if(String(r?.result?.value??'').includes('Gazpacho')){target=t;break;}
  }
  if(target)break;
  await sleep(200);
}
const extId=new URL(target.url).host;

const script = `(() => {
  const lum = (c) => {
    const m = c.match(/\\d+(\\.\\d+)?/g).map(Number);
    const [r,g,b] = m.slice(0,3).map(v => { v/=255; return v <= 0.03928 ? v/12.92 : Math.pow((v+0.055)/1.055,2.4); });
    const a = m.length > 3 ? m[3] : 1;
    return { l: 0.2126*r+0.7152*g+0.0722*b, a };
  };
  const bgOf = (el) => {
    let n = el;
    while (n && n !== document.documentElement) {
      const c = getComputedStyle(n).backgroundColor;
      const { l, a } = lum(c);
      if (a > 0.5) return l;
      n = n.parentElement;
    }
    return 1;
  };
  const out = [];
  for (const el of document.querySelectorAll('body *')) {
    if (!el.textContent.trim() || el.children.length > 0) continue;
    const cs = getComputedStyle(el);
    if (cs.display === 'none' || cs.visibility === 'hidden' || Number(cs.opacity) === 0) continue;
    const fg = lum(cs.color);
    const bg = bgOf(el);
    const ratio = (Math.max(fg.l,bg)+0.05)/(Math.min(fg.l,bg)+0.05);
    const size = parseFloat(cs.fontSize);
    const bold = Number(cs.fontWeight) >= 700;
    const large = size >= 24 || (size >= 18.66 && bold);
    const need = large ? 3 : 4.5;
    if (ratio < need) out.push({text: el.textContent.trim().slice(0,28), ratio: +ratio.toFixed(2), need, size, color: cs.color});
  }
  return JSON.stringify({total: document.querySelectorAll('body *').length, failures: out});
})()`;

let totalFailures = 0;
for (const scheme of ['light','dark']) {
  for (const [file,w,h] of [['popup.html',300,420],['options.html',900,1200]]) {
    const {targetId}=await cdp.send('Target.createTarget',{url:`chrome-extension://${extId}/${file}`});
    const {sessionId}=await cdp.send('Target.attachToTarget',{targetId,flatten:true});
    await cdp.send('Runtime.enable',{},sessionId);
    await cdp.send('Emulation.setDeviceMetricsOverride',{width:w,height:h,deviceScaleFactor:1,mobile:false},sessionId);
    await cdp.send('Emulation.setEmulatedMedia',{features:[{name:'prefers-color-scheme',value:scheme}]},sessionId);
    await sleep(1100);
    // The author's note and recipe live inside a collapsed <details> by default. Open it,
    // or its text is skipped and the block never gets a contrast check.
    if (file === 'options.html') {
      await cdp.send('Runtime.evaluate',{expression:`(() => { for (const d of document.querySelectorAll('.danger')) d.open = true; })()`},sessionId);
      await sleep(200);
    }
    const r = await cdp.send('Runtime.evaluate',{expression:script,returnByValue:true},sessionId);
    const parsed = JSON.parse(r.result.value);
    const bad = parsed.failures;
    totalFailures += bad.length;
    console.log(`${scheme} ${file}: ${bad.length === 0 ? 'OK' : 'FAIL'}`);
    for (const b of bad) console.log('   ', JSON.stringify(b));
    await cdp.send('Target.closeTarget',{targetId});
  }
}
console.log(totalFailures === 0 ? '\nall pages meet WCAG AA contrast' : `\n${totalFailures} contrast failures`);
child.kill(); await rm(profile,{recursive:true,force:true}).catch(()=>{}); process.exit(totalFailures > 0 ? 1 : 0);
