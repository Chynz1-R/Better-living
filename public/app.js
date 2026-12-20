import * as L from './lib.js';
import {VITS,POINTS,SEQS,LIFTS,DAYS_AB,OLOGIES,HELP} from './data.js';
const {get,set,keys}=L;
const $=(s,r=document)=>r.querySelector(s), app=$('#app');
const e=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const num=(v,lo,hi)=>{ const n=parseFloat(v); return Number.isFinite(n)?Math.min(hi,Math.max(lo,n)):null; };
let toastT; const toast=m=>{ $('#toast').textContent=m; clearTimeout(toastT); toastT=setTimeout(()=>$('#toast').textContent='',2600); };

// ---------- dates. A day rolls over at 4am, so late nights count as the same day. ----------
const iso=d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
const today=()=>iso(new Date(Date.now()-4*36e5));
const toDate=s=>{ const [y,m,d]=s.split('-').map(Number); return new Date(y,m-1,d,12); };
const shift=(s,n)=>{ const d=toDate(s); d.setDate(d.getDate()+n); return iso(d); };
const nice=(s,o={weekday:'long',day:'numeric',month:'long'})=>toDate(s).toLocaleDateString('en-AU',o);
const mins=t=>{ const [h,m]=t.split(':').map(Number); return h*60+m; };
const clock=m=>{ m=((m%1440)+1440)%1440; const h=Math.floor(m/60); return (h%12||12)+':'+String(m%60).padStart(2,'0')+(h<12?'am':'pm'); };
const D=(day,k,d)=>get('d/'+day+'/'+k,d), setD=(day,k,v)=>set('d/'+day+'/'+k,v);
const P=(k,d)=>get('p/'+k,d);

// ---------- personal targets ----------
function targets(){
  const own=P('own',{}), w=P('weight'), h=P('height'), a=P('age'), sex=P('sex'), job=P('job','desk'), goal=P('goal','steady'), train=P('train',[]).length;
  const t={protein:null,kj:null,water:null,note:''};
  t.water=Math.round(((sex==='m'?2.6:sex==='f'?2.1:2.35)+(job==='hard'?1.5:job==='feet'?.5:0))*10)/10;
  if(w&&h){
    const bmi=w/(h/100)**2, use=bmi>27?27*(h/100)**2:w;
    t.protein=Math.round(use*(goal==='lean'?2:goal==='muscle'?1.8:train>=2?1.6:1.2)/5)*5;
    if(P('care')){ t.protein=null; t.note='No food targets while pregnant, breastfeeding, or managing a health condition. Your midwife, doctor or dietitian can set them with you.'; }
    else if(a){
      const rest=10*w+6.25*h-5*a+(sex==='m'?5:sex==='f'?-161:-78);
      let k=rest*((job==='hard'?1.8:job==='feet'?1.6:1.4)+(train>=3?.1:0));
      if(goal==='lean'&&bmi>=20) k=Math.max(rest*1.1,k*.9);
      else if(goal==='lean') t.note='You are already light for your height, so this target does not cut food.';
      if(goal==='muscle') k*=1.05;
      t.kj=Math.round(k*4.184/100)*100;
    }
  }
  for(const k of ['protein','kj','water']) if(own[k]) t[k]=own[k];
  return t;
}

// ---------- the day's steps, built from this person's own wake and bed times ----------
function steps(day){
  const wake=mins(P('wake','06:30')), bed=mins(P('bed','22:00')), dow=toDate(day).getDay(), hard=D(day,'hard'), tr=P('train',[1,3,5]).includes(dow);
  const len=((bed-wake)+1440)%1440||960;
  const at=o=>wake+Math.min(o,len);
  return [
    {id:'wake',t:at(0),n:'Wake up right',x:'Water first. Get some daylight. Two sniffs in, long hum out, three times. Then eat some protein.',go:['Breathe','#breath']},
    {id:'move',t:at(180),n:'Move for 5 minutes',x:'A walk, squats to a chair, wall push-ups. Easy pace.'},
    {id:'fuel',t:at(360),n:'Fuel up',x:'Eat and drink before you crash. Stand tall, swap hands, stretch.',go:['Log it','#track']},
    tr&&!hard ? {id:'train',t:at(Math.round(len*.7)),n:'Train',x:'Strength, short and steady. 2 or 3 rounds. Rest between rounds.',go:['Start training','#train']}
              : {id:'train',t:at(Math.round(len*.7)),n:hard?'Recover':'Walk and stretch',x:hard?'Hard work day. That counts as training. Eat, drink, stretch.':'Easy move. Short beats perfect.'},
    {id:'night',t:at(len-45),n:'Wind down',x:'Breathe, reset your head, pick tomorrow’s one win. Then phone down.',go:['Start wind-down','#wind']}
  ];
}
const isDone=(day,id)=>D(day,'done/'+id);
function nextStep(day){
  const s=steps(day), n=new Date(), wake=s[0].t, off=x=>((x-wake)%1440+1440)%1440;
  const now=off(n.getHours()*60+n.getMinutes()), len=((mins(P('bed','22:00'))-mins(P('wake','06:30')))+1440)%1440||960;
  if(now>=len) return null;
  const due=s.filter(x=>off(x.t)<=now);
  return due.reverse().find(x=>!isDone(day,x.id)) || s.find(x=>!isDone(day,x.id)) || null;
}

// ---------- shared pieces ----------
const ICON={today:'<circle cx="12" cy="12" r="9"/><path d="M8 12l3 3 5-6"/>',track:'<path d="M5 20v-7M12 20V5M19 20v-10"/>',train:'<path d="M3 10v4M6.5 7v10M17.5 7v10M21 10v4M6.5 12h11"/>',learn:'<path d="M12 6c-2-1.600-5-2-8-2v14c3 0 6 .4 8 2 2-1.600 5-2 8-2V4c-3 0-6 .4-8 2zM12 6v14"/>',me:'<circle cx="12" cy="8" r="4"/><path d="M4 21c.8-4 4-6 8-6s7.200 2 8 6"/>'};
const TABS=[['today','Today'],['track','Track'],['train','Train'],['learn','Learn'],['me','Me']];
let status='saved';
const ST={saved:'Saved',saving:'Saving…',offline:'Offline. Saved on this phone',error:'Not synced yet. Will retry'};
const head=(t,back)=>(back?`<a class="back noprint" href="#${back[0]}">‹ ${back[1]}</a>`:'')+`<div class="top"><h1 tabindex="-1">${t}</h1><span class="status noprint" id="st">${ST[status]}</span></div>`;
const seg=(name,label,opts,val,multi)=>`<fieldset class="seg"><legend>${label}</legend>${opts.map(([v,t])=>`<label><input type="${multi?'checkbox':'radio'}" name="${name}" value="${v}" ${(multi?(val||[]).map(String).includes(String(v)):String(val)===String(v))?'checked':''}><span>${t}</span></label>`).join('')}</fieldset>`;
const field=(name,label,attrs='',help='')=>`<label class="f"><span>${label}</span><input name="${name}" ${attrs}>${help?`<small>${help}</small>`:''}</label>`;
const hide=()=>get('s/hide',false);

// ---------- logged out ----------
const V={};
V.welcome=()=>`<div class="hero"><div><h1 tabindex="-1">Better Living, one step at a time.</h1><p>Water, food, movement, breath and sleep in one simple daily system. Open it, do the one thing it shows you, get on with your day.</p><div class="row"><a class="btn go" href="#signup">Create free account</a><a class="btn" href="#signin">Sign in</a></div></div></div>
<main><h2 style="margin-top:8px">What you get</h2>
<p><b>One next step.</b> Built around when you wake and sleep, shift work included.</p>
<p><b>Your own numbers.</b> Water, protein and energy worked out for your body, job and goal.</p>
<p><b>Quick tracking.</b> Tap to log food, water, sleep, mood and training. See what is changing.</p>
<p><b>Calm tools.</b> Guided breathing, a night wind-down, vitamins and pressure points.</p>
<p><b>Private.</b> Your logs are locked on your phone before they are saved. Nobody running this app can read them.</p>
<p class="small">For adults 18 and over. Learning and self-care only, not medical advice. <a href="#privacy">Privacy</a> · <a href="#help">Get help now</a></p></main>`;
V.signup=()=>`<main><a class="back" href="#welcome">‹ Back</a><h1 tabindex="-1">Create your account</h1><form data-form="signup" style="margin-top:18px">
${field('email','Email','type="email" autocomplete="username" required maxlength="200"','Double-check it. This is how you sign in.')}
${field('pw','Password','type="password" autocomplete="new-password" required minlength="10"','At least 10 characters. Three random words works well.')}
<label class="check"><input type="checkbox" name="adult" required><span>I am 18 or over</span></label>
<label class="check"><input type="checkbox" name="ok" required><span>I have read the <a href="#privacy">privacy page</a>, and I know this is not medical advice</span></label>
<p class="err" role="alert"></p><button class="btn go wide">Create account</button></form><p style="margin-top:18px">Already have one? <a href="#signin">Sign in</a></p></main>`;
V.signin=()=>`<main><a class="back" href="#welcome">‹ Back</a><h1 tabindex="-1">Sign in</h1><form data-form="signin" style="margin-top:18px">
${field('email','Email','type="email" autocomplete="username" required')}${field('pw','Password','type="password" autocomplete="current-password" required')}
<p class="err" role="alert"></p><button class="btn go wide">Sign in</button></form><p style="margin-top:18px"><a href="#recover">Forgot your password?</a></p><p>New here? <a href="#signup">Create an account</a></p></main>`;
V.recover=()=>`<main><a class="back" href="#signin">‹ Back</a><h1 tabindex="-1">Reset your password</h1><p class="muted" style="margin-top:12px">Use the recovery code you saved when you signed up. Your logs are locked, so without the code or your password nobody can open them, including us.</p><form data-form="recover">
${field('email','Email','type="email" autocomplete="username" required')}${field('code','Recovery code','autocomplete="off" autocapitalize="characters" spellcheck="false" required')}${field('pw','New password','type="password" autocomplete="new-password" required minlength="10"','At least 10 characters.')}
<p class="err" role="alert"></p><button class="btn go wide">Reset password</button></form></main>`;
V.privacy=()=>`<main>${head('Privacy',L.account()?['me','Me']:['welcome','Back'])}
<p><b>What we can see:</b> your email address, when you signed up, when you last synced, and how big your locked file is.</p>
<p><b>What we can’t see:</b> everything you log or type about yourself. It is encrypted on your device with a key only you have. We store the locked copy.</p>
<p><b>Where:</b> the database is in Sydney, run by Supabase. The app’s pages are served by Vercel. Those companies, and the network you use, see normal connection details such as your IP address. We keep a scrambled copy of the IP for up to about two days to stop abuse.</p>
<p><b>Speed checks:</b> Vercel Speed Insights measures how fast the app loads and responds, with your device and browser type and rough location. It can note which part of a page was slow, like a button. It never gets your logs or your email.</p>
<p><b>No ads, no ad trackers, no selling data.</b></p>
<p><b>Leaving:</b> in Me you can download everything, or delete your account. Deleting removes your account and locked file from the live database straight away.</p>
<p><b>Shared phone?</b> Sign out when you finish. While you are signed in, anyone who can unlock the phone can open the app.</p></main>`;
V.help=()=>`<main>${head('Get help now',L.account()?['me','Me']:['welcome','Back'])}<p>You do not need to be in crisis to call. In danger? Call 000.</p><ul class="links">${HELP.map(h=>`<li><a href="tel:${h[1].replace(/ /g,'')}"><span>${h[0]}: ${h[1]}<small>${h[2]}</small></span></a></li>`).join('')}</ul><p class="small">Australian numbers. Elsewhere, <a href="https://findahelpline.com" rel="noreferrer" target="_blank">findahelpline.com</a> lists local ones.</p></main>`;
let codeNow=null, codeNext='setup';
V.code=()=>codeNow?`<main><h1 tabindex="-1">Save your recovery code</h1><p style="margin-top:12px"><b>This is the only way back in if you forget your password.</b> It is shown once. Put it in your password manager, or write it down.</p><p class="code">${codeNow}</p><div class="row" style="margin-bottom:20px"><button class="btn" data-act="copycode">Copy</button><button class="btn" data-act="savecode">Save as file</button></div><form data-form="codeok"><label class="check"><input type="checkbox" required><span>I have saved my code</span></label><button class="btn go wide">Continue</button></form></main>`:'';

// ---------- setup ----------
const GOALS=[['lean','Lean out'],['muscle','Build muscle'],['energy','More energy'],['calm','Calm and sleep'],['steady','Stay steady']];
V.setup=()=>`<main><h1 tabindex="-1">${P('ready')?'Your details':'Set it up for you'}</h1><p class="muted" style="margin-top:10px">Only the times matter. The rest makes your numbers better, and you can skip it.</p><form data-form="setup">
${field('name','What should we call you?',`autocomplete="given-name" maxlength="40" value="${e(P('name',''))}"`)}
${seg('goal','Main goal',GOALS,P('goal','steady'))}
<div class="two">${field('wake','Wake up',`type="time" required value="${e(P('wake','06:30'))}"`)}${field('bed','Lights out',`type="time" required value="${e(P('bed','22:00'))}"`)}</div>
${seg('job','Your usual day',[['desk','Mostly sitting'],['feet','On my feet'],['hard','Hard physical work']],P('job','desk'))}
${seg('train','Strength days',[[1,'Mon'],[2,'Tue'],[3,'Wed'],[4,'Thu'],[5,'Fri'],[6,'Sat'],[0,'Sun']],P('train',[1,3,5]),true)}
<h2>For your numbers</h2>
${seg('sex','Body type for the maths',[['m','Male'],['f','Female'],['x','Skip']],P('sex','x'))}
<div class="two">${field('age','Age',`type="number" inputmode="numeric" min="18" max="110" value="${e(P('age',''))}"`)}${field('height','Height (cm)',`type="number" inputmode="decimal" min="120" max="230" step="any" value="${e(P('height',''))}"`)}</div>
${field('weight','Weight (kg)',`type="number" inputmode="decimal" min="35" max="300" step="any" value="${e(P('weight',''))}"`)}
<label class="check"><input type="checkbox" name="care" ${P('care')?'checked':''}><span>I’m pregnant, breastfeeding, or have a condition that affects what I eat or drink (kidney, heart, diabetes, eating disorder)</span></label>
<label class="check"><input type="checkbox" name="hide" ${hide()?'checked':''}><span>Hide food and weight numbers</span></label>
<p class="err" role="alert"></p><button class="btn go wide">Save</button></form></main>`;

// ---------- today ----------
V.today=()=>{
  const d=today(), n=nextStep(d), all=steps(d), done=all.filter(s=>isDone(d,s.id)).length, name=P('name');
  const win=D(d,'win'), week=[...Array(7)].map((_,i)=>shift(d,i-6)), showed=week.filter(x=>steps(x).some(s=>isDone(x,s.id))).length;
  return `<main>${head(name?'G’day, '+e(name):'Today')}
<section class="panel now" aria-live="polite">${n?`<span>Next step, ${clock(n.t)}</span><h2>${n.n}</h2><p>${n.x}</p><div class="row"><button class="btn go" data-act="done" data-arg="${n.id}">Done</button>${n.go?`<a class="btn" href="${n.go[1]}">${n.go[0]}</a>`:''}</div>`
 :done===all.length?`<h2>All five done.</h2><p>That is the whole list. Nothing else to chase today.</p>`:`<h2>Time to sleep</h2><p>Phone down. Two sniffs in, long hum out, slow. Missed steps don’t matter. Tomorrow starts fresh.</p>`}</section>
${win?`<div class="panel tip"><b>Today’s one win</b><p>${e(win)}</p><button class="btn sm" data-act="windone">${D(d,'windone')?'Got it ✓':'Got it'}</button></div>`
 :`<form data-form="win" class="panel tip"><label class="f" style="margin-bottom:10px"><span>Today’s one win</span><input name="win" maxlength="140" required placeholder="One thing that would make today good"></label><button class="btn sm">Set it</button></form>`}
<h2>Quick log</h2>${waterBox(d)}${proteinBox(d)}
<h2>Whole day</h2><ul class="steps">${all.map(s=>`<li><button data-act="done" data-arg="${s.id}" aria-pressed="${!!isDone(d,s.id)}"><span class="dot" aria-hidden="true">✓</span><b>${s.n}</b><time>${clock(s.t)}</time></button></li>`).join('')}</ul>
<label class="check" style="margin-top:16px"><input type="checkbox" data-change="hard" ${D(d,'hard')?'checked':''}><span>Hard physical day. Swap training for recovery</span></label>
<p class="muted">You showed up ${showed} of the last 7 days.</p></main>`;
};
const meter=(v,t)=>t?`<div class="meter" aria-hidden="true"><i style="width:${Math.min(100,v/t*100)}%"></i></div>`:'';
function waterBox(d){ const v=D(d,'water',0), t=targets().water; return `<div class="card"><div class="lead"><h3>Water</h3><span>${+(v/1000).toFixed(2)} L${P('care')?'':' of about '+t+' L'}</span></div>${meter(v/1000,P('care')?0:t)}<div class="row"><button class="btn sm" data-act="add" data-arg="water:250">+ 250 ml</button><button class="btn sm" data-act="add" data-arg="water:600">+ 600 ml</button><button class="btn sm" data-act="add" data-arg="water:-250" aria-label="Take off 250 millilitres">− 250</button></div></div>`; }
function proteinBox(d){ if(hide()) return ''; const v=D(d,'protein',0), t=targets().protein; return `<div class="card"><div class="lead"><h3>Protein</h3><span>${v} g${t?' of about '+t+' g':''}</span></div>${meter(v,t)}<div class="row"><button class="btn sm" data-act="add" data-arg="protein:10">+ 10</button><button class="btn sm" data-act="add" data-arg="protein:30">+ 30 serve</button><button class="btn sm" data-act="add" data-arg="protein:-10" aria-label="Take off 10 grams">− 10</button></div></div>`; }

// ---------- track ----------
let tday=null, metric='sleep', span=7, asTable=false;
const METRICS=()=>[['sleep','Sleep','h'],['water','Water','L'],...(hide()?[]:[['protein','Protein','g'],['weight','Weight','kg']]),['mood','Mood','/5'],['energy','Energy','/5']];
const val=(d,m)=>{ const v=D(d,m); return v==null?null:m==='water'?v/1000:v; };
function chart(){
  if(!METRICS().some(m=>m[0]===metric)) metric='sleep';
  const [,label,unit]=METRICS().find(m=>m[0]===metric), ds=[...Array(span)].map((_,i)=>shift(today(),i-span+1)), vs=ds.map(d=>val(d,metric)), has=vs.filter(v=>v!=null);
  if(!has.length) return `<p class="muted">Nothing logged for ${label.toLowerCase()} yet. Add one above and it shows up here.</p>`;
  const avg=has.reduce((a,b)=>a+b,0)/has.length, f=v=>+v.toFixed(metric==='water'?2:1)+(unit==='/5'?' out of 5':' '+unit), line=metric==='weight';
  const sum=`<p><b>Average ${f(avg)}</b> <span class="muted">from ${has.length} ${has.length===1?'day':'days'} logged</span></p>`;
  if(asTable) return sum+`<table><thead><tr><th>Day</th><th>${label}</th></tr></thead><tbody>${ds.map((d,i)=>vs[i]==null?'':`<tr><td>${nice(d,{weekday:'short',day:'numeric',month:'short'})}</td><td>${f(vs[i])}</td></tr>`).reverse().join('')}</tbody></table>`;
  const W=340,H=170,l=30,b=22,t=12, raw=Math.max(...has), lo=line?Math.floor(Math.min(...has)-1):0, step=[.5,1,2,5,10,20,25,50,100,200].find(s=>(raw-lo)/s<=4)||500, hi=unit==='/5'?5:Math.max(lo+step,Math.ceil((raw)/step)*step);
  const st=unit==='/5'?1:step, y=v=>t+(H-t-b)*(1-(v-lo)/(hi-lo)), sw=(W-l)/span, x=i=>l+sw*i+sw/2, bw=Math.min(24,sw-2);
  let g=''; for(let v=lo;v<=hi+1e-9;v+=st) g+=`<line x1="${l}" x2="${W}" y1="${y(v)}" y2="${y(v)}" stroke="var(--line)"/><text x="${l-6}" y="${y(v)+4}" text-anchor="end">${+v.toFixed(1)}</text>`;
  const ev=span===7?1:7;
  g+=ds.map((d,i)=>(span-1-i)%ev?'':`<text x="${x(i)}" y="${H-4}" text-anchor="middle">${nice(d,span===7?{weekday:'short'}:{day:'numeric',month:'short'})}</text>`).join('');
  const pts=vs.map((v,i)=>v==null?null:[x(i),y(v)]).filter(Boolean);
  if(line&&pts.length>1) g+=`<polyline points="${pts.map(p=>p.join()).join(' ')}" fill="none" stroke="var(--bar)" stroke-width="2"/>`;
  g+=vs.map((v,i)=>{ if(v==null) return ''; const txt=`${nice(ds[i],{weekday:'short',day:'numeric',month:'short'})}: ${f(v)}`, hh=H-b-y(v), r=Math.min(4,hh,bw/2);
    return `<rect class="hit" tabindex="0" role="img" aria-label="${txt}" data-read="${txt}" x="${x(i)-sw/2}" y="${t}" width="${sw}" height="${H-b-t}" fill="transparent"/>`+(line?`<circle cx="${x(i)}" cy="${y(v)}" r="4" fill="var(--bar)" stroke="var(--bg)" stroke-width="2" pointer-events="none"/>`:`<path pointer-events="none" d="M${x(i)-bw/2} ${H-b}v${-(hh-r)}q0 ${-r} ${r} ${-r}h${bw-2*r}q${r} 0 ${r} ${r}v${hh-r}z" fill="var(--bar)"/>`); }).join('');
  return sum+`<div class="chart"><svg viewBox="0 0 ${W} ${H}" role="group" aria-label="${label}, last ${span} days">${g}</svg></div><p class="read small" id="read">Tap a day to see it.</p>`;
}
V.track=()=>{
  const now=today(); if(!tday||tday>now) tday=now; const d=tday, low=D(d,'mood')===1;
  return `<main>${head('Track')}<div class="row" style="justify-content:space-between;margin-bottom:12px"><button class="btn sm" data-act="day" data-arg="-1" aria-label="Day before">‹</button><b>${d===now?'Today':nice(d)}</b><button class="btn sm" data-act="day" data-arg="1" aria-label="Day after" ${d===now?'disabled style="cursor:default"':''}>›</button></div>
${waterBox(d)}${proteinBox(d)}
<form data-live="${d}">${seg('mood','Mood',[[1,1],[2,2],[3,3],[4,4],[5,5]],D(d,'mood'))}<p class="small" style="margin-top:-8px">1 is rough, 5 is great</p>
${low?`<div class="panel warn"><b>Rough one. You don’t have to carry it alone.</b><p>Lifeline is there any time on <a href="tel:131114">13 11 14</a>. In danger, call <a href="tel:000">000</a>.</p><a class="btn sm" href="#help">More people to call</a></div>`:''}
${seg('energy','Energy',[[1,1],[2,2],[3,3],[4,4],[5,5]],D(d,'energy'))}
<div class="two">${field('sleep','Sleep (hours)',`type="number" inputmode="decimal" min="0" max="24" step="any" value="${e(D(d,'sleep',''))}"`)}${hide()?'':field('weight','Weight (kg)',`type="number" inputmode="decimal" min="35" max="300" step="any" value="${e(D(d,'weight',''))}"`)}</div>
<label class="f"><span>Note</span><textarea name="note" maxlength="1000" placeholder="Pain, symptoms, what helped">${e(D(d,'note',''))}</textarea></label></form>
<h2>What’s changing</h2><div class="two"><label class="f"><span>Show</span><select data-change="metric">${METRICS().map(m=>`<option value="${m[0]}" ${m[0]===metric?'selected':''}>${m[1]}</option>`).join('')}</select></label><label class="f"><span>Over</span><select data-change="span"><option value="7" ${span===7?'selected':''}>7 days</option><option value="30" ${span===30?'selected':''}>30 days</option></select></label></div>
<div id="chart">${chart()}</div><div class="row"><button class="btn sm" data-act="table">${asTable?'Show chart':'Show as table'}</button><a class="btn sm" href="#summary">Summary for my doctor</a></div></main>`;
};

// ---------- train ----------
let lift=null, restEnd=0;
const workouts=()=>keys('w/').map(k=>({k,...get(k)})).sort((a,b)=>b.at-a.at);
const dayPlan=()=>{ const t=today(), last=workouts().find(w=>w.day!==t), now=workouts().find(w=>w.day===t); return now?now.plan:last?.plan==='A'?'B':'A'; };
function advice(id){
  const prev=workouts().filter(w=>w.lift===id&&w.day!==today()); if(!prev.length) return 'First time. Start light and stop with 2 or 3 reps left in you.';
  const d=prev[0].day, best=prev.filter(w=>w.day===d).sort((a,b)=>b.kg-a.kg||b.reps-a.reps)[0], was=`Last time: ${best.kg?best.kg+' kg × ':''}${best.reps}.`;
  if(id==='plank'||id==='carry') return was+' Try a touch more if it felt good.';
  return was+(best.reps>=12?(best.kg?` Try ${best.kg+2.5} kg and drop back to 8 reps.`:' Try a harder version, or add some weight.'):` Try ${best.reps+1} reps if form stays clean.`);
}
V.train=()=>{
  const d=today(), p=dayPlan(), ids=DAYS_AB[p], sets=workouts().filter(w=>w.day===d), hist=[...new Set(workouts().map(w=>w.day))].filter(x=>x!==d).slice(0,10);
  if(!LIFTS[lift]) lift=ids.find(i=>!sets.some(s=>s.lift===i))||ids[0];
  const last=sets.find(s=>s.lift===lift)||workouts().find(s=>s.lift===lift);
  return `<main>${head('Train')}<p>Session ${p}: ${ids.map(i=>LIFTS[i][0].toLowerCase()).join(', ')}. 2 or 3 rounds. Warm up with an easy set first.</p>
<label class="f"><span>Exercise</span><select data-change="lift">${Object.entries(LIFTS).sort((a,b)=>ids.includes(b[0])-ids.includes(a[0])).map(([k,v])=>`<option value="${k}" ${k===lift?'selected':''}>${v[0]}${ids.includes(k)?' (today)':''}</option>`).join('')}</select></label>
<div class="panel soft"><p>${LIFTS[lift][1]}</p><p><b>${advice(lift)}</b></p></div>
<form data-form="set"><div class="two">${field('kg','Weight (kg)',`type="number" inputmode="decimal" min="0" max="500" step="any" value="${last?.kg||''}" placeholder="0 = body"`)}${field('reps',lift==='plank'?'Seconds':lift==='carry'?'Steps':'Reps',`type="number" inputmode="numeric" min="1" max="1000" required value="${last?.reps||''}"`)}</div><div class="row"><button class="btn go">Log set</button><button type="button" class="btn" data-act="rest" id="rest">Rest 90 sec</button></div></form>
<h2>Today’s sets</h2>${sets.length?`<table><tbody>${sets.map(s=>`<tr><td>${LIFTS[s.lift]?.[0]||''}</td><td>${s.kg?s.kg+' kg × ':''}${s.reps}</td><td style="text-align:right"><button class="btn sm" data-act="delset" data-arg="${e(s.k)}" aria-label="Remove this set">Remove</button></td></tr>`).join('')}</tbody></table><button class="btn green wide" style="margin-top:16px" data-act="trained">Finish session</button>`:'<p class="muted">None yet. One set still counts.</p>'}
<div class="panel warn" style="margin-top:18px"><p><b>Stop if it hurts.</b> Chest pain, faint, or can’t catch your breath: stop and call 000.</p></div>
${hist.length?`<h2>Past sessions</h2>${hist.map(x=>`<details><summary>${nice(x,{weekday:'short',day:'numeric',month:'short'})}</summary><p class="muted">${workouts().filter(w=>w.day===x).reverse().map(s=>`${LIFTS[s.lift]?.[0]} ${s.kg?s.kg+' kg × ':''}${s.reps}`).join('<br>')}</p></details>`).join('')}`:''}</main>`;
};

// ---------- breathing ----------
let br=null, bmode='hum', bmin=2, ctx;
const BR={hum:['Sniff, sniff, hum',[['Sniff in',1.2,1.1],['Sniff again',1.2,1.22],['Hum it out',6,.8],['Rest',2,.8]],'Two sniffs in through the nose. Then one long hum out.'],box:['Box breathing',[['Breathe in',4,1.22],['Hold',4,1.22],['Breathe out',4,.8],['Hold',4,.8]],'4 in, 4 hold, 4 out, 4 hold.'],slow:['Long exhale',[['Breathe in',4,1.22],['Breathe out',6,.8]],'4 in, 6 out. No holding. The gentlest one.']};
function stopBreath(msg){ if(br){ clearTimeout(br.t); try{br.o?.stop()}catch{} br.wake?.release?.().catch(()=>{}); br=null; } const r=$('#ring'); if(r){ r.style.transform=''; r.textContent=msg||'Ready?'; $('#bgo').textContent='Start'; } }
function startBreath(){
  const b=br={i:0,end:Date.now()+bmin*6e4}; $('#bgo').textContent='Stop';
  if(get('s/sound',true)) try{ ctx||=new AudioContext(); ctx.resume(); b.g=ctx.createGain(); b.g.gain.value=0; b.o=ctx.createOscillator(); b.o.connect(b.g).connect(ctx.destination); b.o.start(); }catch{}
  navigator.wakeLock?.request('screen').then(w=>{ if(br===b) b.wake=w; else w.release(); }).catch(()=>{});
  (function go(){
    if(br!==b) return; const list=BR[bmode][1], k=b.i%list.length; if(k===0&&Date.now()>=b.end) return stopBreath('Nice work');
    const [w,s,z]=list[k], r=$('#ring'); if(!r) return stopBreath();
    r.textContent=w; r.style.transitionDuration=s+'s'; r.style.transform=`scale(${z})`; navigator.vibrate?.(30);
    if(b.o){ const t=ctx.currentTime, quiet=/Hold|Rest/.test(w), out=/out/i.test(w); b.g.gain.cancelScheduledValues(t); b.g.gain.setTargetAtTime(quiet?0:.07,t,.15); b.o.frequency.setTargetAtTime(out?120:190,t,out?s/3:.2); if(!quiet) b.g.gain.setTargetAtTime(0,t+s-.4,.12); }
    b.i++; b.t=setTimeout(go,s*1000);
  })();
}
V.breath=()=>`<main>${head('Breathe',['today','Today'])}<div data-live="breath">${seg('bmode','Pick one',Object.entries(BR).map(([k,v])=>[k,v[0]]),bmode)}${seg('bmin','How long',[[1,'1 min'],[2,'2 min'],[5,'5 min']],bmin)}</div><p>${BR[bmode][2]}</p><div class="ring" id="ring" aria-live="polite">Ready?</div><button class="btn go wide" id="bgo" data-act="breath">Start</button><label class="check" style="margin-top:18px"><input type="checkbox" data-change="sound" ${get('s/sound',true)?'checked':''}><span>Sound guide</span></label><p class="small">Dizzy or tingly? Stop and breathe normally. Not while driving or in water. If you’re pregnant, or have a heart or lung condition, skip the holds and use Long exhale.</p></main>`;

// ---------- wind-down ----------
let ws=0;
const ANCHOR='Breathe in twice. Hum it out. Let it go. Your jaw is loose. Your shoulders are heavy. Your hands are heavy. Nothing needs fixing tonight. You are safe. You are steady. Heavy, and calm, and ready to sleep.';
V.wind=()=>{ const d=today(), S4=[
 ['Breathe first','Two minutes of box breathing. Or Long exhale if you don’t like holding.',`<a class="btn go" href="#breath">Open breathing</a>`],
 ['Reset your head','Name one hard moment. Then say the truer, steadier version.',`<form data-live="${d}"><label class="f"><span>What did I tell myself?</span><textarea name="hardbit" maxlength="500">${e(D(d,'hardbit',''))}</textarea></label><label class="f"><span>What else could be true?</span><textarea name="reframe" maxlength="500">${e(D(d,'reframe',''))}</textarea></label></form>`],
 ['Tomorrow’s one win','One thing. It will be waiting on your Today page.',`<form data-live="${shift(d,1)}"><label class="f"><span>Tomorrow’s win</span><input name="win" maxlength="140" value="${e(D(shift(d,1),'win',''))}"></label></form>`],
 ['Let the body go heavy','Lie down. Read it slow, or have it read to you. Never while driving.',`<div class="panel soft"><p>${ANCHOR}</p></div>${'speechSynthesis' in window?'<button class="btn" data-act="speak">Read it to me</button>':''}`]];
 const [t,x,b]=S4[ws]; return `<main>${head('Wind-down',['today','Today'])}<p class="muted">Step ${ws+1} of 4</p><h2 style="margin-top:0">${t}</h2><p>${x}</p>${b}<div class="row" style="margin-top:24px">${ws?'<button class="btn" data-act="wprev">Back</button>':''}<button class="btn green" data-act="wnext">${ws<3?'Next':'Done. Lights out'}</button></div></main>`; };

// ---------- learn ----------
const LEARN=[['vitamins','Vitamins','All 13, plus 4 that aren’t'],['fuel','Food and water','Your numbers and how to hit them'],['points','Pressure points','16 spots and where to press'],['mind','Mind and voice','Reframes, anchors, speaking clearly'],['hormones','Hormones and life stages','What moves them, when to get checked'],['ologies','The -ologies','Five pillars behind the system'],['space','The big picture','Light, time and everything connecting']];
V.learn=()=>`<main>${head('Learn')}<ul class="links"><li><a href="#breath"><span>Breathing<small>Three guided patterns</small></span></a></li><li><a href="#wind"><span>Night wind-down<small>Four guided steps</small></span></a></li>${LEARN.map(l=>`<li><a href="#${l[0]}"><span>${l[1]}<small>${l[2]}</small></span></a></li>`).join('')}</ul><p class="small">Learning and self-care only. Not diagnosis or treatment.</p></main>`;
let vq='', vf='all';
function vitList(){ const q=vq.toLowerCase(), r=VITS.filter(v=>(vf==='all'||(vf==='warn'?v.warn:v.t.includes(vf)))&&(v.n+v.s+v.job+v.food).toLowerCase().includes(q)); return r.map(v=>`<details><summary>${v.n}${v.warn?'&nbsp;<span class="err">watch the dose</span>':''}</summary><p>${v.job}</p>${v.warn?`<div class="panel warn">${v.warn}</div>`:''}<dl class="v"><dt>Food</dt><dd>${v.food}</dd><dt>Low signs</dt><dd>${v.def}</dd><dt>Each day</dt><dd>${v.rdi}</dd><dt>Upper limit</dt><dd>${v.ul}</dd></dl></details>`).join('')||'<p>No match. Try B12, D or folate.</p>'; }
V.vitamins=()=>`<main>${head('Vitamins',['learn','Learn'])}<p>Food first. If you already get enough, more does not make you stronger, faster or healthier.</p><label class="f"><span>Search</span><input type="search" id="vq" value="${e(vq)}" placeholder="B12, folate, eggs"></label><div data-live="vit">${seg('vf','Show',[['all','All'],['b','B group'],['fat','A D E K'],['warn','Watch the dose']],vf)}</div><div id="vits">${vitList()}</div><div class="panel warn" style="margin-top:18px"><h3>B6 rules are changing</h3><p>From 1 June 2027, Australian products over 50 mg a day need a pharmacist. The TGA says nerve damage can’t be ruled out below 50 mg either. Check multivitamins, magnesium and energy drinks, because it adds up.</p><p><a href="https://www.tga.gov.au/news/safety-updates/medicines-containing-vitamin-b6-pyridoxine-pyridoxal-or-pyridoxamine" target="_blank" rel="noreferrer">Read the TGA notice</a></p></div><p class="small">Australian adult guide amounts. Pregnancy, breastfeeding, age and health conditions change them.</p></main>`;
V.fuel=()=>{ const t=targets(), own=P('own',{}); return `<main>${head('Food and water',['learn','Learn'])}${t.note?`<div class="panel tip">${t.note}</div>`:''}
${hide()?'<p>Numbers are hidden. Turn them back on in Me, Your details.</p>':`<table><tbody><tr><td>Water</td><td><b>${P('care')?'Ask your doctor or midwife':'about '+t.water+' L a day'}</b></td></tr><tr><td>Protein</td><td><b>${t.protein?'about '+t.protein+' g':P('care')?'—':'<a href="#setup">Add height and weight</a>'}</b></td></tr><tr><td>Energy</td><td><b>${t.kj?'about '+t.kj.toLocaleString('en-AU')+' kJ':P('care')?'—':'<a href="#setup">Add your details</a>'}</b></td></tr></tbody></table><p class="small" style="margin-top:10px">Estimates from a standard formula (Mifflin-St Jeor). Yours could be 10% or more either side. Go by energy, sleep and how clothes fit over a few weeks.</p>
<details><summary>Use my own numbers</summary><form data-form="own">${field('water','Water (L)',`type="number" inputmode="decimal" step="any" min="1" max="8" value="${e(own.water||'')}"`)}${field('protein','Protein (g)',`type="number" inputmode="numeric" min="30" max="350" value="${e(own.protein||'')}"`)}${field('kj','Energy (kJ)',`type="number" inputmode="numeric" min="5000" max="30000" value="${e(own.kj||'')}"`,'Leave any blank to use ours.')}<button class="btn green">Save</button></form></details>`}
<h2>Make it easy</h2><p><b>Protein first.</b> Eggs, meat, fish, dairy, tofu or legumes at every meal. A palm-size serve of meat is roughly 25 to 30 g.</p><p><b>Carbs around work and training.</b> That is when you use them.</p><p><b>Sip, don’t flood.</b> Drink through the day. Sweating hard for hours? Add salty food or electrolytes, because litres of plain water fast can make you sick.</p><p><b>In the heat:</b> headache, cramps or feeling sick means stop, shade and drink. Confused or collapsed means call 000.</p><p><b>Sleep is training.</b> Same wake time most days.</p></main>`; };
V.points=()=>`<main>${head('Pressure points',['learn','Learn'])}<p>Press firm but comfortable for 30 to 60 seconds each side. Breathe slow. People use these for comfort. The evidence is mixed, so treat it as self-massage, not treatment.</p><div class="panel warn"><p><b>Chest pain, tightness, fainting or trouble breathing is not a pressure point job.</b> Call 000.</p></div>${SEQS.map(s=>`<div class="card"><h3>${s[0]}</h3><p>${s[1]}</p></div>`).join('')}<h2>All 16</h2><table><thead><tr><th>Point</th><th>Where</th><th>People use it for</th></tr></thead><tbody>${POINTS.map(p=>`<tr><td><b>${p[0]}</b><br><span class="small">${p[1]}</span></td><td>${p[2]}</td><td>${p[3]}${p[4]?'<br><span class="err small">Skip if pregnant</span>':''}</td></tr>`).join('')}</tbody></table></main>`;
V.mind=()=>`<main>${head('Mind and voice',['learn','Learn'])}<h2 style="margin-top:0">Three-step reframe</h2><p><b>Catch it.</b> What did I just tell myself?</p><p><b>Challenge it.</b> Is it 100% true? What else could it mean?</p><p><b>Choose it.</b> Say the truer, steadier line out loud.</p><a class="btn sm" href="#wind">Do it in the wind-down</a><h2>Anchor lines</h2><p>Pick one. Say it on a slow breath out, at the same time each night.</p><div class="panel soft"><p>Steady and sovereign.</p><p>In twice, hum it out, let it go.</p><p>Safe, heavy, sleepy.</p></div><h2>Speak clearly, 5 minutes a day</h2><ol><li>Slow down by about a fifth.</li><li>Finish every word.</li><li>Drop your tone at the end of a statement.</li><li>Pause before the key word.</li><li>Record 60 seconds. Listen once. Fix one thing.</li></ol><p class="small">Skip deep relaxation and hypnosis audio if you have had psychosis or seizures, unless your doctor is on board.</p></main>`;
V.hormones=()=>`<main>${head('Hormones and life stages',['learn','Learn'])}<p>Sleep, stress, food, training and light all move your hormones. They push back on energy, mood, muscle and sleep. The daily steps work on the parts you control.</p>
<details><summary>Periods</summary><p>Energy, sleep and appetite can shift through a cycle. Log mood and energy for two or three months and look for your own pattern. See a doctor for very heavy bleeding, pain that stops you doing things, or periods that stop.</p></details>
<details><summary>Perimenopause</summary><p>Usually the 40s. Periods change, and sleep, mood and temperature can go up and down. Treatments exist, including hormone therapy. You don’t have to wait until it is unbearable.</p></details>
<details><summary>After menopause</summary><p>Bone and heart health matter more from here. Strength work, protein, calcium and vitamin D help. <b>Any bleeding after menopause needs a doctor’s check.</b></p></details>
<details><summary>Men</summary><p>Testosterone drops slowly with age. Poor sleep, heavy drinking and extra weight can drop it faster. Low drive, low mood or trouble with erections is worth a GP visit, since it can be an early sign of heart trouble too.</p></details>
<details><summary>When to get checked</summary><p>Tired for weeks, losing weight without trying, always thirsty, always hot or cold, or a low mood that won’t lift. Take your summary with you.</p></details><a class="btn" style="margin-top:16px" href="#summary">Make a doctor summary</a></main>`;
V.ologies=()=>`<main>${head('The -ologies',['learn','Learn'])}${OLOGIES.map((o,i)=>`<div class="card"><h3>${i+1}. ${o[0]}</h3><p>${o[1]}</p><p class="muted">${o[2]}</p></div>`).join('')}<p>One system. Body, mind, voice and day, all connected.</p></main>`;
V.space=()=>`<main>${head('The big picture',['learn','Learn'])}<h3>We are small, and capable</h3><p>People and machines leave the planet because someone worked through steady, step-by-step systems. Same method as your day.</p><h3>Light sets your clock</h3><p>Bright light in the morning and dim light at night keep sleep on time. Astronauts see about 16 sunrises a day, so the space station uses timed lighting to help them sleep.</p><h3>Everything connects</h3><p>Body, mind, family, environment, universe. Change one small part and the rest moves with it.</p></main>`;

// ---------- me ----------
let install=null; addEventListener('beforeinstallprompt',x=>{ x.preventDefault(); install=x; if(route()==='me') draw(); });
const standalone=()=>matchMedia('(display-mode: standalone)').matches||navigator.standalone;
V.me=()=>`<main>${head('Me')}<p class="muted">${e(L.account().email)}</p><ul class="links">
<li><a href="#setup"><span>Your details<small>Goal, times, body, hide numbers</small></span></a></li>
<li><button data-act="share"><span>Share the app<small>Send a mate the link. They see none of your logs</small></span></button></li>
${standalone()?'':`<li><button data-act="install"><span>Put it on your home screen<small>Opens like an app, works with no signal</small></span></button></li>`}
<li><button data-act="ics"><span>Add reminders to my calendar<small>Wake, training and wind-down, with alerts</small></span></button></li>
<li><a href="#summary"><span>Summary for my doctor<small>Print it or save as PDF</small></span></a></li>
<li><a href="#help"><span>Get help now<small>People to call, day or night</small></span></a></li></ul>
<h2>Look</h2><div data-live="look">${seg('theme','Colours',[['auto','Match phone'],['light','Light'],['dark','Dark']],get('s/theme','auto'))}</div><label class="check"><input type="checkbox" data-change="easy" ${get('s/easy')?'checked':''}><span>Easy-read text: bigger, with more space</span></label>
<h2>Account</h2><ul class="links"><li><a href="#password"><span>Change password</span></a></li><li><a href="#newcode"><span>New recovery code<small>Replaces your old one</small></span></a></li><li><button data-act="export"><span>Download my data</span></button></li><li><a href="#privacy"><span>Privacy</span></a></li></ul>
<div class="row" style="margin-top:20px"><button class="btn" data-act="signout">Sign out</button><a class="btn bad" href="#delete">Delete account</a></div><p class="small" style="margin-top:22px">Learning and self-care only. Not medical advice, diagnosis or treatment.</p></main>`;
const pwf=(n,l)=>field(n,l,`type="password" required ${n==='next'?'minlength="10" autocomplete="new-password"':'autocomplete="current-password"'}`,n==='next'?'At least 10 characters.':'');
V.password=()=>`<main>${head('Change password',['me','Me'])}<p>This signs you out on your other devices.</p><form data-form="password">${pwf('pw','Password now')}${pwf('next','New password')}<p class="err" role="alert"></p><button class="btn go wide">Change it</button></form></main>`;
V.newcode=()=>`<main>${head('New recovery code',['me','Me'])}<p>Your old code stops working.</p><form data-form="newcode">${pwf('pw','Password')}<p class="err" role="alert"></p><button class="btn go wide">Make new code</button></form></main>`;
V.delete=()=>`<main>${head('Delete account',['me','Me'])}<div class="panel warn"><p><b>This removes your account and every log for good.</b> It can’t be undone. Download your data first if you want a copy.</p></div><form data-form="delete">${pwf('pw','Password')}<label class="check"><input type="checkbox" required><span>Yes, delete everything</span></label><p class="err" role="alert"></p><button class="btn bad wide">Delete my account</button></form></main>`;
let sspan=30;
V.summary=()=>{ const ds=[...Array(sspan)].map((_,i)=>shift(today(),-i)), avg=k=>{ const v=ds.map(d=>val(d,k)).filter(x=>x!=null); return v.length?[(v.reduce((a,b)=>a+b,0)/v.length).toFixed(1),Math.min(...v),Math.max(...v),v.length]:null; };
 const notes=ds.filter(d=>D(d,'note')), tr=new Set(workouts().filter(w=>ds.includes(w.day)).map(w=>w.day)).size;
 return `<main>${head('Health summary',['track','Track'])}<p>${P('name')?e(P('name'))+', ':''}${nice(ds.at(-1),{day:'numeric',month:'short',year:'numeric'})} to ${nice(ds[0],{day:'numeric',month:'short',year:'numeric'})}. Self-recorded.</p><label class="f noprint"><span>Cover</span><select data-change="sspan">${[14,30,90].map(n=>`<option ${n===sspan?'selected':''} value="${n}">${n} days</option>`).join('')}</select></label>
<table><thead><tr><th></th><th>Average</th><th>Range</th><th>Days logged</th></tr></thead><tbody>${METRICS().map(m=>{ const a=avg(m[0]); return `<tr><td>${m[1]}</td>${a?`<td>${a[0]} ${m[2]}</td><td>${a[1]} – ${a[2]}</td><td>${a[3]}</td>`:'<td colspan="3" class="muted">Not logged</td>'}</tr>`; }).join('')}<tr><td>Training</td><td colspan="3">${tr} ${tr===1?'day':'days'}</td></tr></tbody></table>
<h2>What I want to ask</h2><form data-live="q"><label class="f"><span class="noprint">Write your questions before you go</span><textarea name="questions" maxlength="2000" rows="4">${e(get('s/questions',''))}</textarea></label></form><h2>Notes</h2>${notes.length?notes.map(d=>`<p><b>${nice(d,{day:'numeric',month:'short'})}:</b> ${e(D(d,'note'))}</p>`).join(''):'<p class="muted">No notes in this time.</p>'}<button class="btn green noprint" data-act="print">Print or save as PDF</button></main>`; };

// ---------- drawing ----------
const OUT=['welcome','signup','signin','recover','privacy','help'];
const route=()=>location.hash.slice(1)||'';
function where(){ const r=route(); if(codeNow) return 'code'; if(!L.account()) return OUT.includes(r)?r:'welcome'; if(!P('ready')&&!['privacy','help'].includes(r)) return 'setup'; return V[r]&&!['code','welcome','signup','signin','recover'].includes(r)?r:'today'; }
let shown=null;
function look(){ const t=get('s/theme','auto'), r=document.documentElement; r.toggleAttribute('data-dark',t==='dark'||(t==='auto'&&matchMedia('(prefers-color-scheme:dark)').matches)); r.toggleAttribute('data-easy',!!get('s/easy')); }
function draw(){
  const r=where(), same=r===shown, a=document.activeElement, inp=app.contains(a)&&a!==document.body?a:null;
  const sel=inp&&same?(inp.dataset.act?`[data-act="${inp.dataset.act}"]`+(inp.dataset.arg?`[data-arg="${CSS.escape(inp.dataset.arg)}"]`:''):inp.dataset.change?`[data-change="${inp.dataset.change}"]`:inp.name?`[name="${inp.name}"]`+(inp.type==='radio'?`[value="${inp.value}"]`:''):null):null;
  if(!same||r==='breath'){ stopBreath(); speechSynthesis?.cancel?.(); }
  if(!same&&r==='track') tday=today(); if(!same&&shown&&r==='wind'&&shown!=='breath') ws=0;
  shown=r; look(); const inside=!!L.account()&&r!=='code'&&P('ready');
  const open=same?[...app.querySelectorAll('details')].map(d=>d.open):[];
  app.className=inside?'':'out';
  const tab=TABS.some(t=>t[0]===r)?r:LEARN.some(l=>l[0]===r)?'learn':['summary'].includes(r)?'track':['breath','wind'].includes(r)?'today':'me';
  app.innerHTML=V[r]()+(inside?`<nav class="tabs" aria-label="Main"><div>${TABS.map(([k,n])=>`<a href="#${k}" ${k===tab?'aria-current="page"':''}><svg viewBox="0 0 24 24" aria-hidden="true">${ICON[k]}</svg>${n}</a>`).join('')}</div></nav>`:'');
  if(same) app.querySelectorAll('details').forEach((d,i)=>d.open=!!open[i]);
  if(sel) $(sel,app)?.focus({preventScroll:true});
  if(!same){ scrollTo(0,0); $('h1',app)?.focus({preventScroll:true}); document.title=(r==='welcome'?'':($('h1',app)?.textContent||'')+' · ')+'Better Living'; }
}
const typing=()=>{ const a=document.activeElement; return app.contains(a)&&(/TEXTAREA|SELECT/.test(a.tagName)||(a.tagName==='INPUT'&&!/radio|checkbox/.test(a.type))); };

// Never redraw over something half typed or still working.
const busy=()=>typing()||!!br||!!codeNow||['password','newcode','delete','setup'].includes(shown)||[...app.querySelectorAll('form input,form textarea')].some(i=>!/radio|checkbox/.test(i.type)&&i.value!==i.defaultValue);

// ---------- actions ----------
function save(name,text,type){ const u=URL.createObjectURL(new Blob([text],{type})), a=Object.assign(document.createElement('a'),{href:u,download:name}); a.click(); setTimeout(()=>URL.revokeObjectURL(u),5e3); }
function ics(){
  const pad=n=>String(n).padStart(2,'0'), d=toDate(today()), day=d.getFullYear()+pad(d.getMonth()+1)+pad(d.getDate()), DN=['SU','MO','TU','WE','TH','FR','SA'], s=steps(today()), T=P('train',[]);
  const stamp=new Date().toISOString().replace(/[-:]|\.\d+/g,'');
  const ev=(id,t,n,x,rule,start=day)=>{ t=(t%1440+1440)%1440; return ['BEGIN:VEVENT',`UID:${id}@better-living`,`DTSTAMP:${stamp}`,`DTSTART:${start}T${pad(Math.floor(t/60))}${pad(t%60)}00`,'DURATION:PT10M','RRULE:'+rule,'SUMMARY:'+n,'DESCRIPTION:'+x,'TRANSP:TRANSPARENT','BEGIN:VALARM','ACTION:DISPLAY','DESCRIPTION:'+n,'TRIGGER:PT0M','END:VALARM','END:VEVENT']; };
  let first=today(); while(T.length&&!T.includes(toDate(first).getDay())) first=shift(first,1);
  const L1=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Better Living//EN',...ev('wake',s[0].t,'Better Living: wake up right','Water\\, daylight\\, protein.','FREQ=DAILY'),...(T.length?ev('train',s[3].t,'Better Living: train','Short and steady.','FREQ=WEEKLY;BYDAY='+T.map(i=>DN[i]).join(),first.replace(/-/g,'')):[]),...ev('night',s[4].t,'Better Living: wind down','Breathe\\, reset\\, phone down.','FREQ=DAILY'),'END:VCALENDAR'];
  save('better-living-reminders.ics',L1.join('\r\n')+'\r\n','text/calendar'); toast('Open the file to add the reminders');
}
let restT;
const ACT={
  done(id){ const d=today(), v=!isDone(d,id); setD(d,'done/'+id,v); if(v) navigator.vibrate?.(20); draw(); },
  windone(){ const d=today(); setD(d,'windone',!D(d,'windone')); draw(); },
  add(a){ const [k,n]=a.split(':'), d=shown==='track'?tday:today(); setD(d,k,Math.min(k==='water'?15000:600,Math.max(0,D(d,k,0)+ +n))); draw(); },
  day(n){ const x=shift(tday,+n); if(x<=today()) tday=x; draw(); },
  table(){ asTable=!asTable; draw(); },
  breath(){ br?stopBreath():startBreath(); },
  wnext(){ if(ws<3){ ws++; draw(); scrollTo(0,0); } else { setD(today(),'done/night',true); ws=0; location.hash='today'; } },
  wprev(){ ws--; draw(); },
  speak(){ speechSynthesis.cancel(); const u=new SpeechSynthesisUtterance(ANCHOR); u.lang='en-AU'; u.rate=.75; u.pitch=.9; speechSynthesis.speak(u); },
  rest(){ clearInterval(restT); restEnd=Date.now()+9e4; restT=setInterval(tickRest,250); tickRest(); },
  delset(k){ set(k,null); draw(); },
  trained(){ setD(today(),'done/train',true); toast('Session done. Eat and drink'); location.hash='today'; },
  async share(){ const s={title:'Better Living',text:'One simple daily system. One step at a time.',url:location.origin}; try{ if(navigator.share) await navigator.share(s); else { await navigator.clipboard.writeText(s.url); toast('Link copied'); } }catch(x){ if(x.name!=='AbortError') toast(s.url); } },
  async install(){ if(install){ install.prompt(); await install.userChoice; install=null; draw(); } else toast(/iPhone|iPad/.test(navigator.userAgent)?'In Safari: Share, then Add to Home Screen':'In your browser menu: Install app'); },
  ics, print:()=>print(),
  export(){ save('better-living-data.json',JSON.stringify({app:'Better Living',exported:new Date().toISOString(),data:L.dump()},null,2),'application/json'); },
  async signout(){ if(await L.unsaved()&&!confirm('Some changes have not synced yet. Sign out and lose them?')) return; await L.signOut(); location.hash='welcome'; draw(); },
  async copycode(){ try{ await navigator.clipboard.writeText(codeNow); toast('Copied'); }catch{ toast('Press and hold the code to copy'); } },
  savecode(){ save('better-living-recovery-code.txt','Better Living recovery code\nAccount: '+L.account().email+'\n\n'+codeNow+'\n\nKeep this private. It can reset your password.\n','text/plain'); }
};
function tickRest(){ const left=Math.ceil((restEnd-Date.now())/1000), b=$('#rest'); if(left<=0){ clearInterval(restT); navigator.vibrate?.([200,100,200]); if(b) b.textContent='Rest 90 sec'; toast('Rest is up. Next set'); } else if(b) b.textContent='Resting '+left+'s'; }
const MSG={slow:'That took too long. It may still have worked, so try signing in with the new details first.',offline:'No internet connection. Try again when you’re back on.',bad_login:'That email and password don’t match.',email_taken:'That email already has an account. Sign in instead.',bad_email:'Check the email address.',bad_recovery:'That email and code don’t match. Check each character.',bad_password:'That password isn’t right.',slow_down:'Too many tries. Wait an hour and try again.',adults_only:'This app is for adults 18 and over.',signed_out:'You’ve been signed out. Sign in again.'};
const FORMS={
  async signup(f){ codeNow=await L.signUp(f.email,f.pw,!!f.adult); codeNext='setup'; },
  async signin(f){ await L.signIn(f.email,f.pw); location.hash='today'; },
  async recover(f){ codeNow=await L.recover(f.email,f.code,f.pw); codeNext='today'; },
  codeok(){ codeNow=null; location.hash=codeNext; },
  setup(f,el){ const fd=new FormData(el), first=!P('ready');
    for(const k of ['goal','wake','bed','job','sex']) set('p/'+k,f[k]); set('p/name',f.name.trim()); set('p/train',fd.getAll('train').map(Number));
    set('p/age',num(f.age,18,110)); set('p/height',num(f.height,120,230)); const w=num(f.weight,35,300); if(w&&w!==P('weight')) setD(today(),'weight',w); set('p/weight',w);
    set('p/care',!!f.care); set('s/hide',!!f.hide); set('p/ready',true); if(!first) toast('Saved'); location.hash=first?'today':'me'; },
  win(f){ setD(today(),'win',f.win.trim()); },
  own(f){ set('p/own',{water:num(f.water,1,8),protein:num(f.protein,30,350),kj:num(f.kj,5000,30000)}); toast('Saved'); },
  set(f){ const now=Date.now(); set('w/'+now.toString(36)+Math.random().toString(36).slice(2,6),{at:now,day:today(),plan:dayPlan(),lift,kg:num(f.kg,0,500)||0,reps:num(f.reps,1,1000)}); ACT.rest(); },
  async password(f){ await L.changePassword(f.pw,f.next); toast('Password changed'); location.hash='me'; },
  async newcode(f){ codeNow=await L.newRecovery(f.pw); codeNext='me'; },
  async delete(f){ await L.deleteAccount(f.pw); toast('Account deleted'); location.hash='welcome'; }
};
app.addEventListener('click',x=>{ const b=x.target.closest('[data-act]'); if(b) ACT[b.dataset.act](b.dataset.arg); const h=x.target.closest('[data-read]'); if(h) $('#read').textContent=h.dataset.read; });
for(const t of ['mouseover','focusin']) app.addEventListener(t,x=>{ const h=x.target.closest?.('[data-read]'); if(h&&$('#read')) $('#read').textContent=h.dataset.read; });
app.addEventListener('submit',async x=>{ x.preventDefault(); const el=x.target, k=el.dataset.form; if(!k) return; const b=$('button:not([type=button])',el), er=$('.err',el), was=b.textContent; if(b.disabled) return;
  const f=Object.fromEntries(new FormData(el)), slow=['signup','signin','recover','password','newcode','delete'].includes(k);
  if(slow){ b.disabled=true; b.textContent='Working…'; if(er) er.textContent=''; }
  try{ await FORMS[k](f,el); draw(); }catch(y){ if(!MSG[y.message]) console.error(y); if(er) er.textContent=MSG[y.message]||'Something went wrong at our end. Try again in a minute.'; else toast('Something went wrong'); b.disabled=false; b.textContent=was; } });
const live=x=>{ const w=x.target.closest('[data-live]'), k=x.target.name, v=x.target.value; if(!w||!k) return false; const l=w.dataset.live;
  if(l==='breath'){ if(k==='bmode') bmode=v; else bmin=+v; } else if(l==='vit') vf=v; else if(l==='look') set('s/theme',v); else if(l==='q'){ set('s/questions',v); x.target.defaultValue=v; return true; }
  else { if(['mood','energy'].includes(k)) setD(l,k,+v); else if(['sleep','weight'].includes(k)){ const n=k==='sleep'?num(v,0,24):num(v,35,300); setD(l,k,n); if(k==='weight'&&n&&l===today()) set('p/weight',n); x.target.defaultValue=x.target.value; $('#chart').innerHTML=chart(); return true; } else { setD(l,k,v.trim()||null); x.target.defaultValue=v; return true; } }
  draw(); return true; };
app.addEventListener('change',x=>{ if(live(x)) return; const t=x.target, v=t.value; switch(t.dataset.change){ case 'hard': setD(today(),'hard',t.checked); break; case 'metric': metric=v; break; case 'span': span=+v; break; case 'sspan': sspan=+v; break; case 'lift': lift=v; break; case 'sound': set('s/sound',t.checked); return; case 'easy': set('s/easy',t.checked); break; default: return; } draw(); });
app.addEventListener('input',x=>{ if(x.target.id==='vq'){ vq=x.target.value; $('#vits').innerHTML=vitList(); } });
addEventListener('hashchange',()=>{ if(codeNow&&shown==='code') return; draw(); });
matchMedia('(prefers-color-scheme:dark)').addEventListener('change',look);
L.listen(s=>{ status=s; const n=$('#st'); if(n) n.textContent=ST[s]; },()=>{ if(!busy()) draw(); },async()=>{ await L.signOut(); location.hash='signin'; draw(); toast(MSG.signed_out); });
let lastKey=''; setInterval(()=>{ if(shown!=='today') return; const k=today()+(nextStep(today())?.id||''); if(k!==lastKey){ if(busy()) return; lastKey=k; draw(); } },30000);
if('serviceWorker' in navigator&&!window.BL_API) navigator.serviceWorker.register('/sw.js').catch(()=>{});
(async()=>{ try{ if(await L.resume()) setTimeout(L.sync,0); }catch(x){ console.error(x); } draw(); })();
