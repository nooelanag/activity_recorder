// Pure calculations. To add a statistic, add one entry to STATS.
export const day=(d=new Date())=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
const shift=(k,n)=>{const d=new Date(k+'T12:00');d.setDate(d.getDate()+n);return day(d)};
export function streaks(list){const s=new Set(list.map(a=>a.date));let cur=0,best=0,run=0,prev;
 for(const k of [...s].sort()){run=prev&&shift(prev,1)===k?run+1:1;best=Math.max(best,run);prev=k}
 let k=s.has(day())?day():shift(day(),-1);while(s.has(k)){cur++;k=shift(k,-1)}return{cur,best}}
export function since(period){const d=new Date();if(period==='week')d.setDate(d.getDate()-(d.getDay()+6)%7);else if(period==='month')d.setDate(1);else if(period==='year')d.setMonth(0,1);else return '';return day(d)}
const runs=l=>l.filter(a=>a.type==='run'),gym=l=>l.filter(a=>a.type==='strength');
const sum=(l,f)=>l.reduce((t,a)=>t+(f(a)||0),0);
export const STATS={
 total:['Activities',l=>l.length],
 week:['Workouts this week',(l,all)=>all.filter(a=>a.date>=since('week')).length],
 month:['Workouts this month',(l,all)=>all.filter(a=>a.date>=since('month')).length],
 runs:['Runs',l=>runs(l).length],gym:['Gym sessions',l=>gym(l).length],
 distance:['Running distance',l=>sum(runs(l),a=>a.km).toFixed(1)+' km'],
 average:['Average run',l=>(sum(runs(l),a=>a.km)/(runs(l).length||1)).toFixed(1)+' km'],
 time:['Running time',l=>Math.round(sum(runs(l),a=>a.min))+' min'],
 streak:['Current streak',(l,all)=>streaks(all).cur+' days'],
 best:['Longest streak',(l,all)=>streaks(all).best+' days']};
