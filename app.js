import{load,save,migrate}from'./store.js';import{STATS,streaks,day,since,pace,weekly,previous,load7}from'./stats.js';
const db=load(),$=s=>document.querySelector(s);
let tab='home',filter='all',period='month',openId=null,editing=null;
const esc=s=>String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const done=()=>db.activities.filter(a=>a.status==='done').sort((a,b)=>b.date.localeCompare(a.date));
const find=id=>db.activities.find(a=>a.id===id),exo=id=>db.exercises.find(e=>e.id===id);
const commit=()=>{save(db);render()};
const btn=(act,label,id='',cls='')=>`<button data-act="${act}" data-id="${id}" class="${cls}">${label}</button>`;
const field=(label,name,attrs='',value='')=>`<label>${label}<input name="${name}" ${attrs} value="${esc(value)}"></label>`;
const BANDS={0:'No band',5:'Light blue band (5 kg)',10:'Green band (10 kg)',15:'Dark blue band (15 kg)',20:'Yellow band (20 kg)'};
const GRIPS=['Overhand (pronated)','Underhand (supinated)','Neutral'];
const QUOTES=[['A journey of a thousand miles begins with a single step.','Lao Tzu'],['We are what we repeatedly do. Excellence, then, is not an act, but a habit.','Will Durant'],['You miss 100% of the shots you don’t take.','Wayne Gretzky'],['It is not because things are difficult that we do not dare; it is because we do not dare that they are difficult.','Seneca'],['Today’s session counts, even a short one.'],['Consistency beats intensity.']];
const quote=()=>{const[q,a]=QUOTES[Math.floor(Date.parse(day())/864e5)%QUOTES.length];return`<p class="mut">“${q}”${a?` — ${a}`:''}</p>`};
const sel=(label,name,opts,cur)=>`<label>${label}<select name="${name}">${opts.map(([k,v])=>`<option value="${k}" ${String(cur)===String(k)?'selected':''}>${v}</option>`).join('')}</select></label>`;
const effortField=v=>sel('Effort (1 very easy, 10 maximum)','effort',[['0','Not set'],...Array.from({length:10},(_,i)=>[i+1,i+1])],v??0);
const loadCard=l=>{const x=load7(l);return`<div class="card"><div class="mut">Training load, last 7 days</div><h2>${x.label}</h2><p class="mut">${x.tip}</p></div>${bars('Load by 7-day block',x.weeks.map((v,i)=>[i<4?`-${4-i} wk`:'now',Math.round(v)]))}`};
const unit=a=>a.by==='time'?' s':' m';
const runText=a=>a.kind==='intervals'?`Intervals · ${a.reps.length} × (${a.reps.join(', ')})${unit(a)}`:`Distance · ${a.km} km${a.min?` · ${a.min} min · ${pace(a.min,a.km)}`:''}`;
const bars=(title,data,suf='')=>{const m=Math.max(...data.map(d=>d[1]),1);return`<div class="card"><b>${title}</b><div class="bars">${data.map(([l,v])=>`<div><small>${v?v+suf:''}</small><i style="height:${v/m*80}px"></i><small>${l}</small></div>`).join('')}</div></div>`};
const setText=(s,m)=>m==='pullup'?`${s.reps} reps · ${BANDS[s.band]} · ${GRIPS[s.grip]}`:m==='weight'?`${s.kg} kg × ${s.reps}`:m==='reps'?`${s.reps} reps`:`${s.sec} s`;
function ask(html,ok='Save'){return new Promise(res=>{const d=$('#dlg');d.returnValue='';
 d.innerHTML=`<form method="dialog">${html}<button class="pri wide" value="ok">${ok}</button></form><form method="dialog"><button class="wide">Back</button></form>`;
 d.onclose=()=>res(d.returnValue==='ok'?Object.fromEntries(new FormData(d.querySelector('form'))):null);d.showModal()})}
// A day change completes unfinished workouts that have sets; empty ones are dropped.
function rollover(){const old=a=>a.status!=='done'&&a.date<day();if(!db.activities.some(old))return;
 db.activities=db.activities.filter(a=>!old(a)||a.items.length);
 db.activities.forEach(a=>{if(old(a)){a.status='done';a.name||='Strength session';if(editing===a.id)editing=null}});save(db)}
const card=a=>`<div class="card" data-act="open" data-id="${a.id}"><b>${esc(a.name)}</b><div class="mut">${a.date} · ${a.type==='run'?runText(a):`Strength · ${a.items.length} exercises · ${a.items.reduce((n,i)=>n+i.sets.length,0)} sets`}</div>
${openId===a.id?a.items?.map(i=>`<p>${esc(i.name)}<br><span class="mut">${i.sets.map(s=>setText(s,i.measure)+(i.options?' · '+i.options[s.variant]:'')).join(', ')}</span></p>`).join('')||'':''}
${openId===a.id?`<div class="row">${btn('edit','Edit',a.id)}${btn('del','Delete',a.id)}</div>`:''}</div>`;
const tile=(k,l)=>STATS[k]?`<div class="card"><div class="mut">${STATS[k][0]}</div><div class="big">${STATS[k][1](l,done())}</div></div>`:'';
function calendar(){const s=new Set(done().map(a=>a.date)),n=new Date(),y=n.getFullYear(),m=n.getMonth();
 let h='MTWTFSS'.split('').map(x=>`<b>${x}</b>`).join('')+'<i></i>'.repeat((new Date(y,m,1).getDay()+6)%7);
 for(let i=1;i<=new Date(y,m+1,0).getDate();i++){const k=day(new Date(y,m,i));h+=`<span class="${s.has(k)?'on':''} ${k===day()?'now':''}">${i}</span>`}
 return`<div class="mut">${n.toLocaleDateString('en',{month:'long',year:'numeric'})}</div><div class="cal">${h}</div>`}
const views={
home:()=>`<h1>Show up.</h1>${quote()}<div class="card"><span class="big">${streaks(done()).cur}</span> day streak${calendar()}</div>
${db.activities.filter(a=>a.status==='paused').map(a=>`<div class="card"><b>${esc(a.name)}</b><div class="mut">Paused ${a.paused}</div>${btn('resume','Resume',a.id,'pri wide')}</div>`).join('')}
<h2 data-act="tab" data-id="stats">Statistics</h2><div class="scroll">${db.favorites.map(k=>tile(k,done())).join('')}</div>${btn('tab','Activity history','history','wide')}`,
history:()=>`<h1>Activities</h1><div class="row">${[['all','All'],['run','Running'],['strength','Strength']].map(([k,v])=>btn('filter',v,k,filter===k?'pri':'')).join('')}</div><br>${done().filter(a=>filter==='all'||a.type===filter).map(card).join('')||'<p class="mut">Nothing here yet. Tap + to log an activity.</p>'}`,
add:()=>`<h1>Add activity</h1>${btn('run','Log a run','','pri wide')}${btn('strength','Log strength training','','wide')}`,
workout:()=>{const w=find(editing);if(!w)return views.add();return`<h1>Log strength</h1>${w.items.map((i,x)=>`<div class="card"><b>${esc(i.name)}</b>${i.sets.map((s,y)=>`<div class="row"><span>Set ${y+1}: ${setText(s,i.measure)+(i.options?' · '+i.options[s.variant]:'')}</span><span>${btn('set','Edit',`${x}:${y}`)} ${btn('rmset','✕',`${x}:${y}`)}</span></div>`).join('')}</div>`).join('')}
<h2>Exercises</h2>${db.exercises.filter(e=>e.active).map(e=>`<div class="row card">${esc(e.name)}${btn('newset','+',e.id,'pri')}</div>`).join('')}
${btn('finish','Save workout','','pri wide')}${w.status==='done'?'':btn('pause','Pause workout','','wide')+btn('cancel','Cancel workout','','wide')}`},
stats:()=>{const all=done(),l=all.filter(a=>a.date>=since(period)),prev=previous(all,period),by={},muscle={};
 [...l].reverse().forEach(a=>a.items?.forEach(i=>{const t=by[i.name]||={m:i.measure,n:0,reps:0,hist:[]};t.n++;i.sets.forEach(s=>t.reps+=+s.reps||0);
 const g=exo(i.id)?.muscle||'Other';muscle[g]=(muscle[g]||0)+i.sets.length;
 const v=i.sets.map(s=>i.measure==='weight'?s.kg:i.measure==='pullup'?s.band:i.measure==='duration'?s.sec:s.reps);
 t.hist.push([a.date.slice(8)+'/'+a.date.slice(5,7),i.measure==='pullup'?Math.min(...v):Math.max(...v)])}));
 const title={weight:'top weight (kg)',pullup:'lowest band help (kg, 0 = none)',duration:'longest hold (s)',reps:'best set (reps)'};
 return`<h1>Statistics</h1>${loadCard(all)}<div class="row">${['week','month','year','all'].map(p=>btn('period',p,p,period===p?'pri':'')).join('')}</div><br>
 ${prev?`<div class="card">${l.length} activities now, ${prev.length} in the whole previous ${period}</div>`:''}
 ${bars('Activities, last 8 weeks',weekly(all,x=>x.length))}${bars('Running km, last 8 weeks',weekly(all,x=>+x.reduce((t,a)=>t+(a.km||0),0).toFixed(1)))}
 ${Object.keys(STATS).map(k=>tile(k,l)).join('')}
 ${Object.keys(muscle).length?bars('Sets by muscle group',Object.entries(muscle)):''}
 <h2>Exercise progress</h2>${Object.entries(by).map(([n,t])=>bars(`${esc(n)}: ${title[t.m]}<div class="mut">${t.n} sessions${t.reps?`, ${t.reps} reps`:''}. Last value: ${t.hist.at(-1)[1]}</div>`,t.hist.slice(-8))).join('')||'<p class="mut">No strength sessions in this period.</p>'}`},
profile:()=>`<h1>Profile</h1><h2>Home statistics</h2>${Object.keys(STATS).map(k=>btn('fav',(db.favorites.includes(k)?'★ ':'☆ ')+STATS[k][0],k,'wide')).join('')}
<h2>Exercises</h2>${db.exercises.map(e=>btn('exercise',esc(e.name)+(e.active?'':' (off)'),e.id,'wide')).join('')}${btn('exercise','Add exercise','','pri wide')}
<h2>Data</h2>${btn('export','Export backup','','wide')}<label>Restore backup<input type="file" id="file" accept=".json"></label>`};
function render(){$('#view').innerHTML=views[tab]();$('#nav').innerHTML=[['home','Home'],['history','Activities'],['add','+'],['stats','Stats'],['profile','Profile']].map(([k,v])=>btn('tab',v,k,(k==='add'?'add':'')+(tab===k?' sel':''))).join('')}
async function setDialog(item,set={}){const m=item.measure,e=exo(item.id);let h='';
 if(m==='weight'){const w=[];if(e?.step>0)for(let k=e.min;k<=e.max;k+=e.step)w.push(k);if(set.kg!=null&&!w.includes(set.kg))w.push(set.kg);
  h=w.length?sel('Weight','kg',w.sort((a,b)=>a-b).map(k=>[k,k+' kg']),set.kg??w[0]):field('Weight (kg)','kg','type="number" required min="0" step="any"',set.kg)}
 if(m==='pullup')h=sel('Band','band',Object.entries(BANDS),set.band??20)+sel('Grip','grip',Object.entries(GRIPS),set.grip??0);
 const opts=item.options||e?.options;if(opts)h+=sel('Variation','variant',Object.entries(opts),set.variant??0);
 h+=m==='duration'?field('Duration (seconds)','sec','type="number" required min="1"',set.sec):field('Repetitions','reps','type="number" required min="1" step="1"',set.reps);
 const f=await ask(`<h2>${esc(item.name)}</h2>`+h);
 return f&&Object.fromEntries(Object.entries(f).map(([k,v])=>[k,+v]))}
async function runDialog(a={}){let kind=a.kind||(a.id?'distance':null);
 if(!kind){const c=await ask(sel('Type of run','kind',[['distance','Distance'],['intervals','Intervals']]),'Continue');if(!c)return;kind=c.kind}
 const int=kind==='intervals';
 const pending=ask(field('Name','name','required',a.name||(int?'Intervals':'Run'))+field('Date','date',`type="date" required max="${day()}"`,a.date||day())+
 (int?field('Number of intervals','n','type="number" required min="1" max="30" inputmode="numeric"',a.reps?.length||4)+sel('Each interval measured by','by',[['distance','Distance (m)'],['time','Time (seconds)']],a.by)+'<div id="reps"></div>'+field('Total duration (minutes)','min','type="number" min="0" step="any"',a.min?Math.round(a.min*10)/10:'')
 :field('Distance (km)','km','type="number" required min="0.01" step="0.01"',a.km)+field('Duration (minutes)','min','type="number" min="0" step="any"',a.min||''))+effortField(a.effort));
 if(int){const form=$('#dlg form'),box=$('#reps');
  const draw=()=>{const n=Math.min(30,Math.max(0,parseInt(form.elements.n.value)||0)),u=form.elements.by.value==='time'?'seconds':'metres',old=[...box.querySelectorAll('input')].map(x=>x.value);
   box.innerHTML=Array.from({length:n},(_,k)=>field(`Interval ${k+1} (${u})`,'r'+k,'type="number" required min="1" inputmode="numeric"',old[k]??a.reps?.[k]??'')).join('')};
  form.elements.n.addEventListener('input',draw);form.elements.by.addEventListener('change',draw);draw()}
 const f=await pending;if(!f)return;
 let v={name:f.name,date:f.date,kind,km:+f.km||0,min:+f.min||0,effort:+f.effort};
 if(int){const reps=Array.from({length:+f.n},(_,k)=>+f['r'+k]),t=reps.reduce((x,y)=>x+y,0);v={...v,by:f.by,reps,km:f.by==='distance'?t/1000:0,min:v.min||(f.by==='time'?t/60:0)}}
 if(a.id)Object.assign(a,v);else db.activities.push({id:crypto.randomUUID(),type:'run',status:'done',...v});tab='history';commit()}
const acts={
tab:id=>{tab=id;render()},filter:id=>{filter=id;render()},period:id=>{period=id;render()},
open:id=>{openId=openId===id?null:id;render()},run:()=>runDialog(),
strength:()=>{const w=db.activities.find(a=>a.status==='draft')||{id:crypto.randomUUID(),type:'strength',status:'draft',date:day(),items:[]};if(!find(w.id))db.activities.push(w);editing=w.id;tab='workout';commit()},
resume:id=>{find(id).status='draft';editing=id;tab='workout';commit()},
edit:id=>{const a=find(id);if(a.type==='run')runDialog(a);else{editing=id;tab='workout';render()}},
del:async id=>{if(await ask('<p>Delete this activity?</p>','Delete')){db.activities=db.activities.filter(a=>a.id!==id);commit()}},
newset:async id=>{const w=find(editing),e=exo(id);let i=w.items.find(x=>x.id===id);const item=i||{id,name:e.name,measure:e.measure,options:e.options,sets:[]};
 const s=await setDialog(item,item.sets.at(-1));if(s){item.sets.push(s);if(!i)w.items.push(item);commit()}},
set:async id=>{const[x,y]=id.split(':'),i=find(editing).items[x],s=await setDialog(i,i.sets[y]);if(s){i.sets[y]=s;commit()}},
rmset:id=>{const[x,y]=id.split(':'),w=find(editing);w.items[x].sets.splice(y,1);if(!w.items[x].sets.length)w.items.splice(x,1);commit()},
finish:()=>keep('done'),pause:()=>keep('paused'),
cancel:async()=>{if(await ask('<p>Are you sure you want to cancel this workout? All recorded data will be lost.</p>','Cancel and discard')){db.activities=db.activities.filter(a=>a.id!==editing);tab='home';commit()}},
fav:id=>{db.favorites=db.favorites.includes(id)?db.favorites.filter(k=>k!==id):[...db.favorites,id];commit()},
exercise:async id=>{const e=exo(id)||{};const f=await ask(field('Name','name','required',e.name)+
 `<label>Type<select name="measure">${[['weight','Machine (weight)'],['reps','Bodyweight (reps)'],['duration','Timed'],['pullup','Pull-ups (band and grip)']].map(([k,v])=>`<option value="${k}" ${e.measure===k?'selected':''}>${v}</option>`).join('')}</select></label>`+
 field('Min kg','min','type="number" min="0" step="any"',e.min??5)+field('Max kg','max','type="number" min="0" step="any"',e.max??80)+field('Increment kg','step','type="number" min="0" step="any"',e.step??5)+field('Muscle group','muscle','',e.muscle)+
 `<label>Status<select name="state"><option value="on">Active</option><option value="off" ${e.active===false?'selected':''}>Inactive</option>${e.id?'<option value="del">Delete (history is kept)</option>':''}</select></label>`);
 if(!f)return;if(f.state==='del')db.exercises=db.exercises.filter(x=>x!==e);else{const{state,...v}=f;Object.assign(e,v,{min:+v.min,max:Math.max(+v.max,+v.min),step:+v.step,active:state==='on'});if(!e.id){e.id=crypto.randomUUID();db.exercises.push(e)}}commit()},
export:()=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(db)],{type:'application/json'}));a.download=`cadence-${day()}.json`;a.click()}};
async function keep(status){const w=find(editing);if(!w.items.length)return ask('<p>Add at least one set first.</p>','OK');
 const f=await ask(field('Workout name','name','required',w.name||'Strength session')+(status==='done'?field('Duration (minutes)','min','type="number" min="0" step="any"',w.min||'')+effortField(w.effort):''));if(!f)return;
 if(status==='done')Object.assign(w,{min:+f.min||0,effort:+f.effort});
 Object.assign(w,{name:f.name,status,paused:new Date().toLocaleString('en')});tab=status==='done'?'history':'home';commit()}
document.addEventListener('click',e=>{const t=e.target.closest('[data-act]');if(t){rollover();acts[t.dataset.act](t.dataset.id)}});
document.addEventListener('change',async e=>{if(e.target.id!=='file')return;try{const d=JSON.parse(await e.target.files[0].text());if(!Array.isArray(d.activities)||!Array.isArray(d.exercises))throw 0;
 if(await ask('<p>Replace all current data with this backup?</p>','Replace')){delete db.v2;delete db.v3;Object.assign(db,d);migrate(db);commit()}}catch{ask('<p>That file is not a Cadence backup.</p>','OK')}});
document.addEventListener('visibilitychange',()=>{if(!document.hidden){rollover();render()}});
rollover();render();
if('serviceWorker'in navigator)navigator.serviceWorker.register('sw.js');
