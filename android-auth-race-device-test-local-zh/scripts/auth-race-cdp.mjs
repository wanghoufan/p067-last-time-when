import { execFileSync } from 'node:child_process';

const BASE = process.env.CDP_BASE || 'http://127.0.0.1:9222';
const SESSION_KEY = process.env.WL_SESSION_KEY || 'whenlast.cloud.session';
const KEYCHAIN_SERVICE = process.env.WL_KEYCHAIN_SERVICE;
const KEYCHAIN_ACCOUNT = process.env.WL_KEYCHAIN_ACCOUNT;
const LOGIN_USERNAME = process.env.WL_USERNAME;
function readPassword() {
  if (!KEYCHAIN_SERVICE || !KEYCHAIN_ACCOUNT) throw new Error('需先设置 WL_KEYCHAIN_SERVICE / WL_KEYCHAIN_ACCOUNT');
  return execFileSync('security', ['find-generic-password', '-s', KEYCHAIN_SERVICE, '-a', KEYCHAIN_ACCOUNT, '-w'], { encoding: 'utf8' }).trim();
}

const cmd = process.argv[2];
if (!cmd || cmd === 'help') {
  console.log(`用法：node auth-race-cdp.mjs <session|a1|a2prep|a2offline|a2online|a7b|a5c|a5f|a3|eval|inspect> [表达式]\n环境变量：CDP_BASE（默认 http://127.0.0.1:9222）、WL_SESSION_KEY（默认 whenlast.cloud.session）`);
  process.exit(0);
}
let targets;
try {
  targets = await (await fetch(`${BASE}/json/list`)).json();
} catch (e) {
  console.error(`无法连接 CDP（${BASE}）：${String(e)}。先 adb forward tcp:9222 localabstract:webview_devtools_remote_<pid>。`);
  process.exit(1);
}
const target = targets.find((t) => t.type === 'page' && t.url.includes('localhost'));
if (!target) throw new Error('未找到 P067 页面');

const ws = new WebSocket(target.webSocketDebuggerUrl);
await new Promise((res, rej) => { ws.addEventListener('open', res, { once: true }); ws.addEventListener('error', rej, { once: true }); });

let seq = 0;
const pending = new Map();
const eventQueue = [];
ws.addEventListener('message', (ev) => {
  const msg = JSON.parse(String(ev.data));
  if (msg.method) { eventQueue.push(msg); return; }
  if (msg.id && pending.has(msg.id)) {
    const { resolve, reject } = pending.get(msg.id);
    pending.delete(msg.id);
    msg.error ? reject(new Error(JSON.stringify(msg.error))) : resolve(msg.result);
  }
});
function call(method, params = {}) {
  const id = ++seq;
  return new Promise((resolve, reject) => {
    pending.set(id, { resolve, reject });
    ws.send(JSON.stringify({ id, method, params }));
  });
}
async function evaluate(expression, awaitPromise = true) {
  const r = await call('Runtime.evaluate', { expression, awaitPromise, returnByValue: true });
  if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || 'eval error');
  return r.result.value;
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function summarizeSession(raw) {
  if (!raw) return null;
  try {
    const s = JSON.parse(raw);
    return {
      version: s.version,
      userId: s.userId,
      username: s.username,
      hasAccess: Boolean(s.accessToken),
      accessLen: s.accessToken ? s.accessToken.length : 0,
      accessPrefix: s.accessToken ? s.accessToken.slice(0, 12) + '…' : null,
      hasRefresh: Boolean(s.refreshToken),
      refreshLen: s.refreshToken ? s.refreshToken.length : 0,
      expiresAt: s.expiresAt,
      expiresInSec: s.expiresAt ? Math.round((s.expiresAt - Date.now()) / 1000) : null,
    };
  } catch (e) {
    return { parseError: String(e) };
  }
}

const HOOK = `
window.__net = [];
window.__origFetch = window.fetch;
window.fetch = async function(input, init) {
  try {
    const url = typeof input === 'string' ? input : (input && input.url) || '';
    const headers = {};
    const h = init && init.headers;
    if (h) {
      if (typeof h.forEach === 'function' && !Array.isArray(h)) { h.forEach((v, k) => { headers[k] = v; }); }
      else if (Array.isArray(h)) { h.forEach(([k, v]) => { headers[k] = v; }); }
      else { Object.assign(headers, h); }
    }
    window.__net.push({ url, method: (init && init.method) || 'GET', headers, ts: Date.now() });
  } catch (e) {}
  return window.__origFetch.apply(this, arguments);
};
`;

async function readSession() {
  return summarizeSession(await evaluate(`localStorage.getItem('${SESSION_KEY}')`));
}
async function setExpired(secondsAgo = 120) {
  return evaluate(`(() => {
    const raw = localStorage.getItem('${SESSION_KEY}');
    if (!raw) return 'NO_SESSION';
    const s = JSON.parse(raw);
    s.expiresAt = Date.now() - ${secondsAgo} * 1000;
    localStorage.setItem('${SESSION_KEY}', JSON.stringify(s));
    return 'EXPIRED_SET';
  })()`);
}
async function installHookAndReload() {
  await call('Page.enable');
  await call('Page.addScriptToEvaluateOnNewDocument', { source: HOOK });
  await call('Page.reload', { ignoreCache: false });
  await sleep(6000);
}
async function readNet() {
  return evaluate('window.__net || []');
}

async function waitEvent(method, timeoutMs = 5000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    const i = eventQueue.findIndex((e) => e.method === method);
    if (i >= 0) return eventQueue.splice(i, 1)[0];
    await sleep(100);
  }
  return null;
}

if (cmd === 'session') {
  console.log(JSON.stringify(await readSession(), null, 2));
} else if (cmd === 'a3') {
  await call('Page.enable');
  const src = `(() => { const orig = Storage.prototype.setItem; Storage.prototype.setItem = function(k, v) { if (k === '${SESSION_KEY}') { throw new DOMException('QuotaExceededError', 'QuotaExceededError'); } return orig.apply(this, arguments); }; })();`;
  const added = await call('Page.addScriptToEvaluateOnNewDocument', { source: src });
  const id = added.identifier;
  await call('Page.reload', { ignoreCache: false });
  await sleep(4500);
  console.log('gear:', await evaluate(`(() => { const b=[...document.querySelectorAll('button')].find(x=>x.getAttribute('aria-label')==='设置'); if(!b) return 'NO_GEAR'; b.click(); return 'GEAR_CLICKED'; })()`));
  await sleep(1500);
  const pw = readPassword();
  console.log('submit:', await evaluate(`(() => {
    const u = [...document.querySelectorAll('input')].find((x) => x.placeholder === '账号');
    const p = [...document.querySelectorAll('input')].find((x) => x.placeholder === '密码');
    if (!u || !p) return 'NO_INPUTS';
    const setVal = (el, v) => { const d = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value'); d.set.call(el, v); el.dispatchEvent(new Event('input', { bubbles: true })); };
    setVal(u, ${JSON.stringify(LOGIN_USERNAME || '')}); setVal(p, ${JSON.stringify('PLACEHOLDER')});
    const btn = [...document.querySelectorAll('button')].find((x) => (x.innerText || '').trim() === '登录');
    if (!btn) return 'NO_LOGIN_BTN'; btn.click(); return 'SUBMITTED';
  })()`.replace(JSON.stringify('PLACEHOLDER'), JSON.stringify(pw))));
  await sleep(6000);
  const txt = await evaluate('document.body.innerText');
  console.log('notice_present:', txt.includes('本机存储不可用'));
  console.log('text_seg:', JSON.stringify(txt.slice(txt.indexOf('云端备份'), txt.indexOf('云端备份') + 260)));
  console.log('storage_session:', await evaluate(`localStorage.getItem('${SESSION_KEY}')`));
  console.log('reload2');
  await call('Page.reload', { ignoreCache: false });
  await sleep(4500);
  console.log('gear2:', await evaluate(`(() => { const b=[...document.querySelectorAll('button')].find(x=>x.getAttribute('aria-label')==='设置'); if(!b) return 'NO_GEAR'; b.click(); return 'GEAR_CLICKED'; })()`));
  await sleep(1200);
  console.log('after_reload_logged_in:', (await evaluate('document.body.innerText')).includes('已登录：'));
  console.log('after_reload_login_form:', await evaluate(`[...document.querySelectorAll('input')].some(x=>x.placeholder==='账号')`));
  await call('Page.removeScriptToEvaluateOnNewDocument', { identifier: id });
  console.log('script_removed');
} else if (cmd === 'a5f') {
  console.log('cap:', await evaluate(`(() => { const so=[...document.querySelectorAll('button')].find(x=>(x.innerText||'').trim()==='退出登录'); window.__so=so||null; return so ? 'SO_CAPTURED' : 'NO_SO'; })()`));
  console.log('fake_now:', await evaluate(`(() => { if(!window.__realNow) window.__realNow = Date.now; Date.now = () => window.__realNow() + 7200*1000; return 'FAKED_PLUS_2H'; })()`));
  console.log('close:', await evaluate(`(() => { const b=[...document.querySelectorAll('button')].find(x=>(x.innerText||'').trim()==='×'); if(!b) return 'NO_CLOSE'; b.click(); return 'CLOSED'; })()`));
  await sleep(800);
  await call('Fetch.enable', { patterns: [{ urlPattern: '*/auth/v1/token*', requestStage: 'Request' }] });
  console.log('reopen:', await evaluate(`(() => { const b=[...document.querySelectorAll('button')].find(x=>x.getAttribute('aria-label')==='设置'); if(!b) return 'NO_GEAR'; b.click(); return 'GEAR_CLICKED'; })()`));
  const paused = await waitEvent('Fetch.requestPaused', 10000);
  console.log('paused:', paused ? paused.params.request.url : 'NONE');
  console.log('so_click:', await evaluate(`(() => { if(!window.__so) return 'SO_LOST'; window.__so.click(); return 'SO_CLICKED'; })()`));
  await sleep(600);
  console.log('after_so:', JSON.stringify(await readSession()));
  if (paused) { await call('Fetch.continueRequest', { requestId: paused.params.requestId }); console.log('continued'); }
  await sleep(4000);
  console.log('after_refresh:', JSON.stringify(await readSession()));
  console.log('ui_tail:', JSON.stringify((await evaluate('document.body.innerText')).slice(-150)));
  console.log('restore_now:', await evaluate(`(() => { if(window.__realNow) Date.now = window.__realNow; return 'RESTORED'; })()`));
  await call('Fetch.disable');
} else if (cmd === 'a5e') {
  await call('Page.enable');
  console.log('gear:', await evaluate(`(() => { const b=[...document.querySelectorAll('button')].find(x=>x.getAttribute('aria-label')==='设置'); if(!b) return 'NO_GEAR'; b.click(); return 'GEAR_CLICKED'; })()`));
  await sleep(1200);
  await call('Fetch.enable', { patterns: [{ urlPattern: '*/auth/v1/token*', requestStage: 'Response' }] });
  const pw = readPassword();
  console.log('submit:', await evaluate(`(() => {
    const u = [...document.querySelectorAll('input')].find((x) => x.placeholder === '账号');
    const p = [...document.querySelectorAll('input')].find((x) => x.placeholder === '密码');
    if (!u || !p) return 'NO_INPUTS';
    const setVal = (el, v) => { const d = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value'); d.set.call(el, v); el.dispatchEvent(new Event('input', { bubbles: true })); };
    setVal(u, ${JSON.stringify(LOGIN_USERNAME || '')}); setVal(p, ${JSON.stringify('PLACEHOLDER')});
    const btn = [...document.querySelectorAll('button')].find((x) => (x.innerText || '').trim() === '登录');
    if (!btn) return 'NO_LOGIN_BTN'; btn.click(); return 'SUBMITTED';
  })()`.replace(JSON.stringify('PLACEHOLDER'), JSON.stringify(pw))));
  const paused = await waitEvent('Fetch.requestPaused', 10000);
  if (paused && paused.params.responseStatusCode) {
    const bodyRes = await call('Fetch.getResponseBody', { requestId: paused.params.requestId });
    let json = {};
    try { json = JSON.parse(Buffer.from(bodyRes.body, 'base64').toString('utf8')); } catch (e) { console.log('parse_err', String(e)); }
    console.log('orig_expires_in:', json.expires_in);
    json.expires_in = 60;
    await call('Fetch.fulfillRequest', {
      requestId: paused.params.requestId,
      responseCode: 200,
      responseHeaders: paused.params.responseHeaders,
      body: Buffer.from(JSON.stringify(json)).toString('base64'),
    });
    console.log('fulfilled_60s');
  } else { console.log('no_response_event'); }
  await call('Fetch.disable');
  for (let i = 0; i < 12; i++) { await sleep(500); if ((await evaluate('document.body.innerText')).includes('已登录：')) break; }
  console.log('session_short:', JSON.stringify(await readSession()));
  console.log('capture_so:', await evaluate(`(() => { const so=[...document.querySelectorAll('button')].find(x=>(x.innerText||'').trim()==='退出登录'); window.__so=so||null; return so ? 'SO_CAPTURED' : 'NO_SO'; })()`));
  console.log('ready_70s');
  await sleep(70000);
  console.log('close:', await evaluate(`(() => { const b=[...document.querySelectorAll('button')].find(x=>(x.innerText||'').trim()==='×'); if(!b) return 'NO_CLOSE'; b.click(); return 'CLOSED'; })()`));
  await sleep(800);
  await call('Fetch.enable', { patterns: [{ urlPattern: '*/auth/v1/token*', requestStage: 'Request' }] });
  console.log('reopen:', await evaluate(`(() => { const b=[...document.querySelectorAll('button')].find(x=>x.getAttribute('aria-label')==='设置'); if(!b) return 'NO_GEAR'; b.click(); return 'GEAR_CLICKED'; })()`));
  const paused2 = await waitEvent('Fetch.requestPaused', 10000);
  console.log('paused2:', paused2 ? paused2.params.request.url : 'NONE');
  const soRes = await evaluate(`(() => { if (!window.__so) return 'SO_LOST'; window.__so.click(); return 'SO_CLICKED'; })()`);
  console.log('so_click:', soRes);
  await sleep(600);
  console.log('after_so:', JSON.stringify(await readSession()));
  if (paused2) { await call('Fetch.continueRequest', { requestId: paused2.params.requestId }); console.log('continued2'); }
  await sleep(4000);
  console.log('final_session:', JSON.stringify(await readSession()));
  console.log('final_ui_tail:', JSON.stringify((await evaluate('document.body.innerText')).slice(-160)));
  await call('Fetch.disable');
} else if (cmd === 'a5d') {
  await call('Page.enable');
  console.log('open_settings:', await evaluate(`(() => { const b=[...document.querySelectorAll('button')].find(x=>x.getAttribute('aria-label')==='设置'); if(!b) return 'NO_GEAR'; b.click(); return 'GEAR_CLICKED'; })()`));
  await sleep(1500);
  console.log('state:', await evaluate(`(() => { const t=document.body.innerText; return { logged: t.includes('已登录：'), signout: !!([...document.querySelectorAll('button')].find(x=>(x.innerText||'').trim()==='退出登录')) }; })()`));
  console.log('corrupt:', await evaluate(`(() => { const raw=localStorage.getItem('${SESSION_KEY}'); const s=JSON.parse(raw); s.accessToken='invalid-token-for-qa'; localStorage.setItem('${SESSION_KEY}', JSON.stringify(s)); return 'CORRUPTED'; })()`));
  await call('Fetch.enable', { patterns: [{ urlPattern: '*/auth/v1/token*', requestStage: 'Request' }] });
  console.log('refresh_click:', await evaluate(`(() => { const b=[...document.querySelectorAll('button')].find(x=>(x.innerText||'').trim()==='刷新列表'); if(!b) return 'NO_BTN'; b.click(); return 'CLICKED'; })()`));
  const paused = await waitEvent('Fetch.requestPaused', 8000);
  console.log('paused:', paused ? paused.params.request.url : 'NONE');
  console.log('state2:', await evaluate(`(() => { const t=document.body.innerText; return { logged: t.includes('已登录：'), signout: !!([...document.querySelectorAll('button')].find(x=>(x.innerText||'').trim()==='退出登录')) }; })()`));
  const clickRes = await evaluate(`(() => { const b=[...document.querySelectorAll('button')].find((x)=>(x.innerText||'').trim()==='退出登录'); if(!b) return 'NO_SIGNOUT'; b.click(); return 'SIGNED_OUT'; })()`);
  console.log('click:', clickRes);
  await sleep(500);
  console.log('after_signout:', JSON.stringify(await readSession()));
  if (paused) { await call('Fetch.continueRequest', { requestId: paused.params.requestId }); console.log('continued'); }
  await sleep(4000);
  console.log('after_refresh:', JSON.stringify(await readSession()));
  await call('Fetch.disable');
} else if (cmd === 'a5c') {
  await call('Page.enable');
  await call('Page.addScriptToEvaluateOnNewDocument', { source: HOOK });
  console.log('corrupt:', await evaluate(`(() => { const raw=localStorage.getItem('${SESSION_KEY}'); if(!raw) return 'NO_SESSION'; const s=JSON.parse(raw); s.accessToken='invalid-token-for-qa'; s.expiresAt=Date.now()+7200*1000; localStorage.setItem('${SESSION_KEY}', JSON.stringify(s)); return 'CORRUPTED_VALID_EXP'; })()`));
  await call('Page.reload', { ignoreCache: false });
  await sleep(4000);
  await call('Fetch.enable', { patterns: [{ urlPattern: '*/auth/v1/token*', requestStage: 'Request' }] });
  console.log('gear:', await evaluate(`(() => { const b=[...document.querySelectorAll('button')].find(x=>x.getAttribute('aria-label')==='设置'); if(!b) return 'NO_GEAR'; b.click(); return 'GEAR_CLICKED'; })()`));
  const paused = await waitEvent('Fetch.requestPaused', 10000);
  console.log('paused:', paused ? paused.params.request.url : 'NONE');
  const st = await evaluate(`(() => { const t=document.body.innerText; return { logged: t.includes('已登录：'), signout: !!([...document.querySelectorAll('button')].find(x=>(x.innerText||'').trim()==='退出登录')) }; })()`);
  console.log('state_before_signout:', JSON.stringify(st));
  const clickRes = await evaluate(`(() => { const b=[...document.querySelectorAll('button')].find((x)=>(x.innerText||'').trim()==='退出登录'); if(!b) return 'NO_BUTTON'; b.click(); return 'CLICKED'; })()`);
  console.log('click:', clickRes);
  await sleep(500);
  console.log('after_signout:', JSON.stringify(await readSession()));
  if (paused) { await call('Fetch.continueRequest', { requestId: paused.params.requestId }); console.log('continued'); }
  await sleep(4000);
  console.log('after_refresh:', JSON.stringify(await readSession()));
  console.log('ui_now:', JSON.stringify((await evaluate('document.body.innerText')).slice(-200)));
  await call('Fetch.disable');
} else if (cmd === 'a7b') {
  await call('Page.enable');
  await call('Page.addScriptToEvaluateOnNewDocument', { source: HOOK });
  const before = await readSession();
  console.log('before_exp_sec:', before.expiresInSec);
  const corrupt = await evaluate(`(() => { const raw=localStorage.getItem('${SESSION_KEY}'); if(!raw) return 'NO_SESSION'; const s=JSON.parse(raw); s.accessToken='invalid-token-for-qa'; localStorage.setItem('${SESSION_KEY}', JSON.stringify(s)); return 'CORRUPTED'; })()`);
  console.log('corrupt:', corrupt);
  await call('Page.reload', { ignoreCache: false });
  await sleep(5000);
  console.log('after_reload_session:', JSON.stringify(await readSession()));
  console.log('gear:', await evaluate(`(() => { const b=[...document.querySelectorAll('button')].find(x=>x.getAttribute('aria-label')==='设置'); if(!b) return 'NO_GEAR'; b.click(); return 'GEAR_CLICKED'; })()`));
  await sleep(9000);
  const net = await readNet();
  console.log('net:', JSON.stringify(net.map((n) => n.url.replace(/^https:\/\/[^/]+/, '').slice(0, 60)), null, 2));
  console.log('session:', JSON.stringify(await readSession()));
  console.log('ui_has_login_failed:', (await evaluate('document.body.innerText')).includes('登录已失效') || (await evaluate('document.body.innerText')).includes('请重新登录'));
} else if (cmd === 'a7') {
  await call('Page.enable');
  await call('Page.addScriptToEvaluateOnNewDocument', { source: HOOK });
  const corrupt = await evaluate(`(() => { const raw=localStorage.getItem('${SESSION_KEY}'); if(!raw) return 'NO_SESSION'; const s=JSON.parse(raw); s.accessToken='invalid-token-for-qa'; localStorage.setItem('${SESSION_KEY}', JSON.stringify(s)); return 'CORRUPTED'; })()`);
  console.log('corrupt:', corrupt);
  await call('Page.reload', { ignoreCache: false });
  await sleep(5000);
  console.log('gear:', await evaluate(`(() => { const b=[...document.querySelectorAll('button')].find(x=>x.getAttribute('aria-label')==='设置'); if(!b) return 'NO_GEAR'; b.click(); return 'GEAR_CLICKED'; })()`));
  await sleep(8000);
  const net = await readNet();
  console.log('net:', JSON.stringify(net.map((n) => n.url.replace(/^https:\/\/[^/]+/, '').slice(0, 55)), null, 2));
  console.log('session:', JSON.stringify(await readSession()));
  console.log('ui:', JSON.stringify((await evaluate('document.body.innerText')).slice(-420)));
} else if (cmd === 'probe_online') {
  await call('Page.enable');
  await call('Page.addScriptToEvaluateOnNewDocument', { source: HOOK });
  await call('Page.reload', { ignoreCache: false });
  await sleep(5000);
  console.log('reload_session:', JSON.stringify(await readSession()));
  console.log('setExpired:', await setExpired());
  console.log('dispatch_online:', await evaluate("window.dispatchEvent(new Event('online')), 'OK'"));
  await sleep(3000);
  const net = await readNet();
  console.log('net_after_online:', net.map((n) => n.url.replace(/^https:\/\/[^/]+/, '')));
  console.log('session_after_online:', JSON.stringify(await readSession()));
} else if (cmd === 'a5reload') {
  await call('Page.enable');
  await call('Fetch.enable', { patterns: [{ urlPattern: '*/auth/v1/token*', requestStage: 'Request' }] });
  console.log('setExpired:', await setExpired());
  await call('Page.reload', { ignoreCache: false });
  const paused = await waitEvent('Fetch.requestPaused', 10000);
  console.log('paused:', paused ? paused.params.request.url : 'NONE');
  await sleep(1500);
  console.log('gear:', await evaluate(`(() => { const b=[...document.querySelectorAll('button')].find(x=>x.getAttribute('aria-label')==='设置'); if(!b) return 'NO_GEAR'; b.click(); return 'GEAR_CLICKED'; })()`));
  await sleep(1200);
  console.log('sheet:', await evaluate(`(() => { const t=document.body.innerText; const i=t.indexOf('云端备份'); return { tail: t.slice(i, i+220), signout: !!([...document.querySelectorAll('button')].find(x=>(x.innerText||'').trim()==='退出登录')) }; })()`));
  if (paused) { await call('Fetch.continueRequest', { requestId: paused.params.requestId }); console.log('continued'); }
  await sleep(3000);
  console.log('session_after:', JSON.stringify(await readSession()));
  await call('Fetch.disable');
} else if (cmd === 'login') {
  const pw = readPassword();
  const res = await evaluate(`(() => {
    const u = [...document.querySelectorAll('input')].find((x) => x.placeholder === '账号');
    const p = [...document.querySelectorAll('input')].find((x) => x.placeholder === '密码');
    if (!u || !p) return 'NO_INPUTS';
    const setVal = (el, v) => {
      const desc = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value');
      desc.set.call(el, v);
      el.dispatchEvent(new Event('input', { bubbles: true }));
    };
    setVal(u, ${JSON.stringify(LOGIN_USERNAME || '')});
    setVal(p, ${JSON.stringify('PLACEHOLDER')});
    const btn = [...document.querySelectorAll('button')].find((x) => (x.innerText || '').trim() === '登录');
    if (!btn) return 'NO_LOGIN_BTN';
    btn.click();
    return 'SUBMITTED';
  })()`.replace(JSON.stringify('PLACEHOLDER'), JSON.stringify(pw)));
  console.log('submit:', res);
  for (let i = 0; i < 20; i++) {
    await sleep(500);
    const txt = await evaluate('document.body.innerText');
    if (txt.includes('已登录：')) { console.log('login: OK', txt.match(/已登录：\d+/)[0]); break; }
    if (i === 19) console.log('login: TIMEOUT', txt.slice(-200));
  }
  console.log('session:', JSON.stringify(await readSession()));
  console.log('inputs_after:', JSON.stringify(await evaluate("[...document.querySelectorAll('input')].filter(x=>x.placeholder==='账号'||x.placeholder==='密码').map(x=>x.value.length)")));
} else if (cmd === 'a5') {
  await call('Fetch.enable', { patterns: [{ urlPattern: '*/auth/v1/token*', requestStage: 'Request' }] });
  console.log('setExpired:', await setExpired());
  console.log('before_click:', JSON.stringify(await readSession()));
  const trigger = await evaluate(`(() => {
    const b = [...document.querySelectorAll('button')].find((x) => (x.innerText || '').trim() === '刷新列表');
    if (!b) return 'NO_REFRESH_BTN';
    b.click();
    return 'REFRESH_CLICKED';
  })()`);
  console.log('trigger:', trigger);
  const paused = await waitEvent('Fetch.requestPaused', 8000);
  console.log('paused:', paused ? paused.params.request.url : 'NONE');
  const clickRes = await evaluate(`(() => {
    const b = [...document.querySelectorAll('button')].find((x) => (x.innerText || '').trim() === '退出登录');
    if (!b) return 'NO_SIGNOUT_BUTTON';
    b.click();
    return 'SIGNED_OUT_CLICKED';
  })()`);
  console.log('click:', clickRes);
  await sleep(600);
  console.log('after_signout:', JSON.stringify(await readSession()));
  if (paused) {
    await call('Fetch.continueRequest', { requestId: paused.params.requestId });
    console.log('continued');
  }
  await sleep(3500);
  console.log('after_refresh_complete:', JSON.stringify(await readSession()));
  console.log('ui_tail:', JSON.stringify((await evaluate('document.body.innerText')).slice(-260)));
  await call('Fetch.disable');
} else if (cmd === 'eval') {
  console.log(JSON.stringify(await evaluate(process.argv[3]), null, 2));
} else if (cmd === 'inspect') {
  const info = await evaluate(`(() => {
    const out = { url: location.href, text: document.body.innerText.slice(0, 400) };
    out.buttons = [...document.querySelectorAll('button')].map((b) => ({ text: (b.innerText || '').trim().slice(0, 20), action: b.getAttribute('data-action'), aria: b.getAttribute('aria-label') }));
    out.dialogs = [...document.querySelectorAll('[role="dialog"], .sheet, .modal')].map((d) => (d.className || '').toString().slice(0, 60));
    return out;
  })()`);
  console.log(JSON.stringify(info, null, 2));
} else if (cmd === 'a2prep') {
  console.log('setExpired:', await setExpired());
  console.log('session:', JSON.stringify(await readSession()));
} else if (cmd === 'a2offline') {
  await call('Page.enable');
  await call('Page.addScriptToEvaluateOnNewDocument', { source: HOOK });
  await call('Page.reload', { ignoreCache: false });
  await sleep(7000);
  console.log('session_offline:', JSON.stringify(await readSession()));
  const net = await readNet();
  console.log('net_urls:', net.map((n) => n.url.replace(/^https:\/\/[^/]+/, '')));
} else if (cmd === 'a2online') {
  console.log('dispatch_online:', await evaluate("window.dispatchEvent(new Event('online')), 'OK'"));
  await sleep(6000);
  console.log('session_online:', JSON.stringify(await readSession()));
  const net = await readNet();
  console.log('net_urls:', net.map((n) => n.url.replace(/^https:\/\/[^/]+/, '')));
} else if (cmd === 'a1') {
  console.log('before:', JSON.stringify(await readSession()));
  console.log('setExpired:', await setExpired());
  await installHookAndReload();
  const net = await readNet();
  const tokenReqs = net.filter((n) => n.url.includes('/auth/v1/token'));
  console.log('net entries:', net.map((n) => n.url.replace(/^https:\/\/[^/]+/, '')).slice(0, 12));
  console.log('token requests:', JSON.stringify(tokenReqs.map((n) => ({ url: n.url, method: n.method, headerKeys: Object.keys(n.headers) })), null, 2));
  console.log('after:', JSON.stringify(await readSession()));
} else {
  console.log('unknown cmd');
}
ws.close();
