// Accounts, encryption and sync. The server only ever holds a locked copy.
const API = window.BL_API || 'https://mwmwmhnwbccpsffdwinw.supabase.co';
const KEY = 'sb_publishable_OwLIj-p653rfpd09SBc5_A_agd12Bkm';
const te = new TextEncoder(), td = new TextDecoder();
const S = crypto.subtle;

export const b64 = u8 => { let s=''; u8=new Uint8Array(u8); for(let i=0;i<u8.length;i+=8192) s+=String.fromCharCode(...u8.subarray(i,i+8192)); return btoa(s).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,''); };
export const unb64 = s => Uint8Array.from(atob(s.replace(/-/g,'+').replace(/_/g,'/')), c=>c.charCodeAt(0));
const rnd = n => crypto.getRandomValues(new Uint8Array(n));
const cleanMail = e => e.trim().toLowerCase();

// ---------- keys ----------
async function derive(ikmKey, label, aes){
  const p={name:'HKDF',hash:'SHA-256',salt:new Uint8Array(32),info:te.encode('better-living/'+label)};
  return aes ? S.deriveKey(p,ikmKey,{name:'AES-GCM',length:256},false,['encrypt','decrypt']) : b64(await S.deriveBits(p,ikmKey,256));
}
async function fromPassword(email,pw){
  const salt=await S.digest('SHA-256',te.encode('better-living|'+cleanMail(email)));
  const base=await S.importKey('raw',te.encode(pw.normalize('NFKC')),'PBKDF2',false,['deriveBits']);
  const bits=await S.deriveBits({name:'PBKDF2',hash:'SHA-256',salt,iterations:600000},base,256);
  const k=await S.importKey('raw',bits,'HKDF',false,['deriveBits','deriveKey']);
  return {auth:await derive(k,'auth'), wrap:await derive(k,'wrap',true)};
}
const AB='0123456789ABCDEFGHJKMNPQRSTVWXYZ';
export function newCode(){ return [...rnd(32)].map(b=>AB[b&31]).join('').match(/.{4}/g).join('-'); }
async function fromCode(code){
  const c=code.toUpperCase().replace(/O/g,'0').replace(/[IL]/g,'1').replace(/[^0-9A-Z]/g,'');
  if(c.length!==32) throw new Err('bad_recovery');
  const k=await S.importKey('raw',te.encode(c),'HKDF',false,['deriveBits','deriveKey']);
  return {verifier:await derive(k,'verify'), wrap:await derive(k,'wrap',true)};
}
async function seal(key,bytes){ const iv=rnd(12); const c=new Uint8Array(await S.encrypt({name:'AES-GCM',iv},key,bytes)); const o=new Uint8Array(12+c.length); o.set(iv); o.set(c,12); return b64(o); }
async function open(key,s){ const u=unb64(s); return new Uint8Array(await S.decrypt({name:'AES-GCM',iv:u.subarray(0,12)},key,u.subarray(12))); }
const dekKey = raw => S.importKey('raw',raw,'AES-GCM',false,['encrypt','decrypt']);

// ---------- device storage ----------
let dbp;
function idb(){ return dbp ||= new Promise((ok,no)=>{ const r=indexedDB.open('better-living',1); r.onupgradeneeded=()=>r.result.createObjectStore('kv'); r.onsuccess=()=>ok(r.result); r.onerror=()=>no(r.error); }); }
async function dbGet(k){ const d=await idb(); return new Promise((ok,no)=>{ const r=d.transaction('kv').objectStore('kv').get(k); r.onsuccess=()=>ok(r.result); r.onerror=()=>no(r.error); }); }
async function dbSet(k,v){ const d=await idb(); return new Promise((ok,no)=>{ const t=d.transaction('kv','readwrite'); t.objectStore('kv').put(v,k); t.oncomplete=()=>ok(); t.onerror=()=>no(t.error); }); }
async function dbClear(){ const d=await idb(); return new Promise((ok,no)=>{ const t=d.transaction('kv','readwrite'); t.objectStore('kv').clear(); t.oncomplete=()=>ok(); t.onerror=()=>no(t.error); }); }

// ---------- network ----------
export class Err extends Error{}
async function call(path,opt={},token){
  let r; try{ r=await fetch(API+path,{signal:AbortSignal.timeout(path.startsWith('/functions')?45000:20000),...opt,headers:{apikey:KEY,'content-type':'application/json',...(token?{authorization:'Bearer '+token}:{}),...opt.headers}}); }
  catch(x){ throw new Err(x.name==='TimeoutError'?'slow':'offline'); }
  const j=await r.json().catch(x=>{ if(x.name==='TimeoutError') throw new Err('slow'); return null; });
  if(!r.ok){ const c=j?.error_code||j?.error||j?.code||''; const e=new Err(r.status===429?'slow_down':c==='invalid_credentials'?'bad_login':typeof c==='string'&&c?c:'server'); e.status=r.status; throw e; }
  return j;
}
const fn=(body,token)=>call('/functions/v1/account?forceFunctionRegion=ap-southeast-2',{method:'POST',body:JSON.stringify(body)},token);

let me=null;     // {uid,email,access,refresh,exp}
let dek=null, map={}, rev=0, dirty=false, seq=0;
export const account=()=>me;
let onStatus=()=>{}, onRemote=()=>{}, onKicked=()=>{};
export function listen(a,b,c){ onStatus=a; onRemote=b; onKicked=c; }

const sess=j=>({uid:j.user.id,email:j.user.email,access:j.access_token,refresh:j.refresh_token,exp:Date.now()+j.expires_in*1000});
let refreshing=null;
async function token(force){
  if(!force && me.exp-Date.now()>60000) return me.access;
  return refreshing ||= (async()=>{
    try{
      // Another tab may already have refreshed.
      const s=await dbGet('session'); if(s&&s.uid===me.uid&&s.exp>me.exp&&s.exp-Date.now()>60000){ me=s; return me.access; }
      me=sess(await call('/auth/v1/token?grant_type=refresh_token',{method:'POST',body:JSON.stringify({refresh_token:me.refresh})}));
      await dbSet('session',me); return me.access;
    }catch(e){ if(e.status>=400&&e.status<500&&e.status!==429){ onKicked(); throw new Err('signed_out'); } throw e; }
    finally{ refreshing=null; }
  })();
}
const readVault=async t=>{ const r=await call('/rest/v1/vaults?select=wrapped_pw,data,rev&user_id=eq.'+me.uid,{},t); if(!r[0]) throw new Err('server'); return r[0]; };

// ---------- entries: key -> [value, time]. Newest edit of each entry wins. ----------
export const get=(k,d)=> map[k]&&map[k][0]!==null ? map[k][0] : d;
export function set(k,v){ map[k]=[v,Math.max(Date.now(),(map[k]?.[1]||0)+1)]; seq++; dirty=true; stash(); clearTimeout(pushT); pushT=setTimeout(sync,1000); onStatus('saving'); }
export const keys=p=>Object.keys(map).filter(k=>k.startsWith(p)&&map[k][0]!==null);
export function merge(a,b){ const o={...a}; for(const k in b) if(!o[k]||b[k][1]>o[k][1]) o[k]=b[k]; return o; }
export const dump=()=>Object.fromEntries(Object.entries(map).filter(([,v])=>v[0]!==null).map(([k,v])=>[k,v[0]]));

let pushT, stashP=Promise.resolve(), syncing=null;
function stash(){ const snap=JSON.stringify(map), r=rev, d=dirty, k=dek; stashP=stashP.then(async()=>{ if(!dek||k!==dek) return; await dbSet('vault',{blob:await seal(k,te.encode(snap)),rev:r,dirty:d}); }).catch(()=>onStatus('error')); return stashP; }
export function sync(){ return syncing ||= run().finally(()=>{ syncing=null; }); }
async function run(){
  if(!me||!dek) return;
  try{
    const t=await token();
    const head=(await call('/rest/v1/vaults?select=rev&user_id=eq.'+me.uid,{},t))[0];
    if(!head) throw new Err('server');
    let changed=false;
    if(head.rev!==rev){ changed=await pull(t); }
    for(let i=0;dirty&&i<6;i++){
      const at=seq, data=await seal(dek,te.encode(JSON.stringify(map)));
      const r=await call('/rest/v1/vaults?select=rev&user_id=eq.'+me.uid+'&rev=eq.'+rev,{method:'PATCH',headers:{prefer:'return=representation'},body:JSON.stringify({data,rev:rev+1,updated_at:new Date().toISOString()})},t);
      if(r.length){ rev=r[0].rev; if(seq===at) dirty=false; } else changed=await pull(t)||changed;
    }
    await stash(); onStatus(dirty?'saving':'saved'); if(changed) onRemote();
  }catch(e){ onStatus(['offline','slow'].includes(e.message)?'offline':'error'); }
}
async function pull(t){
  const v=await readVault(t); rev=v.rev;
  if(!v.data) return false;
  const theirs=JSON.parse(td.decode(await open(dek,v.data)));
  const before=JSON.stringify(map); map=merge(theirs,map);
  if(Object.keys(map).some(k=>!theirs[k]||theirs[k][1]!==map[k][1])) dirty=true;
  return JSON.stringify(map)!==before;
}

// ---------- account actions ----------
async function enter(session,raw,v){
  await dbClear(); me=session; dek=await dekKey(raw); map=v.data?JSON.parse(td.decode(await open(dek,v.data))):{}; rev=v.rev; dirty=false; seq=0;
  await dbSet('session',me); await dbSet('dek',dek); await stash();
}
export async function resume(){
  const [s,k,v]=await Promise.all([dbGet('session'),dbGet('dek'),dbGet('vault')]);
  if(!s||!k||!v) return false;
  me=s; dek=k; map=JSON.parse(td.decode(await open(dek,v.blob))); rev=v.rev; dirty=v.dirty; return true;
}
const login=(email,auth)=>call('/auth/v1/token?grant_type=password',{method:'POST',body:JSON.stringify({email:cleanMail(email),password:auth})});
export async function signIn(email,pw){
  const k=await fromPassword(email,pw); const s=sess(await login(email,k.auth)); me=s;
  try{ const v=await readVault(s.access); await enter(s,await open(k.wrap,v.wrapped_pw),v); }catch(e){ me=null; throw e; }
}
export async function signUp(email,pw,adult){
  const raw=rnd(32), code=newCode(), [k,c]=await Promise.all([fromPassword(email,pw),fromCode(code)]);
  await fn({action:'signup',email:cleanMail(email),adult,auth:k.auth,wrapped_pw:await seal(k.wrap,raw),verifier:c.verifier,wrapped_rc:await seal(c.wrap,raw)});
  await signIn(email,pw); return code;
}
export async function recover(email,code,pw){
  const c=await fromCode(code); email=cleanMail(email);
  const {wrapped_rc}=await fn({action:'recover_start',email,verifier:c.verifier});
  const raw=await open(c.wrap,wrapped_rc), next=newCode(), [k,n]=await Promise.all([fromPassword(email,pw),fromCode(next)]);
  await fn({action:'recover_finish',email,verifier:c.verifier,auth:k.auth,wrapped_pw:await seal(k.wrap,raw),new_verifier:n.verifier,wrapped_rc:await seal(n.wrap,raw)});
  await signIn(email,pw); return next;
}
async function rawDek(pw){ const t=await token(), k=await fromPassword(me.email,pw), v=await readVault(t); try{ return {t,k,raw:await open(k.wrap,v.wrapped_pw)}; }catch{ throw new Err('bad_password'); } }
export async function changePassword(pw,next){
  await sync(); if(dirty) await sync(); if(dirty) throw new Err('offline');
  const {t,k,raw}=await rawDek(pw), n=await fromPassword(me.email,next);
  await fn({action:'change_password',auth:k.auth,new_auth:n.auth,wrapped_pw:await seal(n.wrap,raw)},t);
  await signIn(me.email,next);
}
export async function newRecovery(pw){
  const {t,k,raw}=await rawDek(pw), code=newCode(), c=await fromCode(code);
  await fn({action:'new_recovery',auth:k.auth,verifier:c.verifier,wrapped_rc:await seal(c.wrap,raw)},t); return code;
}
export async function deleteAccount(pw){ const {t,k}=await rawDek(pw); await fn({action:'delete',auth:k.auth},t); await wipe(); }
export async function unsaved(){ if(dirty) await sync(); return dirty; }
export async function signOut(){ try{ await call('/auth/v1/logout?scope=local',{method:'POST'},me.access); }catch{} await wipe(); }
async function wipe(){ clearTimeout(pushT); dek=null; me=null; map={}; rev=0; dirty=false; await stashP; await dbClear(); }
addEventListener('online',()=>sync()); addEventListener('offline',()=>me&&onStatus('offline'));
document.addEventListener('visibilitychange',()=>{ if(me) sync(); });
