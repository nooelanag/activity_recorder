import{load,save}from'./store.js';import{STATS,streaks,day,since}from'./stats.js';
const db=load(),$=s=>document.querySelector(s);
let tab='home',filter='all',period='month',openId=null,editing=null;
const esc=s=>String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const done=()=>db.activities.filter(a=>a.status==='done').sort((a,b)=>b.date.localeCompare(a.date));
const find=id=>db.activities.find(a=>a.id===id),exo=id=>db.exercises.find(e=>e.id===id);
const commit=()=>{save(db);render()};
const btn=(act,label,id='',cls='')=>`<button data-act="${act}" data-id="${id}" class="${cls}">${label}</button>`;
const field=(label,name,attrs='',value='')=>`<label>${label}<input name="${name}" ${attrs} value="${esc(value)}"></label>`;
const setText=(s,m)=>m==='weight'?`${s.kg} kg × ${s.reps}`:m==='reps'?`${s.reps} reps`:`${s.sec} s`;
function ask(html,ok='Save'){return new Promise(res=>{const d=$('#dlg');d.returnValue='';
 d.innerHTML=`<form method="dialog">${html}<button class="pri wide" value="ok">${ok}</button></form><form method="dialog"><button class="wide">Back</button></form>`;
 d.onclose=()=>res(d.returnValue==='ok'?Object.fromEntries(new FormData(d.querySelector('form'))):null);d.showModal()})}
// A day change completes unfinished workouts that have sets; empty ones are dropped.
function rollover(){const old=a=>a.status!=='done'&&a.date<day();if(!db.activities.some(old))return;
 db.activities=db.activities.filter(a=>!old(a)||a.items.length);
 db.activities.forEach(a=>{if(old(a)){a.status='done';a.name||='Strength session';if(editing===a.id)editing=null}});save(db)}
const card=a=>`<div class="card" data-act="open" data-id="${a.id}"><b>${esc(a.name)}</b><div class="mut">${a.date} · ${a.type==='run'?`Running · ${a.km} km${a.min?` · ${a.min} min`:''} · Manual`:`Strength · ${a.items.length} exercises · ${a.items.reduce((n,i)=>n+i.sets.length,0)} sets`}</div>
${openId===a.id?a.items?.map(i=>`<p>${esc(i.name)}<br><span class="mut">${i.sets.map(s=>setText(s,i.measure)).join(', ')}</span></p>`).join('')||'':''}
${openId===a.id?`<div class="row">${btn('edit','Edit',a.id)}${btn('del','Delete',a.id)}</div>`:''}</div>`;
const tile=(k,l)=>STATS[k]?`<div class="card"><div class="mut">${STATS[k][0]}</div><div class="big">${STATS[k][1](l,done())}</div></div>`:'';
function calendar(){const s=new Set(done().map(a=>a.date)),n=new Date(),y=n.getFullYear(),m=n.getMonth();
 let h='MTWTFSS'.split('').map(x=>`<b>${x}</b>`).join('')+'<i></i>'.repeat((new Date(y,m,1).getDay()+6)%7);
 for(let i=1;i<=new Date(y,m+1,0).getDate();i++){const k=day(new Date(y,m,i));h+=`<span class="${s.has(k)?'on':''} ${k===day()?'now':''}">${i}</span>`}
 return`<div class="mut">${n.toLocaleDateString('en',{month:'long',year:'numeric'})}</div><div class="cal">${h}</div>`}
const views={
home:()=>`<h1>Show up.</h1><div class="card"><span class="big">${streaks(done()).cur}</span> day streak${calendar()}</div>
${db.activities.filter(a=>a.status==='paused').map(a=>`<div class="card"><b>${esc(a.name)}</b><div class="mut">Paused ${a.paused}</div>${btn('resume','Resume',a.id,'pri wide')}</div>`).join('')}
<h2 data-act="tab" data-id="stats">Statistics</h2><div class="scroll">${db.favorites.map(k=>tile(k,done())).join('')}</div>${btn('tab','Activity history','history','wide')}`,
history:()=>`<h1>Activities</h1><div class="row">${[['all','All'],['run','Running'],['strength','Strength']].map(([k,v])=>btn('filter',v,k,filter===k?'pri':'')).join('')}</div><br>${done().filter(a=>filter==='all'||a.type===filter).map(card).join('')||'<p class="mut">Nothing here yet. Tap + to log an activity.</p>'}`,
add:()=>`<h1>Add activity</h1>${btn('run','Log a run','','pri wide')}${btn('strength','Log strength training','','wide')}`,
workout:()=>{const w=find(editing);if(!w)return views.add();return`<h1>Log strength</h1>${w.items.map((i,x)=>`<div class="card"><b>${esc(i.name)}</b>${i.sets.map((s,y)=>`<div class="row"><span>Set ${y+1}: ${setText(s,i.measure)}</span><span>${btn('set','Edit',`${x}:${y}`)} ${btn('rmset','✕',`${x}:${y}`)}</span></div>`).join('')}</div>`).join('')}
<h2>Exercises</h2>${db.exercises.filter(e=>e.active).map(e=>`<div class="row card">${esc(e.name)}${btn('newset','+',e.id,'pri')}</div>`).join('')}
${btn('finish','Save workout','','pri wide')}${w.status==='done'?'':btn('pause','Pause workout','','wide')+btn('cancel','Cancel workout','','wide')}`},
stats:()=>{const l=done().filter(a=>a.date>=since(period)),by={};l.forEach(a=>a.items?.forEach(i=>{const t=by[i.name]||={n:0,reps:0,max:0};t.n++;i.sets.forEach(s=>{t.reps+=+s.reps||0;t.max=Math.max(t.max,+s.kg||0)})}));
 return`<h1>Statistics</h1><div class="row">${['week','month','year','all'].map(p=>btn('period',p,p,period===p?'pri':'')).join('')}</div><br>${Object.keys(STATS).map(k=>tile(k,l)).join('')}<h2>Exercises</h2>${Object.entries(by).sort((a,b)=>b[1].n-a[1].n).map(([n,t])=>`<div class="card"><b>${esc(n)}</b><div class="mut">${t.n} sessions · ${t.reps} reps${t.max?` · best ${t.max} kg`:''}</div></div>`).join('')||'<p class="mut">No strength sessions in this period.</p>'}`},
profile:()=>`<h1>Profile</h1><h2>Home statistics</h2>${Object.keys(STATS).map(k=>btn('fav',(db.favorites.includes(k)?'★ ':'☆ ')+STATS[k][0],k,'wide')).join('')}
<h2>Exercises</h2>${db.exercises.map(e=>btn('exercise',esc(e.name)+(e.active?'':' (off)'),e.id,'wide')).join('')}${btn('exercise','Add exercise','','pri wide')}
<h2>Data</h2>${btn('export','Export backup','','wide')}<label>Restore backup<input type="file" id="file" accept=".json"></label>`};
function render(){$('#view').innerHTML=views[tab]();$('#nav').innerHTML=[['home','Home'],['history','Activities'],['add','+'],['stats','Stats'],['profile','Profile']].map(([k,v])=>btn('tab',v,k,(k==='add'?'add':'')+(tab===k?' sel':''))).join('')}
async function setDialog(item,set={}){const m=item.measure,e=exo(item.id);
 const f=await ask(`<h2>${esc(item.name)}</h2>`+(m==='weight'?field('Weight (kg)','kg',`type="number" required min="${e?.min??0}" max="${e?.max??500}" step="any"`,set.kg??e?.min):'')+
 (m==='duration'?field('Duration (seconds)','sec','type="number" required min="1"',set.sec):field('Repetitions','reps','type="number" required min="1" step="1"',set.reps)));
 return f&&Object.fromEntries(Object.entries(f).map(([k,v])=>[k,+v]))}
async function runDialog(a={}){const f=await ask(field('Name','name','required',a.name||'Run')+field('Date','date',`type="date" required max="${day()}"`,a.date||day())+field('Distance (km)','km','type="number" required min="0.01" step="0.01" inputmode="decimal"',a.km)+field('Duration (minutes, optional)','min','type="number" min="0" step="any"',a.min));
 if(!f)return;const v={name:f.name,date:f.date,km:+f.km,min:+f.min||0};
 if(a.id)Object.assign(a,v);else db.activities.push({id:crypto.randomUUID(),type:'run',status:'done',...v});tab='history';commit()}
const acts={
tab:id=>{tab=id;render()},filter:id=>{filter=id;render()},period:id=>{period=id;render()},
open:id=>{openId=openId===id?null:id;render()},run:()=>runDialog(),
strength:()=>{const w=db.activities.find(a=>a.status==='draft')||{id:crypto.randomUUID(),type:'strength',status:'draft',date:day(),items:[]};if(!find(w.id))db.activities.push(w);editing=w.id;tab='workout';commit()},
resume:id=>{find(id).status='draft';editing=id;tab='workout';commit()},
edit:id=>{const a=find(id);if(a.type==='run')runDialog(a);else{editing=id;tab='workout';render()}},
del:async id=>{if(await ask('<p>Delete this activity?</p>','Delete')){db.activities=db.activities.filter(a=>a.id!==id);commit()}},
newset:async id=>{const w=find(editing),e=exo(id);let i=w.items.find(x=>x.id===id);const item=i||{id,name:e.name,measure:e.measure,sets:[]};
 const s=await setDialog(item,item.sets.at(-1));if(s){item.sets.push(s);if(!i)w.items.push(item);commit()}},
set:async id=>{const[x,y]=id.split(':'),i=find(editing).items[x],s=await setDialog(i,i.sets[y]);if(s){i.sets[y]=s;commit()}},
rmset:id=>{const[x,y]=id.split(':'),w=find(editing);w.items[x].sets.splice(y,1);if(!w.items[x].sets.length)w.items.splice(x,1);commit()},
finish:()=>keep('done'),pause:()=>keep('paused'),
cancel:async()=>{if(await ask('<p>Are you sure you want to cancel this workout? All recorded data will be lost.</p>','Cancel and discard')){db.activities=db.activities.filter(a=>a.id!==editing);tab='home';commit()}},
fav:id=>{db.favorites=db.favorites.includes(id)?db.favorites.filter(k=>k!==id):[...db.favorites,id];commit()},
exercise:async id=>{const e=exo(id)||{};const f=await ask(field('Name','name','required',e.name)+
 `<label>Type<select name="measure">${[['weight','Machine (weight)'],['reps','Bodyweight (reps)'],['duration','Timed']].map(([k,v])=>`<option value="${k}" ${e.measure===k?'selected':''}>${v}</option>`).join('')}</select></label>`+
 field('Min kg','min','type="number" min="0" step="any"',e.min??5)+field('Max kg','max','type="number" min="0" step="any"',e.max??80)+field('Increment kg','step','type="number" min="0" step="any"',e.step??5)+field('Muscle group','muscle','',e.muscle)+
 `<label>Status<select name="state"><option value="on">Active</option><option value="off" ${e.active===false?'selected':''}>Inactive</option>${e.id?'<option value="del">Delete (history is kept)</option>':''}</select></label>`);
 if(!f)return;if(f.state==='del')db.exercises=db.exercises.filter(x=>x!==e);else{const{state,...v}=f;Object.assign(e,v,{min:+v.min,max:Math.max(+v.max,+v.min),step:+v.step,active:state==='on'});if(!e.id){e.id=crypto.randomUUID();db.exercises.push(e)}}commit()},
export:()=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(db)],{type:'application/json'}));a.download=`cadence-${day()}.json`;a.click()}};
async function keep(status){const w=find(editing);if(!w.items.length)return ask('<p>Add at least one set first.</p>','OK');
 const f=await ask(field('Workout name','name','required',w.name||'Strength session'));if(!f)return;
 Object.assign(w,{name:f.name,status,paused:new Date().toLocaleString('en')});tab=status==='done'?'history':'home';commit()}
document.addEventListener('click',e=>{const t=e.target.closest('[data-act]');if(t){rollover();acts[t.dataset.act](t.dataset.id)}});
document.addEventListener('change',async e=>{if(e.target.id!=='file')return;try{const d=JSON.parse(await e.target.files[0].text());if(!Array.isArray(d.activities)||!Array.isArray(d.exercises))throw 0;
 if(await ask('<p>Replace all current data with this backup?</p>','Replace')){Object.assign(db,d);commit()}}catch{ask('<p>That file is not a Cadence backup.</p>','OK')}});
document.addEventListener('visibilitychange',()=>{if(!document.hidden){rollover();render()}});
rollover();render();
if('serviceWorker'in navigator)navigator.serviceWorker.register('sw.js');
