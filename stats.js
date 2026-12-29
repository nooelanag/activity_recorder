// Pure calculations. To add a statistic, add one entry to STATS.
export const day=(d=new Date())=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
const shift=(k,n)=>{const d=new Date(k+'T12:00');d.setDate(d.getDate()+n);return day(d)};
export function streaks(list){const s=new Set(list.map(a=>a.date));let cur=0,best=0,run=0,prev;
 for(const k of [...s].sort()){run=prev&&shift(prev,1)===k?run+1:1;best=Math.max(best,run);prev=k}
 let k=s.has(day())?day():shift(day(),-1);while(s.has(k)){cur++;k=shift(k,-1)}return{cur,best}}
export function since(period){const d=new Date();if(period==='week')d.setDate(d.getDate()-(d.getDay()+6)%7);else if(period==='month')d.setDate(1);else if(period==='year')d.setMonth(0,1);else return '';return day(d)}
const runs=l=>l.filter(a=>a.type==='run'),gym=l=>l.filter(a=>a.type==='strength');
export const pace=(min,km)=>{if(!min||!km)return'—';const s=Math.round(min*60/km);return`${Math.floor(s/60)}:${String(s%60).padStart(2,'0')} /km`};
export function weekly(list,f){const d=new Date();d.setHours(12);d.setDate(d.getDate()-(d.getDay()+6)%7-49);
 return Array.from({length:8},()=>{const a=day(d);d.setDate(d.getDate()+7);const b=day(d);return[a.slice(8)+'/'+a.slice(5,7),f(list.filter(x=>x.date>=a&&x.date<b))]})}
export function previous(list,period){if(period==='all')return null;const a=new Date(since(period)+'T12:00'),b=new Date(a);
 if(period==='week')b.setDate(b.getDate()-7);else if(period==='month')b.setMonth(b.getMonth()-1);else b.setFullYear(b.getFullYear()-1);
 return list.filter(x=>x.date>=day(b)&&x.date<day(a))}
const sum=(l,f)=>l.reduce((t,a)=>t+(f(a)||0),0);
export const STATS={
 total:['Activities',l=>l.length],
 week:['Workouts this week',(l,all)=>all.filter(a=>a.date>=since('week')).length],
 month:['Workouts this month',(l,all)=>all.filter(a=>a.date>=since('month')).length],
 runs:['Runs',l=>runs(l).length],gym:['Gym sessions',l=>gym(l).length],
 distance:['Running distance',l=>sum(runs(l),a=>a.km).toFixed(1)+' km'],
 average:['Average run',l=>(sum(runs(l),a=>a.km)/(runs(l).filter(a=>a.km).length||1)).toFixed(1)+' km'],
 time:['Running time',l=>Math.round(sum(runs(l),a=>a.min))+' min'],
 pace:['Best pace',l=>{const r=runs(l).filter(a=>a.kind!=='intervals'&&a.min&&a.km).sort((a,b)=>a.min/a.km-b.min/b.km)[0];return r?pace(r.min,r.km):'—'}],
 streak:['Current streak',(l,all)=>streaks(all).cur+' days'],
 best:['Longest streak',(l,all)=>streaks(all).best+' days']};
