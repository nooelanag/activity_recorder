// Only module that touches persistence: swap it to move to IndexedDB or a backend.
const KEY='cadence.v1';
const ex=(id,name,measure,min,max,step,muscle)=>({id,name,measure,min,max,step,muscle,active:true});
const defaults=()=>({activities:[],favorites:['week','distance','gym'],exercises:[
ex('legpress','Leg Press','weight',20,130,10,'Legs'),ex('latpull','Lat Pulldown','weight',5,80,5,'Back'),
ex('chest','Chest Press','weight',5,80,5,'Chest'),ex('shoulder','Shoulder Press','weight',5,80,5,'Shoulders'),
ex('row','Seated Cable Row','weight',5,80,5,'Back'),ex('pushups','Push-ups','reps',0,0,0,'Chest'),
ex('plank','Plank','duration',0,0,0,'Core'),ex('squats','Squats','reps',0,0,0,'Legs')]});
export function migrate(db){if(!db.v2){db.exercises.push({id:'pullups',name:'Pull-ups',measure:'pullup',min:0,max:0,step:0,muscle:'Back',active:true});db.v2=true}
if(!db.v3){const add=(id,name,measure,muscle,options)=>db.exercises.push({id,name,measure,muscle,options,min:0,max:0,step:0,active:true});
add('abs','Abdominal Crunches','reps','Core');add('wallsit','Wall Sit','duration','Legs');add('bridge','Glute Bridge','reps','Glutes',['Two legs','One leg']);
add('legraise','Side Leg Raises (hip)','reps','Hips');add('calf','Calf Raises','reps','Calves',['Feet neutral','Feet turned out','Feet turned in']);add('lunge','Lunge with Torso Twist','reps','Legs');db.v3=true}
return db}
let broken=false;
export function load(){try{const raw=localStorage.getItem(KEY);return migrate(raw?{...defaults(),...JSON.parse(raw)}:defaults())}catch{broken=true;alert('Saved data could not be read. Saving is disabled to protect it.');return defaults()}}
export function save(db){if(broken)return;try{localStorage.setItem(KEY,JSON.stringify(db))}catch{alert('Could not save. Export a backup from Profile.')}}
