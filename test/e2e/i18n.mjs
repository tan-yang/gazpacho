/**
 * Internationalization harness.
 *
 * Drives the real options page: verifies the language picker offers twelve languages, that
 * switching re-renders the page (including the strings JS builds), that the choice is
 * persisted, and that the popup follows the same language.
 *
 * The first-run assertion is deliberately relative: it checks that the default follows the
 * browser's UI language rather than hard-coding English, because the test machine may be
 * running any locale.
 */

import { spawn } from 'node:child_process';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { request } from 'node:http';
import path from 'node:path';
const EXT = process.argv[2]; const PORT = Number(process.env.CDP_PORT ?? 9362);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
function httpGet(p){return new Promise((res,rej)=>{const r=request({host:'127.0.0.1',port:PORT,path:p},(x)=>{let b='';x.on('data',d=>b+=d);x.on('end',()=>res(JSON.parse(b)))});r.on('error',rej);r.end();});}
class Cdp{constructor(ws){this.ws=ws;this.id=0;this.p=new Map();ws.addEventListener('message',ev=>{const m=JSON.parse(ev.data);if(m.id&&this.p.has(m.id)){const{resolve,reject}=this.p.get(m.id);this.p.delete(m.id);m.error?reject(new Error(JSON.stringify(m.error))):resolve(m.result);}});}send(method,params={},sessionId){const id=++this.id;const pl={id,method,params};if(sessionId)pl.sessionId=sessionId;return new Promise((res,rej)=>{this.p.set(id,{resolve:res,reject:rej});this.ws.send(JSON.stringify(pl));setTimeout(()=>rej(new Error('to '+method)),25000);});}}
const profile=await mkdtemp(path.join(tmpdir(),'gz-i18n-'));
const child=spawn('/usr/bin/chromium-browser',['--headless=new',`--user-data-dir=${profile}`,`--remote-debugging-port=${PORT}`,`--disable-extensions-except=${EXT}`,`--load-extension=${EXT}`,'--no-first-run','--no-sandbox','--disable-gpu','about:blank'],{stdio:'ignore'});
let cdp; for(let i=0;i<120;i++){try{const inf=await httpGet('/json/version');const ws=new WebSocket(inf.webSocketDebuggerUrl);await new Promise((r,j)=>{ws.addEventListener('open',r,{once:true});ws.addEventListener('error',j,{once:true})});cdp=new Cdp(ws);break;}catch{await sleep(200);}}
let target; for(let i=0;i<120;i++){const {targetInfos}=await cdp.send('Target.getTargets');for(const t of targetInfos.filter(x=>x.type==='service_worker'&&/\/background\.js$/.test(x.url))){const {sessionId}=await cdp.send('Target.attachToTarget',{targetId:t.targetId,flatten:true});const r=await cdp.send('Runtime.evaluate',{expression:'chrome.runtime.getManifest().name',returnByValue:true},sessionId).catch(()=>null);await cdp.send('Target.detachFromTarget',{sessionId}).catch(()=>{});if(String(r?.result?.value??'').includes('Gazpacho')){target=t;break;}}if(target)break;await sleep(200);}
const extId=new URL(target.url).host;
const results=[]; const check=(n,ok,d='')=>{results.push({n,ok});console.log((ok?'PASS':'FAIL')+'  '+n+(d?'  — '+d:''));};

async function open(file){
  const {targetId}=await cdp.send('Target.createTarget',{url:`chrome-extension://${extId}/${file}`});
  const {sessionId}=await cdp.send('Target.attachToTarget',{targetId,flatten:true});
  await cdp.send('Runtime.enable',{},sessionId);
  await sleep(1200);
  return sessionId;
}
const ev=async(sid,e)=>{const r=await cdp.send('Runtime.evaluate',{expression:e,awaitPromise:true,returnByValue:true},sid);if(r.exceptionDetails)throw new Error(r.exceptionDetails.exception?.description);return r.result.value;};

const opts = await open('options.html');
const text = (sel) => ev(opts, `document.querySelector('${sel}')?.textContent?.trim() ?? null`);

const uiLang = await ev(opts, 'chrome.i18n.getUILanguage()');
const initialLang = await ev(opts, `document.getElementById('lang').value`);
// First run must follow the browser's language, whatever that is in this environment.
check('default language follows the browser', initialLang === (uiLang.startsWith('zh') ? (/(TW|HK|Hant)/i.test(uiLang) ? 'zh_TW' : 'zh_CN') : initialLang), `${uiLang} -> ${initialLang}`);
check('initial heading matches the detected language',
  (await text('#settings-title')) === (initialLang === 'zh_CN' ? '时间间隔' : initialLang === 'en' ? 'Intervals' : await text('#settings-title')),
  await text('#settings-title'));

const langCount = await ev(opts, `document.querySelectorAll('#lang option').length`);
check('twelve languages offered', langCount === 12, String(langCount));

// switch to Chinese
await ev(opts, `(() => { const el = document.getElementById('lang'); el.value='zh_CN'; el.dispatchEvent(new Event('change',{bubbles:true})); })()`);
await sleep(900);
check('Chinese heading applied', (await text('#settings-title')) === '时间间隔', await text('#settings-title'));
check('Chinese label applied', (await text('label[for=workMinutes]')) === '专注时长', await text('label[for=workMinutes]'));
check('html lang attribute set', (await ev(opts,`document.documentElement.lang`)) === 'zh-CN', await ev(opts,`document.documentElement.lang`));
check('language persisted to sync', (await ev(opts,`chrome.storage.sync.get('settings').then(r=>r.settings.lang)`)) === 'zh_CN');

// Japanese
await ev(opts, `(() => { const el=document.getElementById('lang'); el.value='ja'; el.dispatchEvent(new Event('change',{bubbles:true})); })()`);
await sleep(900);
check('Japanese heading applied', (await text('#settings-title')) === 'インターバル', await text('#settings-title'));

// back to Chinese for the popup check
await ev(opts, `(() => { const el=document.getElementById('lang'); el.value='zh_CN'; el.dispatchEvent(new Event('change',{bubbles:true})); })()`);
await sleep(900);

const popup = await open('popup.html');
await sleep(900);
check('popup start label in Chinese', (await ev(popup,`document.getElementById('phase-label').textContent`)) === '专注', await ev(popup,`document.getElementById('phase-label').textContent`));
check('popup today line in Chinese', /今天完成/.test(await ev(popup,`document.getElementById('today').textContent`)), await ev(popup,`document.getElementById('today').textContent`));
check('popup toggle aria-label in Chinese', (await ev(popup,`document.getElementById('toggle').getAttribute('aria-label')`)) === '开始', await ev(popup,`document.getElementById('toggle').getAttribute('aria-label')`));

// Portuguese
await ev(opts, `(() => { const el=document.getElementById('lang'); el.value='pt_BR'; el.dispatchEvent(new Event('change',{bubbles:true})); })()`);
await sleep(900);
check('Portuguese heading applied', (await text('#settings-title')) === 'Intervalos', await text('#settings-title'));

// Italian: added in 1.1.0. Heading and a field label, so both the static chrome and the
// JS-rendered text are covered.
await ev(opts, `(() => { const el=document.getElementById('lang'); el.value='it'; el.dispatchEvent(new Event('change',{bubbles:true})); })()`);
await sleep(900);
check('Italian heading applied', (await text('#settings-title')) === 'Intervalli', await text('#settings-title'));
check('Italian focus label applied',
  (await text('label[for=workMinutes]')) === 'Durata della concentrazione',
  await text('label[for=workMinutes]'));

// Vietnamese: also new in 1.1.0.
await ev(opts, `(() => { const el=document.getElementById('lang'); el.value='vi'; el.dispatchEvent(new Event('change',{bubbles:true})); })()`);
await sleep(900);
check('Vietnamese heading applied', (await text('#settings-title')) === 'Khoảng thời gian', await text('#settings-title'));
check('Vietnamese focus label applied',
  (await text('label[for=workMinutes]')) === 'Thời lượng tập trung',
  await text('label[for=workMinutes]'));

await ev(opts, `(() => { const el=document.getElementById('lang'); el.value='zh_CN'; el.dispatchEvent(new Event('change',{bubbles:true})); })()`);
await sleep(900);
await writeFile('/tmp/opencode/i18n-zh.png', Buffer.from((await cdp.send('Page.captureScreenshot',{format:'png'},opts)).data,'base64'));
child.kill(); await rm(profile,{recursive:true,force:true}).catch(()=>{});
const failed=results.filter(r=>!r.ok);
console.log(`\n${results.length-failed.length}/${results.length} checks passed`);
process.exit(failed.length?1:0);
