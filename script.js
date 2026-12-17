{
const cv=document.getElementById('cv'),ctx=cv.getContext('2d');
const W=1280,H=720,DT=1/60,TAU=Math.PI*2,CX=660,CY=372,R=250,BAR=44;
const AMBER='#ffb347',REDC='#ff3b3b',WHITE='#f3f5f7';
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),rnd=(a,b)=>a+Math.random()*(b-a),pick=a=>a[Math.floor(Math.random()*a.length)];
const TF='"Bebas Neue",Impact,sans-serif',SF='Inter,system-ui,sans-serif';
// ore types: density decides how far out it settles (radius fraction = density × spin² × 0.5)
const ORE=[{c:'#6dffa8',d:1,n:'LIGHT'},{c:'#5ab8ff',d:2,n:'MEDIUM'},{c:'#ffc83d',d:3,n:'HEAVY'}];
const ringOf=f=>f<.4?0:f<.7?1:2;
const GREEN=[.71,.81]; // spin band where every ore type sits in its own ring

/* ---------- chapters ---------- */
const LEVELS=[
 // ores arrive in waves of 3 from the intake chute, every `wave` seconds
 {key:'PIT 7',sub:'Calm Intake',col:'#6dffa8',ores:6,slag:0,wave:7,cone:1.6,time:90,spike:null,spin:1,flare:0,par:30},
 {key:'LIGHTS OUT',sub:'Pit 9',col:'#5ab8ff',ores:9,slag:0,wave:7,cone:.55,time:90,spike:null,spin:1,flare:1,par:40},
 {key:'BACKSPIN',sub:'Pit 12',col:AMBER,ores:12,slag:0,wave:7,cone:.5,time:100,spike:[6,9],spin:1.15,flare:1,par:50},
 {key:'SLAG',sub:'Pit 14',col:'#ff6a3d',ores:12,slag:6,wave:7,cone:.45,time:100,spike:[7,10],spin:1.2,flare:1,par:55},
 {key:'THE CORE',sub:'Final Pit',col:REDC,ores:15,slag:8,wave:6,cone:.36,time:110,spike:[5,7],spin:1.35,flare:1,par:65}
];

/* ---------- story: shots with subtitles.  [shot, speaker|'', line]  shots: card, city, control, pit, mara, pip, voltz, alarm ---------- */
const STORY=[
 [['card','','THE VALLEY OF HALDEN'],['card','','FORTY THOUSAND HOMES'],['card','','ONE FAILING POWER GRID'],
  ['city','','Halden. 11:02 PM. Half the valley is already dark.'],
  ['voltz','V.O.L.T.Z.','Pit 7 reporting. The turbine is choking on mixed ore. Grid power at forty percent.'],
  ['mara','MARA','Welcome down, rookie. Spin the drum and the ore sorts itself. Heavy flies out, light stays in.'],
  ['pip','PIP','Set the spin with the arrow keys, the scroll wheel, or a click on the gauge. Keep it in the green!'],
  ['pit','MARA','When an ore reaches its own ring, it glows. Point the lamp at it and click. That’s the whole job.'],
  ['title','','PIT 7']],
 [['card','','THEN'],['card','','THE LIGHTS WENT OUT'],
  ['alarm','V.O.L.T.Z.','Pit 9. Main lighting offline. You will have the lamp, and nothing else.'],
  ['mara','MARA','You only see what the lamp touches. Sweep it slow. Listen to the drum.'],
  ['pip','PIP','I’m your eyes down here! Well. Eye. And press Q for my emergency flare. I only have one.'],
  ['title','','LIGHTS OUT']],
 [['card','','THE MACHINE'],['card','','FIGHTS BACK'],
  ['voltz','V.O.L.T.Z.','Warning. Backspin torque spikes detected in Pit 12.'],
  ['mara','MARA','When the alarm screams, press SHIFT to brace. Miss it, and the drum bucks and the hull cracks.'],
  ['pip','PIP','Three cracks and the flywheel tears loose. So… no pressure!'],
  ['title','','BACKSPIN']],
 [['card','','NOT EVERYTHING'],['card','','THAT GLOWS'],['card','','IS GOLD'],
  ['pit','MARA','Contaminated batch. See the red pieces? Slag. Latch one and it cracks the coil.'],
  ['voltz','V.O.L.T.Z.','Recommendation: do not latch the slag.'],
  ['pip','PIP','Thank you, VOLTZ. Super helpful.'],
  ['title','','SLAG']],
 [['card','','ONE PIT'],['card','','ONE CHANCE'],
  ['city','','11:51 PM. The last lights in Halden flicker.'],
  ['voltz','V.O.L.T.Z.','Final pit. Spikes every few seconds. Slag present. Grid at twelve percent.'],
  ['mara','MARA','The whole valley is in the dark, rookie. Everything rides on this spin.'],
  ['pip','PIP','I believe in you. Mostly. Okay, fully.'],
  ['title','','THE CORE']]
];
const ENDING=[
 ['card','','12:04 AM'],
 ['voltz','V.O.L.T.Z.','Turbines synchronised. Grid at one hundred percent.'],
 ['cityOn','PIP','Look! Every light in the valley is on!'],
 ['mara','MARA','Rookie? Not anymore. Welcome to the crew, engineer.'],
 ['cityOn','','Forty thousand homes. One spin.'],
 ['credits','','DYNAMO CENTRIFUGE']
];
const LOSE={hull:['The flywheel tore loose.','The coil cracked under the strain.'],time:['The turbine stalled. The valley stays dark.']};

/* ---------- progress ---------- */
let prog={stars:[],best:[]};
try{const p=JSON.parse(localStorage.getItem('dyn-prog')||'null');if(p&&p.stars)prog=p}catch(e){}
const save=()=>{try{localStorage.setItem('dyn-prog',JSON.stringify(prog))}catch(e){}};
const unlocked=i=>i===0||(prog.stars[i-1]||0)>0;

let S='MENU',lvl=0,G=null,menuSel=0,story=null,paused=false,muted=false,mouseAim=null;
}
